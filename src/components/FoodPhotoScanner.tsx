import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Plus,
  RefreshCw,
  ScanSearch,
  VideoOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { FoodItem, MealType } from '../types/kcalvibe';
import { compressImageFileToDataUrl } from '../utils/image';
import { MEAL_TYPE_LABELS } from '../utils/nutrition';
import { FoodMenuModal } from './FoodMenuModal';
import { NutritionDetailsCard } from './NutritionDetailsCard';

interface FoodPhotoScannerProps {
  defaultMealType?: MealType;
  targetDate?: string;
  onLogged?: (food: FoodItem, mealType: MealType) => void;
  compactLayout?: boolean;
}

function detectDominantTone(imageDataUrl: string): Promise<'green' | 'amber' | 'rose' | 'slate'> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve('amber');
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('amber');
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const pixels = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = pixels.length / 4;
        for (let i = 0; i < pixels.length; i += 4) {
          r += pixels[i];
          g += pixels[i + 1];
          b += pixels[i + 2];
        }
        const avgR = r / count;
        const avgG = g / count;
        const avgB = b / count;
        if (avgG > avgR * 1.06 && avgG > avgB * 1.08) resolve('green');
        else if (avgR > avgG * 1.28 && avgR > avgB * 1.35) resolve('rose');
        else if (avgR > 120 && avgG > 90) resolve('amber');
        else resolve('slate');
      } catch {
        resolve('amber');
      }
    };
    img.onerror = () => resolve('amber');
    img.src = imageDataUrl;
  });
}

