import React, { useState } from 'react';
import { formatThaiShortDate } from '../utils/nutrition';

export interface DailyCaloriePoint {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function CalorieBarChart({
  data,
  targetCalories,
}: {
  data: DailyCaloriePoint[];
  targetCalories: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safeTarget = Math.max(1, Number(targetCalories) || 2000);
  const maxVal = Math.max(safeTarget * 1.25, ...data.map((d) => d.calories), 1200);
  const targetPct = Math.min(95, (safeTarget / maxVal) * 100);

  return (
    <div className="w-full">
      <div className="relative h-56 flex items-end gap-2 sm:gap-3 pt-6 pb-2 border-b border-slate-200">
        {/* Target reference line */}
        <div
          className="absolute left-0 right-0 border-t border-dashed border-emerald-500/80 pointer-events-none z-10 flex justify-end"
          style={{ bottom: `${targetPct}%` }}
        >
          <span className="text-[11px] font-mono tabular-nums text-emerald-700 bg-white/95 px-1.5 -mt-2.5 border border-emerald-200 rounded">
            เป้า {safeTarget.toLocaleString()} kcal
          </span>
        </div>

        {data.map((point, idx) => {
          const heightPct = Math.max(4, Math.min(100, (point.calories / maxVal) * 100));
          const isOver = point.calories > safeTarget;
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={point.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
            >
              {isHovered && (
                <div className="absolute -top-2 z-20 -translate-y-full bg-slate-900 text-white text-xs rounded-lg px-2.5 py-2 shadow-md whitespace-nowrap pointer-events-none">
                  <div className="font-medium">{formatThaiShortDate(point.date)}</div>
                  <div className="font-mono tabular-nums text-blue-200">
                    {Math.round(point.calories).toLocaleString()} kcal
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                    P {Math.round(point.proteinG)}g · C {Math.round(point.carbsG)}g · F {Math.round(point.fatG)}g
                  </div>
                </div>
              )}

              <div className="w-full max-w-[44px] h-full flex items-end justify-center">
                <div
                  className={`w-full rounded-t-md transition-all duration-200 ${
                    point.calories === 0
                      ? 'bg-slate-200'
                      : isOver
                        ? 'bg-blue-600 group-hover:bg-blue-700'
                        : 'bg-emerald-500 group-hover:bg-emerald-600'
                  }`}
                  style={{ height: `${point.calories === 0 ? 3 : heightPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 pt-2">
        {data.map((point) => (
          <div key={point.date} className="flex-1 text-center">
            <div className="text-[11px] text-slate-500 whitespace-nowrap">
              {formatThaiShortDate(point.date)}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-700 font-medium">
              {Math.round(point.calories)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MacroDonutChart({
  proteinG,
  carbsG,
  fatG,
}: {
  proteinG: number;
  carbsG: number;
  fatG: number;
}) {
  const pKcal = proteinG * 4;
  const cKcal = carbsG * 4;
  const fKcal = fatG * 9;
  const totalKcal = Math.max(1, pKcal + cKcal + fKcal);
  const hasData = proteinG + carbsG + fatG > 0;

  const pPct = hasData ? (pKcal / totalKcal) * 100 : 34;
  const cPct = hasData ? (cKcal / totalKcal) * 100 : 33;
  const fPct = hasData ? (fKcal / totalKcal) * 100 : 33;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  const pLen = (pPct / 100) * circumference;
  const cLen = (cPct / 100) * circumference;
  const fLen = (fPct / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />
          {hasData && (
            <>
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#2563eb"
                strokeWidth="16"
                strokeDasharray={`${pLen} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#10b981"
                strokeWidth="16"
                strokeDasharray={`${cLen} ${circumference}`}
                strokeDashoffset={-pLen}
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="16"
                strokeDasharray={`${fLen} ${circumference}`}
                strokeDashoffset={-(pLen + cLen)}
              />
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
            {hasData ? Math.round(totalKcal).toLocaleString() : 0}
          </span>
          <span className="text-[11px] text-slate-500">kcal สารอาหาร</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-blue-600 shrink-0" />
            <span className="text-slate-700 font-medium">โปรตีน (Protein)</span>
          </div>
          <span className="font-mono tabular-nums text-slate-900 font-semibold">
            {proteinG.toFixed(1)} g · {hasData ? Math.round(pPct) : 0}%
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-emerald-500 shrink-0" />
            <span className="text-slate-700 font-medium">คาร์โบไฮเดรต (Carbs)</span>
          </div>
          <span className="font-mono tabular-nums text-slate-900 font-semibold">
            {carbsG.toFixed(1)} g · {hasData ? Math.round(cPct) : 0}%
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-amber-500 shrink-0" />
            <span className="text-slate-700 font-medium">ไขมัน (Fat)</span>
          </div>
          <span className="font-mono tabular-nums text-slate-900 font-semibold">
            {fatG.toFixed(1)} g · {hasData ? Math.round(fPct) : 0}%
          </span>
        </div>
      </div>
    </div>
  );
}

export interface WeightPoint {
  date: string;
  weightKg: number;
  note?: string;
}

export function WeightTrendChart({
  points,
  targetWeightKg,
}: {
  points: WeightPoint[];
  targetWeightKg: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
        ยังไม่มีข้อมูลประวัติน้ำหนัก
      </div>
    );
  }

  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const weights = sorted.map((p) => p.weightKg);
  const minW = Math.floor(Math.min(...weights, targetWeightKg) - 2);
  const maxW = Math.ceil(Math.max(...weights, targetWeightKg) + 2);
  const span = Math.max(1, maxW - minW);

  const width = 600;
  const height = 200;
  const padX = 40;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = sorted.map((p, i) => {
    const x = sorted.length === 1 ? padX + innerW / 2 : padX + (i / (sorted.length - 1)) * innerW;
    const y = padY + ((maxW - p.weightKg) / span) * innerH;
    return { ...p, x, y };
  });

  const targetY = padY + ((maxW - targetWeightKg) / span) * innerH;
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        <defs>
          <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid */}
        {[0, 0.5, 1].map((t) => {
          const y = padY + t * innerH;
          const val = (maxW - t * span).toFixed(1);
          return (
            <g key={t}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Target Weight line */}
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#10b981"
          strokeDasharray="5 4"
          strokeWidth="1.5"
        />
        <text
          x={width - padX}
          y={targetY - 6}
          textAnchor="end"
          className="fill-emerald-700 text-[11px] font-medium"
        >
          เป้าหมาย {targetWeightKg} kg
        </text>

        {coords.length > 1 && <path d={areaPath} fill="url(#weightAreaGrad)" />}
        {coords.length > 1 && (
          <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        )}

        {coords.map((c, idx) => (
          <g
            key={`${c.date}-${idx}`}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={hoverIdx === idx ? 6 : 4.5}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth="2.5"
            />
            <text
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[11px]"
            >
              {formatThaiShortDate(c.date)}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && coords[hoverIdx] && (
        <div className="mt-2 flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
          <span className="text-slate-600">
            วันที่ {formatThaiShortDate(coords[hoverIdx].date)}
            {coords[hoverIdx].note ? ` · ${coords[hoverIdx].note}` : ''}
          </span>
          <span className="font-mono tabular-nums font-semibold text-blue-700">
            {coords[hoverIdx].weightKg.toFixed(1)} kg
          </span>
        </div>
      )}
    </div>
  );
}
