import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodNutrition } from '../types/kcalvibe';

interface NutritionDetailsCardProps {
  nameTh?: string;
  nameEn?: string;
  category?: string;
  servingUnit?: string;
  servingGrams?: number;
  servings?: number;
  nutrition: FoodNutrition;
  description?: string;
  compact?: boolean;
}

function MacroRing({
  label,
  pct,
  grams,
  strokeColor,
  textColor,
}: {
  label: string;
  pct: number;
  grams: number;
  strokeColor: string;
  textColor: string;
}) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center bg-white border border-slate-200 rounded-xl py-2.5 px-2">
      <div className="relative w-14 h-14">
        <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
          <circle cx="30" cy="30" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="5" />
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-[10px] text-slate-500">{label}</span>
          <span className={`text-[11px] font-bold font-mono tabular-nums mt-0.5 ${textColor}`}>
            {pct}%
          </span>
        </div>
      </div>
      <div className="text-xs font-bold font-mono tabular-nums text-slate-900 mt-1">
        {grams} g
      </div>
    </div>
  );
}

export function NutritionDetailsCard({
  nameTh,
  nameEn,
  category,
  servingUnit,
  servingGrams,
  servings = 1,
  nutrition,
  description,
  compact = false,
}: NutritionDetailsCardProps) {
  const { currentUser } = useApp();
  const [tableOpen, setTableOpen] = useState(!compact);

  const mult = Math.max(0.25, Number(servings) || 1);
  const calories = Math.round(nutrition.calories * mult);
  const proteinG = Number((nutrition.proteinG * mult).toFixed(1));
  const carbsG = Number((nutrition.carbsG * mult).toFixed(1));
  const fatG = Number((nutrition.fatG * mult).toFixed(1));
  const fiberG = Number(((nutrition.fiberG ?? 0) * mult).toFixed(1));
  const sodiumMg = Math.round((nutrition.sodiumMg ?? 0) * mult);

  const scaleOpt = (val?: number, decimals = 1) =>
    val !== undefined && Number.isFinite(val)
      ? Number((val * mult).toFixed(decimals))
      : null;

  const addedSugarG = scaleOpt(nutrition.addedSugarG, 1);
  const sugarAlcoholG = scaleOpt(nutrition.sugarAlcoholG, 1);
  const saturatedFatG = scaleOpt(nutrition.saturatedFatG, 1);
  const transFatG = scaleOpt(nutrition.transFatG, 1);
  const polyunsaturatedFatG = scaleOpt(nutrition.polyunsaturatedFatG, 1);
  const monounsaturatedFatG = scaleOpt(nutrition.monounsaturatedFatG, 1);
  const cholesterolMg = scaleOpt(nutrition.cholesterolMg, 0);
  const potassiumMg = scaleOpt(nutrition.potassiumMg, 0);

  const totalGrams = servingGrams ? Math.round(servingGrams * mult) : null;

  const pKcal = proteinG * 4;
  const cKcal = carbsG * 4;
  const fKcal = fatG * 9;
  const macroTotalKcal = Math.max(1, pKcal + cKcal + fKcal);

  const pPct = Math.round((pKcal / macroTotalKcal) * 100);
  const cPct = Math.round((cKcal / macroTotalKcal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  // % of User's Daily Goal (matching Slide 12)
  const kcalGoal = Math.max(1, currentUser?.dailyCalorieGoal ?? 2000);
  const carbsGoal = Math.max(1, currentUser?.carbsGoalG ?? 220);
  const proteinGoal = Math.max(1, currentUser?.proteinGoalG ?? 130);
  const fatGoal = Math.max(1, currentUser?.fatGoalG ?? 65);

  const goalKcalPct = Math.round((calories / kcalGoal) * 100);
  const goalCarbsPct = Math.round((carbsG / carbsGoal) * 100);
  const goalProteinPct = Math.round((proteinG / proteinGoal) * 100);
  const goalFatPct = Math.round((fatG / fatGoal) * 100);

  const fiberRdiPct = Math.min(100, Math.round((fiberG / 25) * 100));
  const sodiumRdiPct = Math.round((sodiumMg / 2000) * 100);

  const highlights: string[] = [];
  if (proteinG >= 25) highlights.push('โปรตีนสูงช่วยเสริมสร้างกล้ามเนื้อ');
  if (fatG <= 10) highlights.push('ไขมันต่ำ');
  if (fiberG >= 4.5) highlights.push('ใยอาหารสูงช่วยระบบขับถ่าย');
  if (sodiumMg >= 800) highlights.push('โซเดียมค่อนข้างสูง แนะนำดื่มน้ำเพิ่ม');

  const formatMetric = (val: number | null, unit: string) =>
    val === null ? '-' : `${val.toLocaleString()} ${unit}`;

  const tableRows: { label: string; value: string; indent?: boolean; bold?: boolean }[] = [
    { label: 'แคลอรี่ (Calories)', value: `${calories.toLocaleString()} Cal`, bold: true },
    { label: 'คาร์บ (Carbohydrate)', value: `${carbsG} g`, bold: true },
    { label: `ใยอาหาร (${fiberRdiPct}% RDI)`, value: `${fiberG} g`, indent: true },
    { label: 'น้ำตาลที่เติม (Added Sugar)', value: formatMetric(addedSugarG, 'g'), indent: true },
    { label: 'น้ำตาลแอลกอฮอล์ (Sugar Alcohol)', value: formatMetric(sugarAlcoholG, 'g'), indent: true },
    { label: 'โปรตีน (Protein)', value: `${proteinG} g`, bold: true },
    { label: 'ไขมันทั้งหมด (Total Fat)', value: `${fatG} g`, bold: true },
    { label: 'ไขมันอิ่มตัว (Saturated Fat)', value: formatMetric(saturatedFatG, 'g'), indent: true },
    { label: 'ไขมันทรานส์ (Trans Fat)', value: formatMetric(transFatG, 'g'), indent: true },
    { label: 'ไขมันไม่อิ่มตัวเชิงซ้อน', value: formatMetric(polyunsaturatedFatG, 'g'), indent: true },
    { label: 'ไขมันไม่อิ่มตัวเชิงเดี่ยว', value: formatMetric(monounsaturatedFatG, 'g'), indent: true },
    { label: 'คอเลสเตอรอล (Cholesterol)', value: formatMetric(cholesterolMg, 'mg') },
    { label: `โซเดียม (${sodiumRdiPct}% 2,000mg)`, value: `${sodiumMg.toLocaleString()} mg` },
    { label: 'แร่ธาตุโพแทสเซียม (Potassium)', value: formatMetric(potassiumMg, 'mg') },
  ];

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
      {/* Header Calorie Summary */}
      <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-200/80">
        <div className="min-w-0">
          {category && (
            <div className="text-[11px] font-medium text-blue-700">
              {category}
              {servingUnit ? ` · ${mult} ${servingUnit}` : ''}
              {totalGrams ? ` (~${totalGrams} กรัม)` : ''}
            </div>
          )}
          {nameTh && (
            <div className="text-sm font-bold text-slate-900 mt-0.5 truncate">{nameTh}</div>
          )}
          {nameEn && <div className="text-xs text-slate-500 truncate">{nameEn}</div>}
          {!nameTh && !category && (
            <div className="text-xs font-semibold text-slate-700">
              สรุปโภชนาการ ({mult} {servingUnit ?? 'หน่วย'})
              {totalGrams ? ` · ${totalGrams} กรัม` : ''}
            </div>
          )}
        </div>

        <div className="text-right shrink-0 font-mono tabular-nums">
          <div className="inline-flex items-center gap-1 text-base font-bold text-blue-700">
            <Flame className="w-4 h-4 text-orange-500" />
            {calories.toLocaleString()} Cal
          </div>
          {totalGrams && (
            <div className="text-[11px] text-slate-500">
              {Math.round((calories / Math.max(1, totalGrams)) * 100)} kcal / 100g
            </div>
          )}
        </div>
      </div>

      {/* 3 Macro Percentage Rings (Slide 12 FoodData Central Layout) */}
      <div className="grid grid-cols-3 gap-2.5">
        <MacroRing
          label="คาร์บ"
          pct={cPct}
          grams={carbsG}
          strokeColor="#10b981"
          textColor="text-emerald-700"
        />
        <MacroRing
          label="โปรตีน"
          pct={pPct}
          grams={proteinG}
          strokeColor="#2563eb"
          textColor="text-blue-700"
        />
        <MacroRing
          label="ไขมัน"
          pct={fPct}
          grams={fatG}
          strokeColor="#f59e0b"
          textColor="text-amber-700"
        />
      </div>

      {/* % Daily Goal Strip (Slide 12) */}
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="text-[11px] font-semibold text-slate-700 mb-2">
          เปอร์เซ็นต์เป้าหมายรายวัน (% of Daily Goal)
        </div>
        <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
          <div>
            <div className="text-[11px] text-slate-500">แคลอรี่</div>
            <div className="text-xs font-bold text-blue-700 mt-0.5">{goalKcalPct}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">คาร์บ</div>
            <div className="text-xs font-bold text-emerald-700 mt-0.5">{goalCarbsPct}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">โปรตีน</div>
            <div className="text-xs font-bold text-blue-700 mt-0.5">{goalProteinPct}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">ไขมัน</div>
            <div className="text-xs font-bold text-amber-700 mt-0.5">{goalFatPct}%</div>
          </div>
        </div>
      </div>

      {/* Collapsible Full Nutrition Facts Table (FoodData Central style - Slide 12) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setTableOpen((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span>ตารางโภชนาการเชิงลึก (Nutrition Facts · FoodData Central)</span>
          {tableOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {tableOpen && (
          <div className="divide-y divide-slate-100 border-t border-slate-200 px-3.5">
            {tableRows.map((row) => (
              <div
                key={row.label}
                className="py-2 flex items-center justify-between text-xs gap-2"
              >
                <span
                  className={`${
                    row.indent
                      ? 'pl-3 text-slate-500'
                      : row.bold
                        ? 'font-semibold text-slate-900'
                        : 'font-medium text-slate-700'
                  }`}
                >
                  {row.label}
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-800 shrink-0">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Description & Nutritional Highlights */}
      {(description || highlights.length > 0) && (
        <div className="pt-0.5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
          {highlights.length > 0 && (
            <div className="flex items-start gap-1.5 text-blue-800 font-medium">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600" />
              <span>จุดเด่นทางโภชนาการ: {highlights.join(' · ')}</span>
            </div>
          )}
          {description && <p className="text-slate-600">{description}</p>}
        </div>
      )}
    </div>
  );
}
