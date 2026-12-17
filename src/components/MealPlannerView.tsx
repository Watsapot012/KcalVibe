import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Check,
  CheckCircle2,
  ClipboardList,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Unlink,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { MealPlan, MealPlanItem, MealType } from '../types/kcalvibe';
import { MEAL_TYPE_LABELS } from '../utils/nutrition';
import { FoodMenuModal } from './FoodMenuModal';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function MealPlannerView() {
  const {
    db,
    currentUser,
    connectTrainerById,
    disconnectTrainer,
    upsertMealPlan,
    addMealPlanItem,
    removeMealPlanItem,
    updateMealPlanDetails,
    swapMealPlanItem,
    deleteMealPlan,
    addDiaryEntry,
    updateMealReminders,
    triggerReminderNow,
  } = useApp();

  // Trainer linking
  const [trainerCodeInput, setTrainerCodeInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkSuccess, setLinkSuccess] = useState<string | null>(null);

  // Self meal plan builder
  const [showBuilder, setShowBuilder] = useState(false);
  const [planTitle, setPlanTitle] = useState('ตารางอาหารประจำวันของฉัน');
  const [planDayLabel, setPlanDayLabel] = useState('ทุกวัน');
  const [planNotes, setPlanNotes] = useState('');
  const [draftItems, setDraftItems] = useState<MealPlanItem[]>([]);
  const [draftMealType, setDraftMealType] = useState<MealType>('breakfast');
  const [draftFoodId, setDraftFoodId] = useState<string>(db.foods[0]?.id ?? '');
  const [draftServings, setDraftServings] = useState<number>(1);
  const [draftExtraNote, setDraftExtraNote] = useState<string>('');
  const [showAddFoodModal, setShowAddFoodModal] = useState(false);

  // Swap menu modal
  const [swapTarget, setSwapTarget] = useState<{
    planId: string;
    item: MealPlanItem;
  } | null>(null);
  const [swapFoodId, setSwapFoodId] = useState<string>('');
  const [swapServings, setSwapServings] = useState<number>(1);
  const [swapExtraNote, setSwapExtraNote] = useState<string>('');

  // Add item to existing plan modal (Self & Coach plans)
  const [addItemPlanTarget, setAddItemPlanTarget] = useState<MealPlan | null>(null);
  const [addItemMealType, setAddItemMealType] = useState<MealType>('lunch');
  const [addItemFoodId, setAddItemFoodId] = useState<string>(db.foods[0]?.id ?? '');
  const [addItemServings, setAddItemServings] = useState<number>(1);
  const [addItemExtraNote, setAddItemExtraNote] = useState<string>('');

  // Edit plan details/notes modal (Self & Coach plans)
  const [editPlanTarget, setEditPlanTarget] = useState<MealPlan | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDayLabel, setEditDayLabel] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Meal reminder settings
  const [remEnabled, setRemEnabled] = useState(currentUser?.mealReminders?.enabled ?? true);
  const [remTimes, setRemTimes] = useState(
    currentUser?.mealReminders?.times ?? {
      breakfast: '08:00',
      lunch: '12:00',
      snack: '15:30',
      dinner: '18:30',
    }
  );
  const [remSaved, setRemSaved] = useState(false);
  const [loggedItemId, setLoggedItemId] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser?.mealReminders) return;
    setRemEnabled(currentUser.mealReminders.enabled);
    setRemTimes(currentUser.mealReminders.times);
  }, [currentUser?.id, currentUser?.mealReminders]);

  if (!currentUser) return null;

  const connectedTrainer = db.users.find((u) => u.id === currentUser.trainerId);
  const myPlans = db.mealPlans.filter((p) => p.clientId === currentUser.id);
  const coachPlans = myPlans.filter((p) => p.ownerType === 'trainer');
  const selfPlans = myPlans.filter((p) => p.ownerType === 'self');

  const resolveFood = (id: string) => db.foods.find((f) => f.id === id) ?? db.foods[0];

  const handleConnectTrainer = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    setLinkSuccess(null);
    const res = connectTrainerById(currentUser.id, trainerCodeInput);
    if (!res.ok) {
      setLinkError(res.error ?? 'เชื่อมต่อไม่สำเร็จ');
    } else {
      setLinkSuccess(`เชื่อมต่อกับเทรนเนอร์ "${res.trainerName}" เรียบร้อยแล้ว`);
      setTrainerCodeInput('');
    }
  };

  const handleAddDraftItem = () => {
    const food = resolveFood(draftFoodId);
    if (!food) return;
    const mult = Math.max(0.25, Number(draftServings) || 1);
    setDraftItems((prev) => [
      ...prev,
      {
        id: `mpi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        mealType: draftMealType,
        foodId: food.id,
        foodNameTh: food.nameTh,
        servings: mult,
        calories: Math.round(food.nutrition.calories * mult),
        proteinG: Number((food.nutrition.proteinG * mult).toFixed(1)),
        carbsG: Number((food.nutrition.carbsG * mult).toFixed(1)),
        fatG: Number((food.nutrition.fatG * mult).toFixed(1)),
        extraNote: draftExtraNote.trim() || undefined,
      },
    ]);
    setDraftExtraNote('');
  };

  const handleCreateSelfPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim() || draftItems.length === 0) return;
    upsertMealPlan({
      clientId: currentUser.id,
      ownerType: 'self',
      title: planTitle.trim(),
      dayLabel: planDayLabel.trim() || 'ประจำวัน',
      notes: planNotes.trim(),
      items: draftItems,
    });
    setDraftItems([]);
    setPlanNotes('');
    setShowBuilder(false);
  };

  const handleLogMealItem = (item: MealPlanItem) => {
    const food = db.foods.find((f) => f.id === item.foodId);
    addDiaryEntry({
      userId: currentUser.id,
      date: getLocalDateStr(0),
      mealType: item.mealType,
      foodId: item.foodId,
      foodNameTh: item.foodNameTh,
      foodNameEn: food?.nameEn ?? item.foodNameTh,
      servings: item.servings,
      servingUnit: food?.servingUnit ?? 'หน่วย',
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      source: 'meal_plan',
    });
    setLoggedItemId(item.id);
    setTimeout(() => setLoggedItemId(null), 2000);
  };

  const handleSaveMealReminders = (e: React.FormEvent) => {
    e.preventDefault();
    updateMealReminders(currentUser.id, {
      enabled: remEnabled,
      times: remTimes,
    });
    setRemSaved(true);
    setTimeout(() => setRemSaved(false), 2500);
  };

  const openAddItemModal = (plan: MealPlan) => {
    setAddItemPlanTarget(plan);
    setAddItemMealType('lunch');
    setAddItemFoodId(db.foods[0]?.id ?? '');
    setAddItemServings(1);
    setAddItemExtraNote('');
  };

  const openEditPlanModal = (plan: MealPlan) => {
    setEditPlanTarget(plan);
    setEditTitle(plan.title);
    setEditDayLabel(plan.dayLabel);
    setEditNotes(plan.notes);
  };

  const renderPlanCard = (plan: MealPlan) => {
    const totalKcal = plan.items.reduce((s, i) => s + i.calories, 0);
    const totalP = plan.items.reduce((s, i) => s + i.proteinG, 0);
    const totalC = plan.items.reduce((s, i) => s + i.carbsG, 0);
    const totalF = plan.items.reduce((s, i) => s + i.fatG, 0);
    const coach = plan.trainerId ? db.users.find((u) => u.id === plan.trainerId) : null;

    return (
      <div
        key={plan.id}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-medium text-blue-700">
              {plan.ownerType === 'trainer'
                ? `ตารางอาหารจากโค้ช (${coach?.name ?? 'เทรนเนอร์'})`
                : 'ตารางอาหารที่จัดเอง (My Custom Plan)'}{' '}
              · {plan.dayLabel}
            </div>
            <h3 className="text-lg font-bold text-slate-900">{plan.title}</h3>
            {plan.notes ? (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1.5">
                <span className="font-semibold text-slate-700">ข้อมูลเพิ่มเติม / หมายเหตุ:</span>{' '}
                {plan.notes}
              </p>
            ) : (
              <p className="text-xs text-slate-400">ยังไม่มีข้อมูลเพิ่มเติมในแผนนี้</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="text-left md:text-right font-mono tabular-nums mr-2">
              <div className="text-lg font-bold text-blue-600">
                {Math.round(totalKcal).toLocaleString()} kcal
              </div>
              <div className="text-xs text-slate-500">
                P {totalP.toFixed(0)}g · C {totalC.toFixed(0)}g · F {totalF.toFixed(0)}g
              </div>
            </div>

            <button
              type="button"
              onClick={() => openEditPlanModal(plan)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              แก้ไขข้อมูลเพิ่มเติม
            </button>

            <button
              type="button"
              onClick={() => openAddItemModal(plan)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มเมนูอาหาร
            </button>

            {plan.ownerType === 'self' && (
              <button
                type="button"
                onClick={() => deleteMealPlan(plan.id)}
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                title="ลบตารางอาหาร"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {plan.items.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            ยังไม่มีเมนูในตาราง กดปุ่ม &quot;เพิ่มเมนูอาหาร&quot; ด้านบนเพื่อเพิ่มรายการ
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {plan.items.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-emerald-700">
                    {MEAL_TYPE_LABELS[item.mealType].th} · เวลาแจ้งเตือน{' '}
                    <span className="font-mono">{remTimes[item.mealType]} น.</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    {item.foodNameTh}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {item.servings} หน่วย · {item.calories} kcal · P {item.proteinG}g · C{' '}
                    {item.carbsG}g · F {item.fatG}g
                  </div>
                  {item.extraNote && (
                    <div className="text-xs text-blue-700 bg-blue-50/70 border border-blue-100 rounded-md px-2.5 py-1 mt-1 inline-block">
                      เพิ่มเติม: {item.extraNote}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={db.foods.length === 0}
                    onClick={() => {
                      setSwapTarget({ planId: plan.id, item });
                      setSwapFoodId(item.foodId || db.foods[0]?.id || '');
                      setSwapServings(item.servings);
                      setSwapExtraNote(item.extraNote ?? '');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    เปลี่ยนเมนู / แก้บันทึก
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLogMealItem(item)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      loggedItemId === item.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {loggedItemId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> บันทึกแล้ว
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> บันทึกมื้อนี้
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => removeMealPlanItem(plan.id, item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                    title="ลบรายการนี้ออกจากแผน"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Row: Connect Trainer by ID & Meal Time Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Connect Trainer by ID */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                เชื่อมต่อเทรนเนอร์ด้วยรหัส ID (Connect Trainer by ID)
              </h2>
              <p className="text-xs text-slate-500">
                รหัส ID ของคุณคือ <span className="font-mono font-bold text-blue-700">{currentUser.publicId}</span> (นำไปให้เทรนเนอร์เพิ่มคุณได้เช่นกัน)
              </p>
            </div>
          </div>

          {connectedTrainer ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-xs text-emerald-800">เชื่อมต่อกับเทรนเนอร์อยู่</div>
                  <div className="text-sm font-bold text-slate-900">
                    {connectedTrainer.name} ({connectedTrainer.publicId})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => disconnectTrainer(currentUser.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                ยกเลิกการเชื่อมต่อ
              </button>
            </div>
          ) : (
            <form onSubmit={handleConnectTrainer} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  required
                  value={trainerCodeInput}
                  onChange={(e) => setTrainerCodeInput(e.target.value)}
                  placeholder="กรอก Trainer ID เช่น TR-4821"
                  className="flex-1 px-3.5 py-2 text-sm font-mono uppercase border border-slate-200 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  เพิ่มเทรนเนอร์
                </button>
              </div>
              {linkError && <p className="text-xs text-red-600">{linkError}</p>}
              {linkSuccess && (
                <p className="text-xs text-emerald-700 font-medium">{linkSuccess}</p>
              )}
            </form>
          )}
        </section>

        {/* Meal Time Reminders */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ระบบแจ้งเตือนเวลาอาหาร (Meal Time Reminders)
              </h2>
              <p className="text-xs text-slate-500">
                ตั้งเวลาแจ้งเตือนมื้อเช้า กลางวัน ของว่าง และมื้อเย็น
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={remEnabled}
                onChange={(e) => setRemEnabled(e.target.checked)}
                className="rounded text-blue-600"
              />
              เปิดแจ้งเตือน
            </label>
          </div>

          <form onSubmit={handleSaveMealReminders} className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MEAL_ORDER.map((m) => (
                <div key={m}>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {MEAL_TYPE_LABELS[m].th}
                  </label>
                  <input
                    type="time"
                    value={remTimes[m]}
                    onChange={(e) =>
                      setRemTimes((prev) => ({ ...prev, [m]: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              ))}
            </div>

            {remSaved && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                บันทึกเวลาแจ้งเตือนมื้ออาหารแล้ว
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                บันทึกเวลาแจ้งเตือน
              </button>
              <button
                type="button"
                onClick={() => triggerReminderNow('meal', 'lunch')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                ทดสอบแจ้งเตือนมื้ออาหาร
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Action Bar: Create Own Meal Plan */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            ตารางอาหารประจำวันของฉันและจากโค้ช (Self & Coach Meal Plans)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            จัดตารางอาหารด้วยตัวเอง เพิ่มเมนูและข้อมูลเพิ่มเติม หรือปรับแก้ตารางอาหารจากโค้ชได้ตลอดเวลา
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddFoodModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            บันทึกเมนูอาหารใหม่
          </button>
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <ClipboardList className="w-4 h-4" />
            {showBuilder ? 'ปิดฟอร์มจัดตารางอาหาร' : 'จัดตารางอาหารเอง'}
          </button>
        </div>
      </div>

      {/* Self Meal Plan Builder */}
      {showBuilder && (
        <form
          onSubmit={handleCreateSelfPlan}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            จัดตารางอาหารด้วยตนเอง (Create Self Meal Plan)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder="ชื่อแผนอาหาร"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={planDayLabel}
              onChange={(e) => setPlanDayLabel(e.target.value)}
              placeholder="วันใช้งาน เช่น จันทร์ - ศุกร์"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={planNotes}
              onChange={(e) => setPlanNotes(e.target.value)}
              placeholder="ข้อมูลเพิ่มเติม / หมายเหตุของแผน"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          {db.foods.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
              <span>ยังไม่มีเมนูอาหารในฐานข้อมูล กรุณาบันทึกเมนูอาหารใหม่ก่อนจัดตาราง</span>
              <button
                type="button"
                onClick={() => setShowAddFoodModal(true)}
                className="px-3 py-1.5 font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
              >
                + บันทึกเมนูอาหารใหม่
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <select
                  value={draftMealType}
                  onChange={(e) => setDraftMealType(e.target.value as MealType)}
                  className="sm:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {MEAL_TYPE_LABELS[m].th}
                    </option>
                  ))}
                </select>
                <select
                  value={draftFoodId || db.foods[0]?.id || ''}
                  onChange={(e) => setDraftFoodId(e.target.value)}
                  className="sm:col-span-5 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {db.foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nameTh} ({f.nutrition.calories} kcal)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.25}
                  max={10}
                  step={0.25}
                  value={draftServings}
                  onChange={(e) => setDraftServings(Number(e.target.value))}
                  className="sm:col-span-2 px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddDraftItem}
                  className="sm:col-span-2 py-2 px-3 text-xs font-semibold text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg cursor-pointer"
                >
                  + เพิ่มมื้อ
                </button>
              </div>
              <input
                type="text"
                value={draftExtraNote}
                onChange={(e) => setDraftExtraNote(e.target.value)}
                placeholder="ข้อมูลเพิ่มเติมสำหรับมื้อนี้ (ไม่บังคับ เช่น งดน้ำตาล, เพิ่มผักสลัด, ดื่มน้ำตาม 1 แก้ว)"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>
          )}

          {draftItems.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
              {draftItems.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div>
                      <strong className="text-blue-700 mr-1.5">
                        [{MEAL_TYPE_LABELS[it.mealType].th}]
                      </strong>
                      {it.foodNameTh} × {it.servings}
                    </div>
                    {it.extraNote && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        เพิ่มเติม: {it.extraNote}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono shrink-0">
                    <span>{it.calories} kcal</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((p) => p.filter((x) => x.id !== it.id))
                      }
                      className="text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={draftItems.length === 0}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg cursor-pointer"
          >
            บันทึกตารางอาหารของฉัน ({draftItems.reduce((s, i) => s + i.calories, 0)} kcal)
          </button>
        </form>
      )}

      {/* Coach Meal Plans */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          ตารางอาหารจากโค้ช ({coachPlans.length})
        </h3>
        {coachPlans.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            ยังไม่มีตารางอาหารจากเทรนเนอร์ (เชื่อมต่อเทรนเนอร์ด้วย ID ด้านบนเพื่อให้โค้ชส่งตารางอาหารให้คุณ)
          </div>
        ) : (
          coachPlans.map(renderPlanCard)
        )}
      </div>

      {/* Self Meal Plans */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          ตารางอาหารประจำวันของฉัน ({selfPlans.length})
        </h3>
        {selfPlans.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            ยังไม่มีตารางอาหารที่จัดเอง กดปุ่ม &quot;จัดตารางอาหารเอง&quot; ด้านบนเพื่อสร้างแผนแรกของคุณ
          </div>
        ) : (
          selfPlans.map(renderPlanCard)
        )}
      </div>

      {/* Swap Menu & Extra Note Modal */}
      {swapTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                เปลี่ยนเมนู / แก้ข้อมูลเพิ่มเติม ({MEAL_TYPE_LABELS[swapTarget.item.mealType].th})
              </h3>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-500">
              เมนูเดิม: <strong className="text-slate-800">{swapTarget.item.foodNameTh}</strong>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เลือกเมนูที่ต้องการ
              </label>
              <select
                value={swapFoodId}
                onChange={(e) => setSwapFoodId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameTh} ({f.nutrition.calories} kcal)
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
                value={swapServings}
                onChange={(e) => setSwapServings(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ข้อมูลเพิ่มเติมสำหรับมื้อนี้ (Extra Note)
              </label>
              <input
                type="text"
                value={swapExtraNote}
                onChange={(e) => setSwapExtraNote(e.target.value)}
                placeholder="เช่น เพิ่มโปรตีน, ลดข้าวครึ่งหนึ่ง, ไม่ใส่น้ำตาล"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = resolveFood(swapFoodId);
                  if (!chosen) return;
                  swapMealPlanItem(
                    swapTarget.planId,
                    swapTarget.item.id,
                    chosen.id,
                    Math.max(0.25, Number(swapServings) || 1),
                    swapExtraNote
                  );
                  setSwapTarget(null);
                }}
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                บันทึกการเปลี่ยนแปลง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Item to Existing Plan Modal */}
      {addItemPlanTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const chosen = resolveFood(addItemFoodId);
              if (!chosen) return;
              addMealPlanItem(
                addItemPlanTarget.id,
                addItemMealType,
                chosen.id,
                Math.max(0.25, Number(addItemServings) || 1),
                addItemExtraNote
              );
              setAddItemPlanTarget(null);
            }}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                เพิ่มเมนูอาหารในตาราง
              </h3>
              <button
                type="button"
                onClick={() => setAddItemPlanTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-500">
              แผน: <strong className="text-slate-800">{addItemPlanTarget.title}</strong>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  มื้ออาหาร
                </label>
                <select
                  value={addItemMealType}
                  onChange={(e) => setAddItemMealType(e.target.value as MealType)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {MEAL_TYPE_LABELS[m].th}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  จำนวนหน่วย
                </label>
                <input
                  type="number"
                  min={0.25}
                  max={10}
                  step={0.25}
                  value={addItemServings}
                  onChange={(e) => setAddItemServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">เลือกเมนูอาหาร</label>
                <button
                  type="button"
                  onClick={() => setShowAddFoodModal(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  + สร้างเมนูใหม่
                </button>
              </div>
              <select
                value={addItemFoodId}
                onChange={(e) => setAddItemFoodId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameTh} ({f.nutrition.calories} kcal)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ข้อมูลเพิ่มเติม (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={addItemExtraNote}
                onChange={(e) => setAddItemExtraNote(e.target.value)}
                placeholder="เช่น ทานหลังออกกำลังกาย, ลดเค็ม"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAddItemPlanTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                เพิ่มเข้าตาราง
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Plan Details / Notes Modal */}
      {editPlanTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMealPlanDetails(editPlanTarget.id, {
                title: editTitle.trim() || editPlanTarget.title,
                dayLabel: editDayLabel.trim() || editPlanTarget.dayLabel,
                notes: editNotes.trim(),
              });
              setEditPlanTarget(null);
            }}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                แก้ไขรายละเอียดและข้อมูลเพิ่มเติมของแผน
              </h3>
              <button
                type="button"
                onClick={() => setEditPlanTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อตารางอาหาร
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ช่วงวัน / ป้ายกำกับ
              </label>
              <input
                type="text"
                value={editDayLabel}
                onChange={(e) => setEditDayLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ข้อมูลเพิ่มเติม / หมายเหตุแผนอาหาร (Additional Notes)
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="ใส่ข้อมูลเพิ่มเติม เช่น ดื่มน้ำก่อนมื้ออาหาร, อาการแพ้อาหาร, คำแนะนำพิเศษ"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditPlanTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                บันทึกข้อมูลเพิ่มเติม
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddFoodModal && (
        <FoodMenuModal
          onClose={() => setShowAddFoodModal(false)}
          onSaved={(food) => {
            setDraftFoodId(food.id);
            setAddItemFoodId(food.id);
            setSwapFoodId(food.id);
          }}
        />
      )}
    </div>
  );
}
