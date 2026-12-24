import React, { useState } from 'react';
import { Coffee, Salad, Soup, Utensils } from 'lucide-react';
import { FoodItem } from '../types/kcalvibe';
import { resolveAssetUrl } from '../utils/image';

interface FoodVisualProps {
  food: FoodItem;
  className?: string;
}

const ACCENT_BG: Record<FoodItem['plateAccent'], string> = {
  blue: 'from-blue-50 via-sky-50 to-slate-100 text-blue-700',
  green: 'from-emerald-50 via-green-50 to-slate-100 text-emerald-700',
  amber: 'from-amber-50 via-orange-50 to-slate-100 text-amber-700',
  rose: 'from-rose-50 via-pink-50 to-slate-100 text-rose-700',
  slate: 'from-slate-100 via-slate-50 to-blue-50 text-slate-700',
};

function CategoryGlyph({ category }: { category: FoodItem['category'] }) {
  if (category === 'เครื่องดื่ม') return <Coffee className="w-7 h-7" />;
  if (category === 'คลีนและสุขภาพ') return <Salad className="w-7 h-7" />;
  if (category === 'กับข้าวและแกง') return <Soup className="w-7 h-7" />;
  return <Utensils className="w-7 h-7" />;
}

export function FoodVisual({ food, className = 'w-full h-44' }: FoodVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (food.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={resolveAssetUrl(food.imageUrl)}
          alt={food.nameTh}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${ACCENT_BG[food.plateAccent]} flex flex-col items-center justify-center p-4 border-b border-slate-100 ${className}`}
    >
      <div className="w-16 h-16 rounded-full bg-white/90 border border-slate-200/80 shadow-xs flex items-center justify-center mb-2">
        <CategoryGlyph category={food.category} />
      </div>
      <p className="text-xs font-medium text-slate-700 text-center line-clamp-1 max-w-[90%]">
        {food.nameTh}
      </p>
      <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
        {food.nutrition.calories} kcal / {food.servingGrams}g
      </p>
    </div>
  );
}
