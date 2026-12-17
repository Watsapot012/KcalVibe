import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Info, Plus, Search, Trash2, UtensilsCrossed, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { FoodCategory, FoodItem, MealType } from '../types/kcalvibe';
import { MEAL_TYPE_LABELS } from '../utils/nutrition';
import { FoodMenuModal } from './FoodMenuModal';
import { FoodVisual } from './FoodVisual';
import { NutritionDetailsCard } from './NutritionDetailsCard';

const CATEGORIES: ('ทั้งหมด' | FoodCategory)[] = [
  'ทั้งหมด',
  'อาหารจานเดียว',
  'กับข้าวและแกง',
  'คลีนและสุขภาพ',
  'ของว่างและผลไม้',
  'เครื่องดื่ม',
];

export function FoodSearchView() {
  const { db, currentUser, addDiaryEntry, deleteFoodItem } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'ทั้งหมด' | FoodCategory>('ทั้งหมด');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [servings, setServings] = useState<number>(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.foods.filter((food) => {
      const matchesCat = category === 'ทั้งหมด' || food.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        food.nameTh.toLowerCase().includes(q) ||
        food.nameEn.toLowerCase().includes(q) ||
        food.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [db.foods, query, category]);

  const safeServings = Math.max(0.25, Number(servings) || 1);

  const handleAddToDiary = (food: FoodItem) => {
    if (!currentUser) return;
    const mult = safeServings;
    addDiaryEntry({
      userId: currentUser.id,
      date: getLocalDateStr(0),
      mealType,
      foodId: food.id,
      foodNameTh: food.nameTh,
      foodNameEn: food.nameEn,
      servings: mult,
      servingUnit: food.servingUnit,
      calories: Math.round(food.nutrition.calories * mult),
      proteinG: Number((food.nutrition.proteinG * mult).toFixed(1)),
      carbsG: Number((food.nutrition.carbsG * mult).toFixed(1)),
      fatG: Number((food.nutrition.fatG * mult).toFixed(1)),
      fiberG: Number(((food.nutrition.fiberG ?? 0) * mult).toFixed(1)),
      sodiumMg: Math.round((food.nutrition.sodiumMg ?? 0) * mult),
      addedSugarG:
        food.nutrition.addedSugarG !== undefined
          ? Number((food.nutrition.addedSugarG * mult).toFixed(1))
          : undefined,
      sugarAlcoholG:
        food.nutrition.sugarAlcoholG !== undefined
          ? Number((food.nutrition.sugarAlcoholG * mult).toFixed(1))
          : undefined,
      saturatedFatG:
        food.nutrition.saturatedFatG !== undefined
          ? Number((food.nutrition.saturatedFatG * mult).toFixed(1))
          : undefined,
      transFatG:
        food.nutrition.transFatG !== undefined
          ? Number((food.nutrition.transFatG * mult).toFixed(1))
          : undefined,
      polyunsaturatedFatG:
        food.nutrition.polyunsaturatedFatG !== undefined
          ? Number((food.nutrition.polyunsaturatedFatG * mult).toFixed(1))
          : undefined,
      monounsaturatedFatG:
        food.nutrition.monounsaturatedFatG !== undefined
          ? Number((food.nutrition.monounsaturatedFatG * mult).toFixed(1))
          : undefined,
      cholesterolMg:
        food.nutrition.cholesterolMg !== undefined
          ? Math.round(food.nutrition.cholesterolMg * mult)
          : undefined,
      potassiumMg:
        food.nutrition.potassiumMg !== undefined
          ? Math.round(food.nutrition.potassiumMg * mult)
          : undefined,
      photoUrl: food.imageUrl,
      source: 'manual',
    });
    setSelectedFood(null);
    setServings(1);
    setToastMsg(`เพิ่ม "${food.nameTh}" ลง${MEAL_TYPE_LABELS[mealType].th}เรียบร้อยแล้ว`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toastMsg}
        </div>
      )}

      {/* Search & Add New Food Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              เมนูอาหารและค้นหาโภชนาการ (Food Menu Database)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              เมนูอาหารที่บันทึกไว้ในระบบ {db.foods.length} รายการ · คุณสามารถบันทึกเมนูอาหารใหม่ได้เองตลอดเวลา
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อเมนู..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingFood(null);
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              บันทึกเมนูอาหารใหม่
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty or Grid */}
      {db.foods.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <UtensilsCrossed className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">ยังไม่มีเมนูอาหารในระบบ</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            เริ่มต้นบันทึกเมนูอาหารของคุณเองพร้อมค่าแคลอรี่ โปรตีน คาร์บ ไขมัน และรูปภาพ
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingFood(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            บันทึกเมนูอาหารแรกของคุณ
          </button>
        </div>
      ) : filteredFoods.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-700">ไม่พบเมนูอาหารที่ตรงกับคำค้นหา</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('ทั้งหมด');
            }}
            className="mt-3 px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 cursor-pointer"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFoods.map((food) => (
            <article
              key={food.id}
              onClick={() => {
                setSelectedFood(food);
                setServings(1);
              }}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-300 transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div>
                <FoodVisual food={food} className="w-full h-44" />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs text-slate-500 truncate">
                      {food.category} · {food.servingUnit} ({food.servingGrams}g)
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingFood(food);
                          setShowAddModal(true);
                        }}
                        className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
                        title="แก้ไขเมนู"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFoodItem(food.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                        title="ลบเมนู"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                    {food.nameTh}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">{food.nameEn}</p>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
                    <div>
                      <div className="text-[11px] text-slate-500">พลังงาน</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-blue-600">
                        {food.nutrition.calories}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">โปรตีน</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-800">
                        {food.nutrition.proteinG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">คาร์บ</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-800">
                        {food.nutrition.carbsG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">ไขมัน</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-800">
                        {food.nutrition.fatG}g
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>ใยอาหาร {food.nutrition.fiberG}g</span>
                    <span>โซเดียม {food.nutrition.sodiumMg.toLocaleString()}mg</span>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFood(food);
                    setServings(1);
                  }}
                  className="w-full py-2 px-3 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                  ดูรายละเอียดและบันทึก
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedFood && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl max-h-[90vh] flex flex-col">
            <div className="relative">
              <FoodVisual food={selectedFood} className="w-full h-52" />
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div>
                <div className="text-xs text-slate-500">
                  {selectedFood.category} · {selectedFood.servingUnit} ({selectedFood.servingGrams} กรัม)
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedFood.nameTh}</h3>
                <p className="text-sm text-slate-500">{selectedFood.nameEn}</p>
              </div>

              <NutritionDetailsCard
                servingUnit={selectedFood.servingUnit}
                servingGrams={selectedFood.servingGrams}
                servings={safeServings}
                nutrition={selectedFood.nutrition}
                description={selectedFood.description}
              />

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เลือกมื้ออาหาร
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

              <button
                type="button"
                onClick={() => handleAddToDiary(selectedFood)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                เพิ่มลงบันทึกอาหารวันนี้
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <FoodMenuModal
          initialFood={editingFood}
          onClose={() => {
            setShowAddModal(false);
            setEditingFood(null);
          }}
          onSaved={(saved) => {
            setToastMsg(`บันทึกเมนู "${saved.nameTh}" เรียบร้อยแล้ว`);
            setTimeout(() => setToastMsg(null), 3000);
          }}
        />
      )}
    </div>
  );
}
