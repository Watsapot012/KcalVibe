import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ActivityLevel, Gender, HealthGoal } from '../types/kcalvibe';
import {
  ACTIVITY_MULTIPLIERS,
  GOAL_ADJUSTMENTS,
  calculateBMR,
  calculateTDEE,
  calculateTargetMacros,
} from '../utils/nutrition';

export function BmrTdeeView() {
  const { currentUser, updateUserProfile } = useApp();

  const [gender, setGender] = useState<Gender>(currentUser?.gender ?? 'male');
  const [age, setAge] = useState<number>(currentUser?.age ?? 25);
  const [weightKg, setWeightKg] = useState<number>(currentUser?.weightKg ?? 68);
  const [heightCm, setHeightCm] = useState<number>(currentUser?.heightCm ?? 172);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    currentUser?.activityLevel ?? 'moderate'
  );
  const [goal, setGoal] = useState<HealthGoal>(currentUser?.goal ?? 'lose');
  const [savedNotice, setSavedNotice] = useState(false);

  const results = useMemo(() => {
    const safeAge = Math.max(12, Math.min(100, Number(age) || 25));
    const safeWeight = Math.max(30, Math.min(250, Number(weightKg) || 65));
    const safeHeight = Math.max(120, Math.min(230, Number(heightCm) || 170));

    const bmr = calculateBMR(gender, safeWeight, safeHeight, safeAge);
    const tdee = calculateTDEE(bmr, activityLevel);
    const targetCalories = Math.max(1200, tdee + GOAL_ADJUSTMENTS[goal].deltaKcal);
    const macros = calculateTargetMacros(targetCalories, goal);
    const bmi = Number((safeWeight / Math.pow(safeHeight / 100, 2)).toFixed(1));

    return { bmr, tdee, targetCalories, macros, bmi };
  }, [gender, age, weightKg, heightCm, activityLevel, goal]);

  const handleSaveToProfile = () => {
    if (!currentUser) return;
    updateUserProfile(currentUser.id, {
      gender,
      age: Number(age),
      weightKg: Number(weightKg),
      heightCm: Number(heightCm),
      activityLevel,
      goal,
      dailyCalorieGoal: results.targetCalories,
      proteinGoalG: results.macros.proteinG,
      carbsGoalG: results.macros.carbsG,
      fatGoalG: results.macros.fatG,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Input Form */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              เครื่องคำนวณ BMR & TDEE (Metabolic Calculator)
            </h2>
            <p className="text-xs text-slate-500">
              ใช้สมการ Mifflin-St Jeor เพื่อประเมินพลังงานที่ร่างกายต้องการต่อวัน
            </p>
          </div>
        </div>

        {/* Gender */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">เพศ (Gender)</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'male' as Gender, label: 'ชาย (Male)' },
              { id: 'female' as Gender, label: 'หญิง (Female)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setGender(item.id)}
                className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  gender === item.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Age, Weight, Height */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              อายุ (ปี · Age)
            </label>
            <input
              type="number"
              min={12}
              max={100}
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              น้ำหนัก (กก. · Weight)
            </label>
            <input
              type="number"
              min={30}
              max={250}
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              ส่วนสูง (ซม. · Height)
            </label>
            <input
              type="number"
              min={120}
              max={230}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        {/* Activity Level */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            ระดับกิจกรรมประจำสัปดาห์ (Activity Level)
          </label>
          <div className="space-y-2">
            {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((level) => {
              const info = ACTIVITY_MULTIPLIERS[level];
              const active = activityLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setActivityLevel(level)}
                  className={`w-full text-left px-4 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-blue-50 border-blue-600 text-blue-950'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium">{info.labelTh}</div>
                    <div className="text-xs text-slate-500">
                      {info.labelEn} · {info.descTh}
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-700 shrink-0">
                    ×{info.factor}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Goal */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            เป้าหมายด้านสุขภาพ (Health Goal)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(Object.keys(GOAL_ADJUSTMENTS) as HealthGoal[]).map((g) => {
              const active = goal === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{GOAL_ADJUSTMENTS[g].labelTh}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {GOAL_ADJUSTMENTS[g].labelEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Output Results */}
      <section className="lg:col-span-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            ผลการวิเคราะห์พลังงานของคุณ (Calculated Results)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">BMR พลังงานพื้นฐาน</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {results.bmr.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">kcal / วัน</div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="text-xs text-blue-700 font-medium">TDEE พลังงานที่ใช้จริง</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                {results.tdee.toLocaleString()}
              </div>
              <div className="text-[11px] text-blue-600 mt-1">kcal / วัน</div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-800 font-medium">เป้าหมายที่แนะนำ</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                {results.targetCalories.toLocaleString()}
              </div>
              <div className="text-[11px] text-emerald-700 mt-1">kcal / วัน</div>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 border-t border-slate-100 pt-5">
            <div>
              <span className="font-semibold text-slate-900">คำอธิบาย BMR (Basal Metabolic Rate): </span>
              คือพลังงานขั้นต่ำที่ร่างกายใช้ในการหายใจ สูบฉีดเลือด และรักษาอุณหภูมิร่างกายในขณะพักผ่อนเต็มที่
            </div>
            <div>
              <span className="font-semibold text-slate-900">คำอธิบาย TDEE (Total Daily Energy Expenditure): </span>
              คือพลังงานรวมทั้งหมดที่ร่างกายเผาผลาญต่อวันเมื่อรวมกิจวัตรประจำวันและการออกกำลังกาย (BMR × {ACTIVITY_MULTIPLIERS[activityLevel].factor})
            </div>
            <div>
              <span className="font-semibold text-slate-900">แนวทางตามเป้าหมาย ({GOAL_ADJUSTMENTS[goal].labelTh}): </span>
              {GOAL_ADJUSTMENTS[goal].descTh} · ค่า BMI ปัจจุบันของคุณคือ{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900">{results.bmi}</span>
            </div>
          </div>

          {/* Macro Target Preview */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-3">
              สัดส่วนสารอาหารที่แนะนำต่อวัน (Recommended Daily Macros)
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">โปรตีน (Protein)</div>
                <div className="text-lg font-bold font-mono tabular-nums text-blue-600 mt-0.5">
                  {results.macros.proteinG} g
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">คาร์บ (Carbs)</div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 mt-0.5">
                  {results.macros.carbsG} g
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">ไขมัน (Fat)</div>
                <div className="text-lg font-bold font-mono tabular-nums text-amber-600 mt-0.5">
                  {results.macros.fatG} g
                </div>
              </div>
            </div>
          </div>

          {savedNotice && (
            <div className="mt-4 flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              อัปเดตเป้าหมายแคลอรี่และสารอาหารในโปรไฟล์ของคุณเรียบร้อยแล้ว
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveToProfile}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            บันทึกเป้าหมายนี้ลงโปรไฟล์ของฉัน (Save Goal)
          </button>
        </div>
      </section>
    </div>
  );
}
