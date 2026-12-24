import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodCategory, FoodItem } from '../types/kcalvibe';
import { compressImageFileToDataUrl, resolveAssetUrl } from '../utils/image';

const CATEGORIES: FoodCategory[] = [
  'อาหารจานเดียว',
  'กับข้าวและแกง',
  'คลีนและสุขภาพ',
  'ของว่างและผลไม้',
  'เครื่องดื่ม',
];

interface FoodMenuModalProps {
  initialFood?: FoodItem | null;
  onClose: () => void;
  onSaved?: (food: FoodItem) => void;
}

export function FoodMenuModal({ initialFood, onClose, onSaved }: FoodMenuModalProps) {
  const { currentUser, addFoodItem, updateFoodItem } = useApp();

  const [nameTh, setNameTh] = useState(initialFood?.nameTh ?? '');
  const [nameEn, setNameEn] = useState(initialFood?.nameEn ?? '');
  const [category, setCategory] = useState<FoodCategory>(
    initialFood?.category ?? 'อาหารจานเดียว'
  );
  const [servingUnit, setServingUnit] = useState(initialFood?.servingUnit ?? 'จาน (Plate)');
  const [servingGrams, setServingGrams] = useState(initialFood?.servingGrams ?? 300);
  const [calories, setCalories] = useState(initialFood?.nutrition.calories ?? 400);
  const [proteinG, setProteinG] = useState(initialFood?.nutrition.proteinG ?? 25);
  const [carbsG, setCarbsG] = useState(initialFood?.nutrition.carbsG ?? 45);
  const [fatG, setFatG] = useState(initialFood?.nutrition.fatG ?? 12);
  const [fiberG, setFiberG] = useState(initialFood?.nutrition.fiberG ?? 3);
  const [sodiumMg, setSodiumMg] = useState(initialFood?.nutrition.sodiumMg ?? 500);
  const [showExtended, setShowExtended] = useState(false);
  const [addedSugarG, setAddedSugarG] = useState<string>(
    initialFood?.nutrition.addedSugarG !== undefined ? String(initialFood.nutrition.addedSugarG) : ''
  );
  const [saturatedFatG, setSaturatedFatG] = useState<string>(
    initialFood?.nutrition.saturatedFatG !== undefined ? String(initialFood.nutrition.saturatedFatG) : ''
  );
  const [transFatG, setTransFatG] = useState<string>(
    initialFood?.nutrition.transFatG !== undefined ? String(initialFood.nutrition.transFatG) : ''
  );
  const [polyFatG, setPolyFatG] = useState<string>(
    initialFood?.nutrition.polyunsaturatedFatG !== undefined
      ? String(initialFood.nutrition.polyunsaturatedFatG)
      : ''
  );
  const [monoFatG, setMonoFatG] = useState<string>(
    initialFood?.nutrition.monounsaturatedFatG !== undefined
      ? String(initialFood.nutrition.monounsaturatedFatG)
      : ''
  );
  const [cholesterolMg, setCholesterolMg] = useState<string>(
    initialFood?.nutrition.cholesterolMg !== undefined ? String(initialFood.nutrition.cholesterolMg) : ''
  );
  const [potassiumMg, setPotassiumMg] = useState<string>(
    initialFood?.nutrition.potassiumMg !== undefined ? String(initialFood.nutrition.potassiumMg) : ''
  );
  const [description, setDescription] = useState(initialFood?.description ?? '');
  const [imageUrl, setImageUrl] = useState<string | undefined>(initialFood?.imageUrl);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 480, 0.78);
      setImageUrl(compressed);
    } catch {
      // ignore invalid image files
    }
  };

  const toOptNum = (raw: string) => {
    if (raw.trim() === '') return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameTh.trim()) return;

    const payload = {
      nameTh: nameTh.trim(),
      nameEn: nameEn.trim() || nameTh.trim(),
      category,
      servingUnit: servingUnit.trim() || 'จาน',
      servingGrams: Number(servingGrams) || 100,
      nutrition: {
        calories: Math.max(0, Number(calories) || 0),
        proteinG: Math.max(0, Number(proteinG) || 0),
        carbsG: Math.max(0, Number(carbsG) || 0),
        fatG: Math.max(0, Number(fatG) || 0),
        fiberG: Math.max(0, Number(fiberG) || 0),
        sodiumMg: Math.max(0, Number(sodiumMg) || 0),
        addedSugarG: toOptNum(addedSugarG),
        saturatedFatG: toOptNum(saturatedFatG),
        transFatG: toOptNum(transFatG),
        polyunsaturatedFatG: toOptNum(polyFatG),
        monounsaturatedFatG: toOptNum(monoFatG),
        cholesterolMg: toOptNum(cholesterolMg),
        potassiumMg: toOptNum(potassiumMg),
      },
      imageUrl,
      plateAccent: 'blue' as const,
      description: description.trim() || 'เมนูอาหารที่บันทึกโดยผู้ใช้งาน',
      keywords: [nameTh.trim(), nameEn.trim()],
      createdBy: currentUser?.id ?? 'user',
    };

    if (initialFood) {
      updateFoodItem(initialFood.id, payload);
      onSaved?.({ ...initialFood, ...payload });
    } else {
      const created = addFoodItem(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {initialFood ? 'แก้ไขเมนูอาหาร' : 'บันทึกเมนูอาหารใหม่ (Add New Food Menu)'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Food Image Upload */}
        <div className="flex items-center gap-4">
          {imageUrl ? (
            <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0">
              <img src={resolveAssetUrl(imageUrl)} alt="รูปอาหาร" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
              <ImagePlus className="w-6 h-6" />
            </div>
          )}
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              รูปภาพเมนูอาหาร (อัปโหลดจากเครื่อง · ไม่บังคับ)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อเมนู (ภาษาไทย) *
            </label>
            <input
              type="text"
              required
              value={nameTh}
              onChange={(e) => setNameTh(e.target.value)}
              placeholder="เช่น ข้าวกะเพราอกไก่"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อเมนู (English)
            </label>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="เช่น Basil Chicken Rice"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">หมวดหมู่</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FoodCategory)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">หน่วยบริโภค</label>
            <input
              type="text"
              value={servingUnit}
              onChange={(e) => setServingUnit(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              น้ำหนักต่อหน่วย (กรัม)
            </label>
            <input
              type="number"
              min={1}
              value={servingGrams}
              onChange={(e) => setServingGrams(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              พลังงาน (kcal) *
            </label>
            <input
              type="number"
              required
              min={0}
              value={calories}
              onChange={(e) => setCalories(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">โปรตีน (g)</label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={proteinG}
              onChange={(e) => setProteinG(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">คาร์โบไฮเดรต (g)</label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={carbsG}
              onChange={(e) => setCarbsG(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ไขมัน (g)</label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={fatG}
              onChange={(e) => setFatG(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ใยอาหาร (g)</label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={fiberG}
              onChange={(e) => setFiberG(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">โซเดียม (mg)</label>
            <input
              type="number"
              min={0}
              value={sodiumMg}
              onChange={(e) => setSodiumMg(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl bg-slate-50 p-3 space-y-3">
          <button
            type="button"
            onClick={() => setShowExtended((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <span>สารอาหารเชิงลึก (FoodData Central · ไม่บังคับ)</span>
            <span>{showExtended ? 'ซ่อน' : '+ กรอกเพิ่มเติม'}</span>
          </button>

          {showExtended && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">น้ำตาลที่เติม (g)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={addedSugarG}
                  onChange={(e) => setAddedSugarG(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">ไขมันอิ่มตัว (g)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={saturatedFatG}
                  onChange={(e) => setSaturatedFatG(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">ไขมันทรานส์ (g)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={transFatG}
                  onChange={(e) => setTransFatG(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">ไขมันไม่อิ่มตัวเชิงซ้อน (g)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={polyFatG}
                  onChange={(e) => setPolyFatG(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">ไขมันไม่อิ่มตัวเชิงเดี่ยว (g)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={monoFatG}
                  onChange={(e) => setMonoFatG(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">คอเลสเตอรอล (mg)</label>
                <input
                  type="number"
                  min={0}
                  value={cholesterolMg}
                  onChange={(e) => setCholesterolMg(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">โพแทสเซียม (mg)</label>
                <input
                  type="number"
                  min={0}
                  value={potassiumMg}
                  onChange={(e) => setPotassiumMg(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            รายละเอียด / ส่วนประกอบเพิ่มเติม
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="เช่น อกไก่ไม่ติดหนัง ผัดน้ำแทนน้ำมัน"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            บันทึกเมนูอาหาร
          </button>
        </div>
      </form>
    </div>
  );
}
