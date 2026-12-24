import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Camera, Edit3, Info, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { FoodDiaryEntry, MealType } from '../types/kcalvibe';
import { MEAL_TYPE_LABELS } from '../utils/nutrition';
import { resolveAssetUrl } from '../utils/image';
import { FoodMenuModal } from './FoodMenuModal';
import { FoodPhotoScanner } from './FoodPhotoScanner';
import { NutritionDetailsCard } from './NutritionDetailsCard';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function FoodDiaryView() {
  const { db, currentUser, addDiaryEntry, updateDiaryEntry, deleteDiaryEntry } = useApp();
  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateStr(0));
  const [addingMeal, setAddingMeal] = useState<MealType | null>(null);
  const [addMode, setAddMode] = useState<'select' | 'scan'>('select');
  const [selectedFoodId, setSelectedFoodId] = useState<string>(db.foods[0]?.id ?? '');
  const [servings, setServings] = useState<number>(1);
  const [editingEntry, setEditingEntry] = useState<FoodDiaryEntry | null>(null);
  const [editServings, setEditServings] = useState<number>(1);
  const [editMealType, setEditMealType] = useState<MealType>('lunch');
  const [detailEntry, setDetailEntry] = useState<FoodDiaryEntry | null>(null);
  const [showNewFoodModal, setShowNewFoodModal] = useState(false);

  const dayEntries = useMemo(
    () =>
      db.foodDiary.filter(
        (e) => e.userId === currentUser?.id && e.date === selectedDate
      ),
    [db.foodDiary, currentUser?.id, selectedDate]
  );

  const dayTotals = useMemo(
    () =>
      dayEntries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          proteinG: acc.proteinG + e.proteinG,
          carbsG: acc.carbsG + e.carbsG,
          fatG: acc.fatG + e.fatG,
        }),
        { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
      ),
    [dayEntries]
  );

  if (!currentUser) return null;

  const consumedKcal = Math.round(dayTotals.calories);
  const targetKcal = currentUser.dailyCalorieGoal;
  const deficitKcal = targetKcal - consumedKcal;
  const proteinGapG = Math.max(0, Math.round(currentUser.proteinGoalG - dayTotals.proteinG));

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingMeal) return;
    const food = db.foods.find((f) => f.id === selectedFoodId) ?? db.foods[0];
    if (!food) return;

    const mult = Math.max(0.25, Number(servings) || 1);
    addDiaryEntry({
      userId: currentUser.id,
      date: selectedDate,
      mealType: addingMeal,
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
    setAddingMeal(null);
    setServings(1);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    const baseFood = db.foods.find((f) => f.id === editingEntry.foodId);
    const mult = Math.max(0.25, Number(editServings) || 1);
    const ratio = mult / Math.max(0.25, editingEntry.servings);

    updateDiaryEntry(editingEntry.id, {
      mealType: editMealType,
      servings: mult,
      calories: baseFood
        ? Math.round(baseFood.nutrition.calories * mult)
        : Math.round(editingEntry.calories * ratio),
      proteinG: baseFood
        ? Number((baseFood.nutrition.proteinG * mult).toFixed(1))
        : Number((editingEntry.proteinG * ratio).toFixed(1)),
      carbsG: baseFood
        ? Number((baseFood.nutrition.carbsG * mult).toFixed(1))
        : Number((editingEntry.carbsG * ratio).toFixed(1)),
      fatG: baseFood
        ? Number((baseFood.nutrition.fatG * mult).toFixed(1))
        : Number((editingEntry.fatG * ratio).toFixed(1)),
      fiberG: baseFood
        ? Number(((baseFood.nutrition.fiberG ?? 0) * mult).toFixed(1))
        : editingEntry.fiberG !== undefined
          ? Number((editingEntry.fiberG * ratio).toFixed(1))
          : undefined,
      sodiumMg: baseFood
        ? Math.round((baseFood.nutrition.sodiumMg ?? 0) * mult)
        : editingEntry.sodiumMg !== undefined
          ? Math.round(editingEntry.sodiumMg * ratio)
          : undefined,
    });
    setEditingEntry(null);
  };

  const activePreviewFood = db.foods.find((f) => f.id === selectedFoodId) ?? db.foods[0] ?? null;
  const safeAddServings = Math.max(0.25, Number(servings) || 1);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            บันทึกอาหารประจำวัน (Daily Food Diary)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            บันทึกมื้อเช้า กลางวัน เย็น ของว่าง และคำนวณแคลอรี่เทียบกับเป้าหมาย
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-mono bg-transparent focus:outline-none text-slate-800"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setAddMode('scan');
              setAddingMeal('lunch');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            ถ่ายรูป / สแกนอาหาร
          </button>

          <button
            type="button"
            onClick={() => setShowNewFoodModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            บันทึกเมนูอาหารใหม่
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedFoodId(db.foods[0]?.id ?? '');
              setAddMode('select');
              setAddingMeal('lunch');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            เพิ่มรายการอาหาร
          </button>
        </div>
      </div>

      {/* Under-Calorie Alert */}
      {deficitKcal > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 space-y-1">
            <div className="font-bold text-sm">
              แจ้งเตือนจากระบบ: แคลอรี่วันที่ {selectedDate} ยังไม่ถึงเป้าหมายที่ตั้งไว้
            </div>
            <p className="leading-relaxed">
              ขณะนี้ได้รับพลังงาน <strong className="font-mono">{consumedKcal.toLocaleString()} kcal</strong> จากเป้าหมาย{' '}
              <strong className="font-mono">{targetKcal.toLocaleString()} kcal</strong> (ยังขาดอีก{' '}
              <strong className="font-mono">{deficitKcal.toLocaleString()} kcal</strong>){' '}
              {proteinGapG > 0 &&
                `· แนะนำเสริมโปรตีนอีก ${proteinGapG} g เพื่อรักษามวลกล้ามเนื้อและระบบเผาผลาญ`}
            </p>
          </div>
        </div>
      )}

      {/* Daily Totals Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">แคลอรี่รวม</div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-600 mt-1">
            {consumedKcal.toLocaleString()}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {targetKcal.toLocaleString()} kcal
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">โปรตีนรวม</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {dayTotals.proteinG.toFixed(1)}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {currentUser.proteinGoalG} g
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">คาร์โบไฮเดรตรวม</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {dayTotals.carbsG.toFixed(1)}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {currentUser.carbsGoalG} g
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">ไขมันรวม</div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-600 mt-1">
            {dayTotals.fatG.toFixed(1)}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {currentUser.fatGoalG} g
            </span>
          </div>
        </div>
      </div>

      {/* 4 Meal Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {MEAL_ORDER.map((meal) => {
          const items = dayEntries.filter((e) => e.mealType === meal);
          const mealKcal = items.reduce((s, i) => s + i.calories, 0);

          return (
            <section
              key={meal}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {MEAL_TYPE_LABELS[meal].th}
                    </h3>
                    <p className="text-xs text-slate-400">{MEAL_TYPE_LABELS[meal].en}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold font-mono tabular-nums text-blue-700">
                      {Math.round(mealKcal)} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFoodId(db.foods[0]?.id ?? '');
                        setAddMode('select');
                        setAddingMeal(meal);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      เพิ่ม
                    </button>
                  </div>
                </div>

                {items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    ยังไม่มีรายการใน{MEAL_TYPE_LABELS[meal].th}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 mt-1">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.photoUrl && (
                            <img
                              src={item.photoUrl}
                              alt={item.foodNameTh}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {item.foodNameTh}
                            </div>
                            <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                              {item.servings} {item.servingUnit} · P {item.proteinG.toFixed(1)}g · C{' '}
                              {item.carbsG.toFixed(1)}g · F {item.fatG.toFixed(1)}g
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mr-1">
                            {Math.round(item.calories)} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetailEntry(item)}
                            className="p-1.5 text-slate-400 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 cursor-pointer"
                            title="ดูรายละเอียดสารอาหาร"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(item);
                              setEditServings(item.servings);
                              setEditMealType(item.mealType);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 cursor-pointer"
                            title="แก้ไข"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDiaryEntry(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Food Modal (Select Menu OR Live Camera / Photo Scan) */}
      {addingMeal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                บันทึกอาหารใน{MEAL_TYPE_LABELS[addingMeal].th} ({selectedDate})
              </h3>
              <button
                type="button"
                onClick={() => setAddingMeal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setAddMode('select')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  addMode === 'select'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                เลือกจากรายการเมนู
              </button>
              <button
                type="button"
                onClick={() => setAddMode('scan')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  addMode === 'scan'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                ถ่ายรูป / สแกนอาหารเลย
              </button>
            </div>

            {addMode === 'scan' ? (
              <FoodPhotoScanner
                defaultMealType={addingMeal}
                targetDate={selectedDate}
                compactLayout
                onLogged={() => {
                  setTimeout(() => setAddingMeal(null), 650);
                }}
              />
            ) : (
              <form onSubmit={handleAddSubmit} className="space-y-4">
                {db.foods.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
                    <p className="text-xs text-slate-600">
                      ยังไม่มีเมนูอาหารในฐานข้อมูลของคุณ กรุณาสร้างเมนูอาหารใหม่ก่อน
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNewFoodModal(true)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
                    >
                      + บันทึกเมนูอาหารใหม่
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-medium text-slate-700">
                          เลือกเมนูอาหาร
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNewFoodModal(true)}
                          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          + เพิ่มเมนูใหม่
                        </button>
                      </div>
                      <select
                        value={selectedFoodId || db.foods[0]?.id || ''}
                        onChange={(e) => setSelectedFoodId(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                      >
                        {db.foods.map((food) => (
                          <option key={food.id} value={food.id}>
                            {food.nameTh} ({food.nutrition.calories} kcal / {food.servingUnit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        จำนวนหน่วยบริโภค (Servings)
                      </label>
                      <input
                        type="number"
                        min={0.25}
                        max={10}
                        step={0.25}
                        value={servings}
                        onChange={(e) => setServings(Number(e.target.value))}
                        className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                      />
                    </div>

                    {activePreviewFood && (
                      <NutritionDetailsCard
                        nameTh={activePreviewFood.nameTh}
                        nameEn={activePreviewFood.nameEn}
                        category={activePreviewFood.category}
                        servingUnit={activePreviewFood.servingUnit}
                        servingGrams={activePreviewFood.servingGrams}
                        servings={safeAddServings}
                        nutrition={activePreviewFood.nutrition}
                        description={activePreviewFood.description}
                        compact
                      />
                    )}
                  </>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddingMeal(null)}
                    className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={db.foods.length === 0}
                    className="flex-1 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg cursor-pointer"
                  >
                    บันทึกรายการ
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                แก้ไขรายการ: {editingEntry.foodNameTh}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">มื้ออาหาร</label>
              <select
                value={editMealType}
                onChange={(e) => setEditMealType(e.target.value as MealType)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {MEAL_ORDER.map((m) => (
                  <option key={m} value={m}>
                    {MEAL_TYPE_LABELS[m].th}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                จำนวนหน่วยบริโภค ({editingEntry.servingUnit})
              </label>
              <input
                type="number"
                min={0.25}
                max={10}
                step={0.25}
                value={editServings}
                onChange={(e) => setEditServings(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detail Nutrition Modal for Logged Entry */}
      {detailEntry && (() => {
        const refFood = db.foods.find((f) => f.id === detailEntry.foodId);
        const unitCount = Math.max(0.25, detailEntry.servings || 1);
        const perUnitFiber =
          detailEntry.fiberG !== undefined
            ? detailEntry.fiberG / unitCount
            : refFood?.nutrition.fiberG ?? 0;
        const perUnitSodium =
          detailEntry.sodiumMg !== undefined
            ? detailEntry.sodiumMg / unitCount
            : refFood?.nutrition.sodiumMg ?? 0;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  รายละเอียดสารอาหาร ({MEAL_TYPE_LABELS[detailEntry.mealType].th})
                </h3>
                <button
                  type="button"
                  onClick={() => setDetailEntry(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {(detailEntry.photoUrl || refFood?.imageUrl) && (
                <div className="rounded-xl overflow-hidden border border-slate-200 h-44 bg-slate-100">
                  <img
                    src={resolveAssetUrl(detailEntry.photoUrl || refFood?.imageUrl)}
                    alt={detailEntry.foodNameTh}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <NutritionDetailsCard
                nameTh={detailEntry.foodNameTh}
                nameEn={detailEntry.foodNameEn}
                category={refFood?.category ?? 'บันทึกอาหาร'}
                servingUnit={detailEntry.servingUnit}
                servingGrams={refFood?.servingGrams}
                servings={1}
                nutrition={{
                  calories: detailEntry.calories,
                  proteinG: detailEntry.proteinG,
                  carbsG: detailEntry.carbsG,
                  fatG: detailEntry.fatG,
                  fiberG: Number((perUnitFiber * unitCount).toFixed(1)),
                  sodiumMg: Math.round(perUnitSodium * unitCount),
                  addedSugarG:
                    detailEntry.addedSugarG ??
                    (refFood?.nutrition.addedSugarG !== undefined
                      ? Number((refFood.nutrition.addedSugarG * unitCount).toFixed(1))
                      : undefined),
                  sugarAlcoholG:
                    detailEntry.sugarAlcoholG ??
                    (refFood?.nutrition.sugarAlcoholG !== undefined
                      ? Number((refFood.nutrition.sugarAlcoholG * unitCount).toFixed(1))
                      : undefined),
                  saturatedFatG:
                    detailEntry.saturatedFatG ??
                    (refFood?.nutrition.saturatedFatG !== undefined
                      ? Number((refFood.nutrition.saturatedFatG * unitCount).toFixed(1))
                      : undefined),
                  transFatG:
                    detailEntry.transFatG ??
                    (refFood?.nutrition.transFatG !== undefined
                      ? Number((refFood.nutrition.transFatG * unitCount).toFixed(1))
                      : undefined),
                  polyunsaturatedFatG:
                    detailEntry.polyunsaturatedFatG ??
                    (refFood?.nutrition.polyunsaturatedFatG !== undefined
                      ? Number((refFood.nutrition.polyunsaturatedFatG * unitCount).toFixed(1))
                      : undefined),
                  monounsaturatedFatG:
                    detailEntry.monounsaturatedFatG ??
                    (refFood?.nutrition.monounsaturatedFatG !== undefined
                      ? Number((refFood.nutrition.monounsaturatedFatG * unitCount).toFixed(1))
                      : undefined),
                  cholesterolMg:
                    detailEntry.cholesterolMg ??
                    (refFood?.nutrition.cholesterolMg !== undefined
                      ? Math.round(refFood.nutrition.cholesterolMg * unitCount)
                      : undefined),
                  potassiumMg:
                    detailEntry.potassiumMg ??
                    (refFood?.nutrition.potassiumMg !== undefined
                      ? Math.round(refFood.nutrition.potassiumMg * unitCount)
                      : undefined),
                }}
                description={refFood?.description}
              />

              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                className="w-full py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        );
      })()}

      {showNewFoodModal && (
        <FoodMenuModal
          onClose={() => setShowNewFoodModal(false)}
          onSaved={(food) => setSelectedFoodId(food.id)}
        />
      )}
    </div>
  );
}
