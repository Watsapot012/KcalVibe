import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Droplets,
  Flame,
  Link2,
  Plus,
  Scale,
  Trash2,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { GOAL_ADJUSTMENTS, MEAL_TYPE_LABELS } from '../utils/nutrition';
import { CalorieBarChart, DailyCaloriePoint, MacroDonutChart, WeightTrendChart } from './Charts';

interface UserDashboardViewProps {
  onNavigate: (tab: string) => void;
}

export function UserDashboardView({ onNavigate }: UserDashboardViewProps) {
  const {
    currentUser,
    db,
    deleteDiaryEntry,
    addWaterLog,
    addWeightEntry,
    connectTrainerById,
  } = useApp();
  const today = getLocalDateStr(0);

  const [trainerIdInput, setTrainerIdInput] = useState('');
  const [linkMsg, setLinkMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newWeight, setNewWeight] = useState<string>(String(currentUser?.weightKg ?? 65));

  const todayEntries = useMemo(
    () =>
      db.foodDiary.filter(
        (e) => e.userId === currentUser?.id && e.date === today
      ),
    [db.foodDiary, currentUser?.id, today]
  );

  const totals = useMemo(() => {
    return todayEntries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        proteinG: acc.proteinG + e.proteinG,
        carbsG: acc.carbsG + e.carbsG,
        fatG: acc.fatG + e.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }, [todayEntries]);

  const todayWaterMl = useMemo(
    () =>
      db.waterLogs
        .filter((w) => w.userId === currentUser?.id && w.date === today)
        .reduce((s, w) => s + w.amountMl, 0),
    [db.waterLogs, currentUser?.id, today]
  );

  const weeklyData: DailyCaloriePoint[] = useMemo(() => {
    const days: DailyCaloriePoint[] = [];
    for (let i = -6; i <= 0; i++) {
      const dateStr = getLocalDateStr(i);
      const dayEntries = db.foodDiary.filter(
        (e) => e.userId === currentUser?.id && e.date === dateStr
      );
      const sum = dayEntries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          proteinG: acc.proteinG + e.proteinG,
          carbsG: acc.carbsG + e.carbsG,
          fatG: acc.fatG + e.fatG,
        }),
        { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
      );
      days.push({ date: dateStr, ...sum });
    }
    return days;
  }, [db.foodDiary, currentUser?.id]);

  const weightHistory = useMemo(
    () => db.weightHistory.filter((w) => w.userId === currentUser?.id),
    [db.weightHistory, currentUser?.id]
  );

  if (!currentUser) return null;

  const targetKcal = currentUser.dailyCalorieGoal;
  const consumedKcal = Math.round(totals.calories);
  const remainingKcal = targetKcal - consumedKcal;
  const progressPct = Math.min(100, Math.round((totals.calories / Math.max(1, targetKcal)) * 100));
  const isUnderCalorie = consumedKcal < targetKcal;
  const proteinGapG = Math.max(0, Math.round(currentUser.proteinGoalG - totals.proteinG));
  const waterGoalMl = currentUser.waterSettings.dailyGoalMl;
  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(250, waterGoalMl)) * 100));
  const connectedTrainer = db.users.find((u) => u.id === currentUser.trainerId);

  const handleQuickConnectTrainer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = connectTrainerById(currentUser.id, trainerIdInput);
    if (!res.ok) {
      setLinkMsg({ ok: false, text: res.error ?? 'ไม่สามารถเชื่อมต่อได้' });
    } else {
      setLinkMsg({ ok: true, text: `เชื่อมต่อกับ ${res.trainerName} แล้ว` });
      setTrainerIdInput('');
    }
  };

  const handleQuickWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(newWeight);
    if (isNaN(w) || w < 30 || w > 250) return;
    addWeightEntry(currentUser.id, w, today, 'บันทึกน้ำหนัก');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            รหัสสมาชิก {currentUser.publicId} · {GOAL_ADJUSTMENTS[currentUser.goal].labelTh}
          </p>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            สวัสดีคุณ {currentUser.name}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            ติดตามแคลอรี่ การดื่มน้ำ และเป้าหมายโภชนาการประจำวัน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('diary')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            บันทึกอาหารวันนี้
          </button>
          <button
            type="button"
            onClick={() => onNavigate('meal-plan')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            จัดตารางอาหาร
          </button>
          <button
            type="button"
            onClick={() => onNavigate('aiscan')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            AI Scan
          </button>
        </div>
      </div>

      {/* System Under-Calorie Warning & Recommendation */}
      {isUnderCalorie && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-amber-950">
                คำแนะนำจากระบบ: วันนี้คุณรับประทานพลังงานยังไม่ถึงเป้าหมาย ({consumedKcal.toLocaleString()} / {targetKcal.toLocaleString()} kcal)
              </div>
              <p className="text-xs text-amber-900 leading-relaxed">
                ยังขาดพลังงานอีก{' '}
                <strong className="font-mono">{remainingKcal.toLocaleString()} kcal</strong>{' '}
                การรับประทานพลังงานต่ำกว่าเป้าหมายต่อเนื่องอาจทำให้ร่างกายอ่อนเพลียและสูญเสียมวลกล้ามเนื้อได้{' '}
                {proteinGapG > 0
                  ? `แนะนำเพิ่มอาหารมื้อว่างหรือมื้อเย็นที่มีโปรตีนประมาณ ${proteinGapG} g พร้อมคาร์โบไฮเดรตเชิงซ้อน`
                  : 'แนะนำเติมอาหารว่างที่มีคุณค่าทางโภชนาการเพื่อให้พลังงานถึงเป้าหมาย'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('diary')}
            className="px-4 py-2 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            เพิ่มอาหารให้ถึงเป้า
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>แคลอรี่วันนี้ (Intake)</span>
            <Flame className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {consumedKcal.toLocaleString()}
            <span className="text-sm font-normal text-slate-500 ml-1">kcal</span>
          </div>
          <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                remainingKcal < 0 ? 'bg-amber-500' : 'bg-blue-600'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            {progressPct}% ของเป้าหมาย {targetKcal.toLocaleString()} kcal
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>การดื่มน้ำวันนี้ (Water)</span>
            <Droplets className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
            {todayWaterMl.toLocaleString()}
            <span className="text-sm font-normal text-slate-500 ml-1">
              / {waterGoalMl.toLocaleString()} ml
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => addWaterLog(currentUser.id, 250, today)}
              className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer font-mono"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => onNavigate('water')}
              className="text-xs text-slate-600 hover:text-blue-700 underline cursor-pointer"
            >
              ตั้งเวลาแจ้งเตือน ({waterPct}%)
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-2">โปรตีนวันนี้ (Protein)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totals.proteinG.toFixed(1)}
            <span className="text-sm font-normal text-slate-500 ml-1">
              / {currentUser.proteinGoalG} g
            </span>
          </div>
          <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{
                width: `${Math.min(100, Math.round((totals.proteinG / Math.max(1, currentUser.proteinGoalG)) * 100))}%`,
              }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            C {totals.carbsG.toFixed(0)}g · F {totals.fatG.toFixed(0)}g
          </div>
        </div>

        {/* Connected Trainer Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>เทรนเนอร์ผู้ดูแล (Coach)</span>
            <Link2 className="w-4 h-4 text-emerald-600" />
          </div>
          {connectedTrainer ? (
            <div>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-1">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{connectedTrainer.name}</span>
              </div>
              <div className="text-xs font-mono text-slate-500 mt-0.5">
                ID: {connectedTrainer.publicId}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('meal-plan')}
                className="mt-2 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                ดูตารางอาหารจากโค้ช →
              </button>
            </div>
          ) : (
            <form onSubmit={handleQuickConnectTrainer} className="space-y-1.5 mt-1">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={trainerIdInput}
                  onChange={(e) => setTrainerIdInput(e.target.value)}
                  placeholder="Trainer ID (TR-...)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono uppercase border border-slate-200 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer shrink-0"
                >
                  เพิ่ม
                </button>
              </div>
              {linkMsg && (
                <div
                  className={`text-[11px] ${
                    linkMsg.ok ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {linkMsg.text}
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              สถิติการรับประทานอาหาร 7 วันล่าสุด (7-Day Intake)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              เปรียบเทียบแคลอรี่ที่รับประทานจริงกับเป้าหมาย {targetKcal.toLocaleString()} kcal/วัน
            </p>
          </div>
          <CalorieBarChart data={weeklyData} targetCalories={targetKcal} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              สัดส่วนสารอาหารหลักวันนี้ (Macronutrients)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              โปรตีน คาร์โบไฮเดรต และไขมัน
            </p>
            <MacroDonutChart
              proteinG={totals.proteinG}
              carbsG={totals.carbsG}
              fatG={totals.fatG}
            />
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>เป้าหมาย: P {currentUser.proteinGoalG}g · C {currentUser.carbsGoalG}g · F {currentUser.fatGoalG}g</span>
          </div>
        </div>
      </div>

      {/* Weight Tracking + Recent Diary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">ติดตามน้ำหนัก (Weight Trend)</h3>
              <p className="text-xs text-slate-500">
                ปัจจุบัน {currentUser.weightKg} กก. · เป้าหมาย {currentUser.targetWeightKg} กก.
              </p>
            </div>
            <Scale className="w-5 h-5 text-blue-600" />
          </div>

          <WeightTrendChart
            points={weightHistory}
            targetWeightKg={currentUser.targetWeightKg}
          />

          <form onSubmit={handleQuickWeight} className="flex gap-2 pt-2 border-t border-slate-100">
            <input
              type="number"
              step="0.1"
              min={30}
              max={250}
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              className="flex-1 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              บันทึกน้ำหนักวันนี้
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                รายการอาหารวันนี้ (Today&apos;s Food Logs)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                บันทึกแล้ว {todayEntries.length} รายการ
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              จัดการทั้งหมด
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayEntries.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
              <Utensils className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">ยังไม่มีรายการอาหารสำหรับวันนี้</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                เริ่มต้นเพิ่มเมนูอาหารใหม่หรือบันทึกมื้ออาหารแรกของคุณ
              </p>
              <button
                type="button"
                onClick={() => onNavigate('diary')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                บันทึกอาหารมื้อแรก
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3 font-medium">มื้อ</th>
                    <th className="py-2 pr-3 font-medium">เมนูอาหาร</th>
                    <th className="py-2 pr-3 font-medium text-right">P / C / F</th>
                    <th className="py-2 pr-3 font-medium text-right">พลังงาน</th>
                    <th className="py-2 font-medium text-right">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todayEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 pr-3 text-xs text-slate-600 whitespace-nowrap">
                        {MEAL_TYPE_LABELS[entry.mealType].th}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {entry.foodNameTh}
                        <span className="text-xs text-slate-400 ml-1.5 font-mono">
                          ×{entry.servings}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {entry.proteinG.toFixed(0)}/{entry.carbsG.toFixed(0)}/{entry.fatG.toFixed(0)}g
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-semibold text-blue-700 whitespace-nowrap">
                        {Math.round(entry.calories)} kcal
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteDiaryEntry(entry.id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