export function FoodPhotoScanner({
  defaultMealType = 'lunch',
  targetDate,
  onLogged,
  compactLayout = false,
}: FoodPhotoScannerProps) {
  const { db, currentUser, addDiaryEntry, recordAiScanLog } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [hintKeyword, setHintKeyword] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [matchedFood, setMatchedFood] = useState<FoodItem | null>(null);
  const [analyzedEmpty, setAnalyzedEmpty] = useState(false);

  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [servings, setServings] = useState<number>(1);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [showAddFood, setShowAddFood] = useState(false);

  useEffect(() => {
    setMealType(defaultMealType);
  }, [defaultMealType]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startLiveCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('เบราว์เซอร์ไม่รองรับการเปิดกล้องสด กรุณาใช้ปุ่ม "ถ่ายรูปด้วยกล้องอุปกรณ์" หรือเลือกรูปภาพแทน');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(
        'ไม่สามารถเปิดกล้องสดได้ (อาจไม่ได้อนุญาตสิทธิ์กล้องหรือไม่มีกล้องในเครื่อง) คุณสามารถใช้ปุ่ม "ถ่ายรูป / เลือกรูปจากเครื่อง" ด้านล่างได้ทันที'
      );
      setCameraActive(false);
    }
  };

  const runScanAnalysis = async (
    imageUrl: string,
    labelName: string,
    method: 'camera' | 'upload' = 'upload',
    extraHint = hintKeyword
  ) => {
    setIsScanning(true);
    setAddedSuccess(false);
    setAnalyzedEmpty(false);

    const tone = await detectDominantTone(imageUrl);

    setTimeout(() => {
      if (db.foods.length === 0) {
        setMatchedFood(null);
        setAnalyzedEmpty(true);
        setIsScanning(false);
        return;
      }

      const query = `${labelName} ${extraHint}`.trim().toLowerCase();

      // 1. Check Admin-configured AI Scan keyword rules first
      let match: FoodItem | undefined;
      if (query) {
        const activeRule = db.aiScanConfig.rules.find(
          (r) => r.enabled && r.keyword.trim() && query.includes(r.keyword.trim().toLowerCase())
        );
        if (activeRule) {
          match = db.foods.find((f) => f.id === activeRule.foodId);
        }
      }

      // 2. Fallback to built-in food keywords & names
      if (!match && query) {
        match = db.foods.find(
          (f) =>
            query.includes(f.nameTh.toLowerCase()) ||
            query.includes(f.nameEn.toLowerCase()) ||
            f.nameTh.toLowerCase().includes(query) ||
            f.keywords.some((kw) => kw && query.includes(kw.toLowerCase()))
        );
      }

      // 3. Color-tone matching fallback
      if (!match) {
        const toneMatches = db.foods.filter((f) => f.plateAccent === tone);
        const pool = toneMatches.length > 0 ? toneMatches : db.foods;
        match = pool[labelName.length % pool.length];
      }

      setMatchedFood(match);
      setIsScanning(false);

      if (currentUser && match) {
        recordAiScanLog({
          userId: currentUser.id,
          userName: currentUser.name,
          matchedFoodId: match.id,
          matchedFoodNameTh: match.nameTh,
          hintKeyword: extraHint.trim() || undefined,
          method,
          confidencePct: Math.max(db.aiScanConfig.confidenceThresholdPct, query ? 92 : 84),
        });
      }
    }, 450);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const scale = Math.min(1, 560 / Math.max(vw, vh, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const capturedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
    stopCamera();
    const stampName = `camera_${new Date().toTimeString().slice(0, 5).replace(':', '')}.jpg`;
    setPreviewUrl(capturedDataUrl);
    setFileName(stampName);
    runScanAnalysis(capturedDataUrl, stampName, 'camera');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isCameraInput = e.target === cameraCaptureInputRef.current;
    stopCamera();
    setFileName(file.name);
    setMatchedFood(null);
    setAnalyzedEmpty(false);
    setAddedSuccess(false);
    try {
      const compressed = await compressImageFileToDataUrl(file, 520, 0.8);
      setPreviewUrl(compressed);
      runScanAnalysis(compressed, file.name, isCameraInput ? 'camera' : 'upload');
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  const safeServings = Math.max(0.25, Number(servings) || 1);

  const handleAddResultToDiary = () => {
    if (!currentUser || !matchedFood) return;
    addDiaryEntry({
      userId: currentUser.id,
      date: targetDate ?? getLocalDateStr(0),
      mealType,
      foodId: matchedFood.id,
      foodNameTh: matchedFood.nameTh,
      foodNameEn: matchedFood.nameEn,
      servings: safeServings,
      servingUnit: matchedFood.servingUnit,
      calories: Math.round(matchedFood.nutrition.calories * safeServings),
      proteinG: Number((matchedFood.nutrition.proteinG * safeServings).toFixed(1)),
      carbsG: Number((matchedFood.nutrition.carbsG * safeServings).toFixed(1)),
      fatG: Number((matchedFood.nutrition.fatG * safeServings).toFixed(1)),
      fiberG: Number(((matchedFood.nutrition.fiberG ?? 0) * safeServings).toFixed(1)),
      sodiumMg: Math.round((matchedFood.nutrition.sodiumMg ?? 0) * safeServings),
      addedSugarG:
        matchedFood.nutrition.addedSugarG !== undefined
          ? Number((matchedFood.nutrition.addedSugarG * safeServings).toFixed(1))
          : undefined,
      sugarAlcoholG:
        matchedFood.nutrition.sugarAlcoholG !== undefined
          ? Number((matchedFood.nutrition.sugarAlcoholG * safeServings).toFixed(1))
          : undefined,
      saturatedFatG:
        matchedFood.nutrition.saturatedFatG !== undefined
          ? Number((matchedFood.nutrition.saturatedFatG * safeServings).toFixed(1))
          : undefined,
      transFatG:
        matchedFood.nutrition.transFatG !== undefined
          ? Number((matchedFood.nutrition.transFatG * safeServings).toFixed(1))
          : undefined,
      polyunsaturatedFatG:
        matchedFood.nutrition.polyunsaturatedFatG !== undefined
          ? Number((matchedFood.nutrition.polyunsaturatedFatG * safeServings).toFixed(1))
          : undefined,
      monounsaturatedFatG:
        matchedFood.nutrition.monounsaturatedFatG !== undefined
          ? Number((matchedFood.nutrition.monounsaturatedFatG * safeServings).toFixed(1))
          : undefined,
      cholesterolMg:
        matchedFood.nutrition.cholesterolMg !== undefined
          ? Math.round(matchedFood.nutrition.cholesterolMg * safeServings)
          : undefined,
      potassiumMg:
        matchedFood.nutrition.potassiumMg !== undefined
          ? Math.round(matchedFood.nutrition.potassiumMg * safeServings)
          : undefined,
      photoUrl: previewUrl ?? undefined,
      source: 'ai_scan_sim',
    });
    setAddedSuccess(true);
    onLogged?.(matchedFood, mealType);
  };

  if (!db.aiScanConfig.enabled) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
        <ScanSearch className="w-9 h-9 text-slate-300 mx-auto" />
        <h3 className="text-sm font-bold text-slate-900">
          ระบบสแกนภาพอาหาร (AI Scan) ถูกปิดใช้งานชั่วคราวโดยผู้ดูแลระบบ
        </h3>
        <p className="text-xs text-slate-500">
          สามารถเปิดใช้งานใหม่ได้จากหน้า &quot;จัดการระบบ AI Scan&quot; ในบัญชี Admin หรือเลือกบันทึกเมนูอาหารด้วยตนเองแทน
        </p>
      </div>
    );
  }

  return (
    <div className={compactLayout ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6'}>
      {/* Left / Top: Camera & Photo Capture */}
      <section
        className={`${
          compactLayout ? '' : 'lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6'
        } space-y-4`}
      >
        {!compactLayout && (
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ถ่ายรูปหรืออัปโหลดภาพอาหาร (Camera & Photo Scan)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              เปิดกล้องถ่ายรูปจานอาหารสด ๆ หรือเลือกภาพจากเครื่องเพื่อสแกนและดูรายละเอียดสารอาหาร
            </p>
          </div>
        )}

        <input
          ref={cameraCaptureInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Quick Camera / Upload Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => startLiveCamera(facingMode)}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            เปิดกล้องสดถ่ายรูป
          </button>
          <button
            type="button"
            onClick={() => cameraCaptureInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            กล้องมือถือ / Capture
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            เลือกรูปจากเครื่อง
          </button>
        </div>

        {cameraError && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {cameraError}
          </div>
        )}

        {/* Live Camera Viewfinder OR Photo Preview */}
        {cameraActive ? (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-900 h-64 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                ถ่ายรูปอาหารนี้
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = facingMode === 'environment' ? 'user' : 'environment';
                  setFacingMode(next);
                  startLiveCamera(next);
                }}
                className="inline-flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                สลับกล้อง
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
              >
                <VideoOff className="w-3.5 h-3.5" />
                ปิดกล้อง
              </button>
            </div>
          </div>
        ) : previewUrl ? (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-56">
              <img
                src={previewUrl}
                alt="ภาพอาหารที่ถ่ายหรืออัปโหลด"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span className="truncate font-mono">{fileName}</span>
              <button
                type="button"
                onClick={() => startLiveCamera(facingMode)}
                className="text-blue-600 font-semibold hover:underline whitespace-nowrap cursor-pointer"
              >
                ถ่ายใหม่อีกครั้ง
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full h-52 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-blue-600 mb-2.5">
              <Camera className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              กด &quot;เปิดกล้องสดถ่ายรูป&quot; หรือ &quot;เลือกรูปจากเครื่อง&quot; ด้านบน
            </p>
            <p className="text-xs text-slate-500 mt-1">
              ถ่ายภาพอาหารแล้วระบบจะวิเคราะห์และแสดงรายละเอียดสารอาหารให้ทันที
            </p>
          </div>
        )}

        {/* Hint + Re-Analyze */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={hintKeyword}
            onChange={(e) => setHintKeyword(e.target.value)}
            placeholder="พิมพ์ชื่ออาหารเพิ่มเติม (ไม่บังคับ เช่น กะเพรา, สลัด, อกไก่)"
            className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          />
          <button
            type="button"
            disabled={!previewUrl || isScanning}
            onClick={() => previewUrl && runScanAnalysis(previewUrl, fileName, 'upload', hintKeyword)}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ScanSearch className="w-4 h-4" />
            {isScanning ? 'กำลังสแกน...' : 'วิเคราะห์ภาพอาหาร'}
          </button>
        </div>
      </section>

      {/* Right / Bottom: Full Nutrition Facts & Log Controls */}
      <section
        className={`${
          compactLayout ? '' : 'lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6'
        } flex flex-col justify-between`}
      >
        {analyzedEmpty ? (
          <div className="min-h-[260px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl space-y-3">
            <Camera className="w-10 h-10 text-slate-300" />
            <div className="text-sm font-bold text-slate-800">
              ยังไม่มีเมนูอาหารในฐานข้อมูลสำหรับจับคู่
            </div>
            <button
              type="button"
              onClick={() => setShowAddFood(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              บันทึกเมนูอาหารใหม่ตอนนี้
            </button>
          </div>
        ) : !matchedFood ? (
          <div className="min-h-[240px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl">
            <ScanSearch className="w-9 h-9 text-slate-300 mb-2.5" />
            <h3 className="text-sm font-bold text-slate-700">รอผลสแกนภาพอาหาร</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              เมื่อถ่ายรูปหรืออัปโหลดภาพอาหาร ระบบจะแสดงข้อมูลแคลอรี่ โปรตีน คาร์บ ไขมัน ใยอาหาร และโซเดียมอย่างละเอียดที่นี่
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <NutritionDetailsCard
              nameTh={matchedFood.nameTh}
              nameEn={matchedFood.nameEn}
              category={matchedFood.category}
              servingUnit={matchedFood.servingUnit}
              servingGrams={matchedFood.servingGrams}
              servings={safeServings}
              nutrition={matchedFood.nutrition}
              description={matchedFood.description}
              compact={compactLayout}
            />

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700">
                  ปรับเปลี่ยนเมนูที่ตรงกับภาพ (หากต้องการแก้ไข)
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddFood(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  + สร้างเมนูใหม่จากภาพนี้
                </button>
              </div>
              <select
                value={matchedFood.id}
                onChange={(e) => {
                  const found = db.foods.find((f) => f.id === e.target.value);
                  if (found) setMatchedFood(found);
                  setAddedSuccess(false);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameTh} ({f.nutrition.calories} kcal)
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    มื้ออาหาร
                  </label>
                  <select
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as MealType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {(Object.keys(MEAL_TYPE_LABELS) as MealType[]).map((mt) => (
                      <option key={mt} value={mt}>
                        {MEAL_TYPE_LABELS[mt].th}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    จำนวนหน่วยบริโภค
                  </label>
                  <input
                    type="number"
                    min={0.25}
                    max={10}
                    step={0.25}
                    value={servings}
                    onChange={(e) => setServings(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {addedSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  บันทึก &quot;{matchedFood.nameTh}&quot; ลง{MEAL_TYPE_LABELS[mealType].th}เรียบร้อยแล้ว
                </div>
              )}

              <button
                type="button"
                onClick={handleAddResultToDiary}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                บันทึกลงไดอารี่อาหารทันที ({Math.round(matchedFood.nutrition.calories * safeServings)} kcal)
              </button>
            </div>
          </div>
        )}
      </section>

      {showAddFood && (
        <FoodMenuModal
          onClose={() => setShowAddFood(false)}
          onSaved={(food) => {
            setMatchedFood(food);
            setAnalyzedEmpty(false);
          }}
        />
      )}
    </div>
  );
}
