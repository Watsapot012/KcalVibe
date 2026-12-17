import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Droplets,
  MessageSquarePlus,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { MealPlan, MealPlanItem, MealType } from '../types/kcalvibe';
import { GOAL_ADJUSTMENTS, MEAL_TYPE_LABELS } from '../utils/nutrition';
import { CalorieBarChart, WeightTrendChart } from './Charts';
import { FoodMenuModal } from './FoodMenuModal';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function TrainerDashboardOverview({
  onSelectClientAndGo,
}: {
  onSelectClientAndGo: (clientId: string, tab: string) => void;
}) {
  const { db, currentUser, addClientByUserId } = useApp();
  const [clientIdCode, setClientIdCode] = useState('');
  const [addFeedback, setAddFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!currentUser) return null;

  const myClients = db.users.filter(
    (u) => u.role === 'user' && u.trainerId === currentUser.id
  );
  const myMealPlans = db.mealPlans.filter(
    (p) => p.trainerId === currentUser.id && p.ownerType === 'trainer'
  );
  const sentNotifications = db.notifications.filter((n) => n.senderId === currentUser.id);
  const today = getLocalDateStr(0);

  const handleAddById = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addClientByUserId(currentUser.id, clientIdCode);
    if (!res.ok) {
      setAddFeedback({ ok: false, msg: res.error ?? 'ไม่พบผู้ใช้งาน' });
    } else {
      setAddFeedback({
        ok: true,
        msg: `เพิ่มลูกเทรน "${res.clientName}" เข้าสู่การดูแลเรียบร้อยแล้ว`,
      });
      setClientIdCode('');
    }
  };

  const handleCopyTrainerId = () => {
    try {
      navigator.clipboard?.writeText(currentUser.publicId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Trainer ID & Subscription Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-emerald-700">
            บัญชีเทรนเนอร์ (Paid Trainer Account ·{' '}
            {currentUser.subscriptionPlan === 'trainer_yearly'
              ? 'แพ็กเกจรายปี'
              : 'แพ็กเกจรายเดือน'}
            )
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            สวัสดีเทรนเนอร์ {currentUser.name}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            แชร์รหัส Trainer ID ของคุณให้ผู้ใช้งานทั่วไป หรือกรอก User ID ของลูกเทรนเพื่อเชื่อมต่อทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyTrainerId}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-xl text-sm font-mono font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
          >
            <span>Trainer ID: {currentUser.publicId}</span>
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>จำนวนลูกเทรนที่เชื่อมต่อ</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {myClients.length}
            <span className="text-sm font-normal text-slate-500 ml-1">คน</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ตารางอาหารที่ส่งให้ลูกเทรน</span>
            <ClipboardList className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {myMealPlans.length}
            <span className="text-sm font-normal text-slate-500 ml-1">แผน</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>การแจ้งเตือนที่ส่งแล้ว</span>
            <Bell className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {sentNotifications.length}
            <span className="text-sm font-normal text-slate-500 ml-1">ครั้ง</span>
          </div>
        </div>
      </div>

      {/* Add Client by User ID */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          เพิ่มลูกเทรนด้วยรหัส User ID (Add General User by ID)
        </h3>
        <form onSubmit={handleAddById} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={clientIdCode}
            onChange={(e) => setClientIdCode(e.target.value)}
            placeholder="กรอกรหัส User ID ของผู้ใช้งานทั่วไป เช่น KV-1234"
            className="flex-1 px-4 py-2.5 text-sm font-mono uppercase border border-slate-200 rounded-lg"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            เพิ่มลูกเทรนจาก ID
          </button>
        </form>
        {addFeedback && (
          <p
            className={`text-xs font-medium ${
              addFeedback.ok ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {addFeedback.msg}
          </p>
        )}
      </div>

      {/* Client Progress Overview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          รายชื่อผู้ใช้งานทั่วไปในการดูแล (Connected Users Today)
        </h3>

        {myClients.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
            ยังไม่มีลูกเทรนเชื่อมต่อในขณะนี้ กรุณาเพิ่มด้วย User ID ด้านบน หรือให้ผู้ใช้งานทั่วไปเชื่อมต่อด้วย Trainer ID ({currentUser.publicId})
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">รหัส ID / ชื่อผู้ใช้งาน</th>
                  <th className="py-2.5 pr-4 font-medium">เป้าหมาย</th>
                  <th className="py-2.5 pr-4 font-medium text-right">แคลอรี่วันนี้</th>
                  <th className="py-2.5 pr-4 font-medium text-right">ดื่มน้ำวันนี้</th>
                  <th className="py-2.5 font-medium text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myClients.map((client) => {
                  const todayKcal = db.foodDiary
                    .filter((e) => e.userId === client.id && e.date === today)
                    .reduce((s, e) => s + e.calories, 0);
                  const todayWater = db.waterLogs
                    .filter((w) => w.userId === client.id && w.date === today)
                    .reduce((s, w) => s + w.amountMl, 0);

                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-slate-900">{client.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {client.publicId} · {client.email}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-700">
                        {GOAL_ADJUSTMENTS[client.goal].labelTh}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-blue-700">
                          {Math.round(todayKcal).toLocaleString()}
                        </span>
                        <span className="text-slate-400">
                          {' '}
                          / {client.dailyCalorieGoal.toLocaleString()} kcal
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-blue-600 whitespace-nowrap">
                        {todayWater.toLocaleString()} ml
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => onSelectClientAndGo(client.id, 'clients')}
                          className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                        >
                          ดูข้อมูลรายวัน
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectClientAndGo(client.id, 'meal-plan')}
                          className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                        >
                          ส่งตารางอาหาร
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function TrainerClientsManager({
  selectedClientId,
  onSelectClientId,
}: {
  selectedClientId: string;
  onSelectClientId: (id: string) => void;
}) {
  const {
    db,
    currentUser,
    addClientByUserId,
    removeClientRelation,
    updateUserProfile,
    updateWaterSettings,
    addTrainerAdvice,
    sendNotification,
  } = useApp();

  const clients = db.users.filter(
    (u) => u.role === 'user' && u.trainerId === currentUser?.id
  );
  const activeClient = clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;

  const [inspectDate, setInspectDate] = useState<string>(getLocalDateStr(0));
  const [newUserIdCode, setNewUserIdCode] = useState('');
  const [goalDraft, setGoalDraft] = useState<number>(activeClient?.dailyCalorieGoal ?? 2000);
  const [proteinDraft, setProteinDraft] = useState<number>(activeClient?.proteinGoalG ?? 130);

  // Client water schedule draft
  const [waterGoalDraft, setWaterGoalDraft] = useState<number>(
    activeClient?.waterSettings?.dailyGoalMl ?? 2000
  );
  const [waterEnabledDraft, setWaterEnabledDraft] = useState<boolean>(
    activeClient?.waterSettings?.enabled ?? true
  );
  const [waterTimesDraft, setWaterTimesDraft] = useState<string[]>(
    activeClient?.waterSettings?.times ?? ['08:30', '11:00', '14:00', '16:30', '19:30']
  );
  const [newWaterTime, setNewWaterTime] = useState<string>('09:30');

  const [adviceTopic, setAdviceTopic] = useState('');
  const [adviceContent, setAdviceContent] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (activeClient) {
      setGoalDraft(activeClient.dailyCalorieGoal);
      setProteinDraft(activeClient.proteinGoalG);
      setWaterGoalDraft(activeClient.waterSettings?.dailyGoalMl ?? 2000);
      setWaterEnabledDraft(activeClient.waterSettings?.enabled ?? true);
      setWaterTimesDraft(
        activeClient.waterSettings?.times ?? ['08:30', '11:00', '14:00', '16:30', '19:30']
      );
    }
  }, [
    activeClient?.id,
    activeClient?.dailyCalorieGoal,
    activeClient?.proteinGoalG,
    activeClient?.waterSettings,
  ]);

  const dailyDiary = useMemo(
    () =>
      activeClient
        ? db.foodDiary.filter(
            (e) => e.userId === activeClient.id && e.date === inspectDate
          )
        : [],
    [db.foodDiary, activeClient, inspectDate]
  );

  const dailyTotals = useMemo(
    () =>
      dailyDiary.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          proteinG: acc.proteinG + e.proteinG,
          carbsG: acc.carbsG + e.carbsG,
          fatG: acc.fatG + e.fatG,
        }),
        { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
      ),
    [dailyDiary]
  );

  const dailyWaterMl = useMemo(
    () =>
      activeClient
        ? db.waterLogs
            .filter((w) => w.userId === activeClient.id && w.date === inspectDate)
            .reduce((s, w) => s + w.amountMl, 0)
        : 0,
    [db.waterLogs, activeClient, inspectDate]
  );

  const clientWeightHistory = useMemo(
    () =>
      activeClient
        ? db.weightHistory.filter((w) => w.userId === activeClient.id)
        : [],
    [db.weightHistory, activeClient]
  );

  const clientWeeklyKcal = useMemo(() => {
    if (!activeClient) return [];
    const arr = [];
    for (let i = -6; i <= 0; i++) {
      const dateStr = getLocalDateStr(i);
      const dayItems = db.foodDiary.filter(
        (e) => e.userId === activeClient.id && e.date === dateStr
      );
      arr.push({
        date: dateStr,
        calories: dayItems.reduce((s, e) => s + e.calories, 0),
        proteinG: dayItems.reduce((s, e) => s + e.proteinG, 0),
        carbsG: dayItems.reduce((s, e) => s + e.carbsG, 0),
        fatG: dayItems.reduce((s, e) => s + e.fatG, 0),
      });
    }
    return arr;
  }, [db.foodDiary, activeClient]);

  if (!currentUser) return null;

  const showToast = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleAddClientById = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addClientByUserId(currentUser.id, newUserIdCode);
    if (!res.ok) {
      showToast(false, res.error ?? 'ไม่พบบัญชีผู้ใช้งาน');
    } else {
      showToast(true, `เพิ่มลูกเทรน "${res.clientName}" เรียบร้อยแล้ว`);
      setNewUserIdCode('');
    }
  };

  const handleUpdateTarget = () => {
    if (!activeClient) return;
    updateUserProfile(activeClient.id, {
      dailyCalorieGoal: Math.max(800, Number(goalDraft) || activeClient.dailyCalorieGoal),
      proteinGoalG: Math.max(10, Number(proteinDraft) || activeClient.proteinGoalG),
    });
    showToast(true, `อัปเดตเป้าหมายแคลอรี่ของ ${activeClient.name} แล้ว`);
  };

  const handleSaveClientWaterSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;
    const safeGoal = Math.max(500, Number(waterGoalDraft) || 2000);
    const sortedTimes = [...new Set(waterTimesDraft)].sort();
    updateWaterSettings(activeClient.id, {
      enabled: waterEnabledDraft,
      dailyGoalMl: safeGoal,
      times: sortedTimes,
    });
    sendNotification({
      recipientId: activeClient.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      title: 'เทรนเนอร์อัปเดตตารางดื่มน้ำให้คุณแล้ว',
      message: `${currentUser.name} ตั้งเป้าหมายดื่มน้ำ ${safeGoal.toLocaleString()} ml/วัน (${sortedTimes.length} ช่วงเวลา: ${sortedTimes.join(', ')})`,
      type: 'water_reminder',
    });
    showToast(true, `บันทึกและส่งตารางดื่มน้ำให้ ${activeClient.name} เรียบร้อยแล้ว`);
  };

  const handleSendAdvice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !adviceTopic.trim() || !adviceContent.trim()) return;
    addTrainerAdvice({
      clientId: activeClient.id,
      trainerId: currentUser.id,
      trainerName: currentUser.name,
      topic: adviceTopic.trim(),
      content: adviceContent.trim(),
    });
    setAdviceTopic('');
    setAdviceContent('');
    showToast(true, 'บันทึกคำแนะนำให้ลูกเทรนเรียบร้อยแล้ว');
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !notifTitle.trim() || !notifMsg.trim()) return;
    sendNotification({
      recipientId: activeClient.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      title: notifTitle.trim(),
      message: notifMsg.trim(),
      type: 'coaching',
    });
    setNotifTitle('');
    setNotifMsg('');
    showToast(true, `ส่งการแจ้งเตือนถึง ${activeClient.name} แล้ว`);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm font-medium ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {feedback.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Roster + Add by ID */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ลูกเทรนในการดูแล ({clients.length})
            </h2>
            <p className="text-xs text-slate-500">เพิ่มผู้ใช้งานทั่วไปด้วย User ID</p>
          </div>

          <form onSubmit={handleAddClientById} className="flex gap-2">
            <input
              type="text"
              required
              value={newUserIdCode}
              onChange={(e) => setNewUserIdCode(e.target.value)}
              placeholder="User ID (KV-...)"
              className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              className="px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              + เพิ่ม
            </button>
          </form>

          {clients.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              ยังไม่มีลูกเทรนในรายการ
            </div>
          ) : (
            <div className="space-y-2">
              {clients.map((c) => {
                const selected = activeClient?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => onSelectClientId(c.id)}
                    className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-50 border-blue-600'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">{c.name}</div>
                        <div className="text-xs text-blue-700 font-mono">{c.publicId}</div>
                        <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                          {c.weightKg} kg · เป้า {c.dailyCalorieGoal} kcal
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeClientRelation(currentUser.id, c.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-white cursor-pointer"
                        title="ยกเลิกการดูแล"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Daily Client Data Inspector */}
        <section className="lg:col-span-8 space-y-6">
          {!activeClient ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              เพิ่มลูกเทรนด้วย User ID ด้านซ้าย เพื่อดูข้อมูลโภชนาการและบันทึกประจำวัน
            </div>
          ) : (
            <>
              {/* Target Editor */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {activeClient.avatarUrl ? (
                      <img
                        src={activeClient.avatarUrl}
                        alt={activeClient.name}
                        className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                        {activeClient.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {activeClient.name} ({activeClient.publicId})
                      </h3>
                      <p className="text-xs text-slate-500">
                        {GOAL_ADJUSTMENTS[activeClient.goal].labelTh} · อายุ {activeClient.age} ปี ·
                        สูง {activeClient.heightCm} ซม. · น้ำหนัก {activeClient.weightKg} กก.
                        {activeClient.phone && (
                          <span className="inline-flex items-center gap-1 ml-2 text-slate-600">
                            <Phone className="w-3 h-3" /> {activeClient.phone}
                          </span>
                        )}
                      </p>
                      {activeClient.bio && (
                        <p className="text-xs text-slate-600 mt-1">
                          บันทึกโปรไฟล์: {activeClient.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span className="text-xs text-slate-600">ดูข้อมูลวันที่:</span>
                    <input
                      type="date"
                      value={inspectDate}
                      onChange={(e) => setInspectDate(e.target.value)}
                      className="text-xs font-mono bg-transparent focus:outline-none text-slate-900"
                    />
                  </div>
                </div>

                {/* Selected Date Nutrition & Water Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">แคลอรี่วันที่เลือก</div>
                    <div className="text-base font-bold font-mono tabular-nums text-blue-700 mt-0.5">
                      {Math.round(dailyTotals.calories)} / {activeClient.dailyCalorieGoal}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">โปรตีน / คาร์บ / ไขมัน</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {dailyTotals.proteinG.toFixed(0)}g · {dailyTotals.carbsG.toFixed(0)}g ·{' '}
                      {dailyTotals.fatG.toFixed(0)}g
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-blue-600" /> ดื่มน้ำวันที่เลือก
                    </div>
                    <div className="text-base font-bold font-mono tabular-nums text-blue-700 mt-0.5">
                      {dailyWaterMl.toLocaleString()} ml
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">น้ำหนักเป้าหมาย</div>
                    <div className="text-base font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                      {activeClient.targetWeightKg} kg
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      กำหนดเป้าแคลอรี่/วัน (kcal)
                    </label>
                    <input
                      type="number"
                      value={goalDraft}
                      onChange={(e) => setGoalDraft(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      กำหนดเป้าโปรตีน/วัน (g)
                    </label>
                    <input
                      type="number"
                      value={proteinDraft}
                      onChange={(e) => setProteinDraft(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdateTarget}
                    className="py-2 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    อัปเดตเป้าหมายลูกเทรน
                  </button>
                </div>
              </div>

              {/* Daily Food Diary Table for Chosen Date */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  รายการอาหารของ {activeClient.name} ประจำวันที่ {inspectDate}
                </h4>
                {dailyDiary.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                    ไม่มีบันทึกอาหารในวันที่ {inspectDate}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3 font-medium">มื้อ</th>
                          <th className="py-2 pr-3 font-medium">เมนูอาหาร</th>
                          <th className="py-2 pr-3 font-medium text-right">ปริมาณ</th>
                          <th className="py-2 pr-3 font-medium text-right">P / C / F</th>
                          <th className="py-2 font-medium text-right">พลังงาน</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dailyDiary.map((d) => (
                          <tr key={d.id}>
                            <td className="py-2.5 pr-3 text-slate-600">
                              {MEAL_TYPE_LABELS[d.mealType].th}
                            </td>
                            <td className="py-2.5 pr-3 font-medium text-slate-900">
                              {d.foodNameTh}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono text-slate-600">
                              {d.servings} {d.servingUnit}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">
                              {d.proteinG} / {d.carbsG} / {d.fatG}g
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-blue-700">
                              {Math.round(d.calories)} kcal
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Client Water Schedule Manager */}
              <form
                onSubmit={handleSaveClientWaterSchedule}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                      <Droplets className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        ตารางดื่มน้ำของลูกเทรน (Client Water Schedule)
                      </h4>
                      <p className="text-xs text-slate-500">
                        ตั้งเป้าหมายปริมาณน้ำและเวลาแจ้งเตือนดื่มน้ำให้ {activeClient.name}
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={waterEnabledDraft}
                      onChange={(e) => setWaterEnabledDraft(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    เปิดแจ้งเตือนดื่มน้ำให้ลูกเทรน
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-5 space-y-2">
                    <label className="block text-xs font-medium text-slate-700">
                      เป้าหมายการดื่มน้ำต่อวัน (ml)
                    </label>
                    <input
                      type="number"
                      min={500}
                      max={6000}
                      step={100}
                      value={waterGoalDraft}
                      onChange={(e) => setWaterGoalDraft(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[1800, 2000, 2500, 3000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setWaterGoalDraft(preset)}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border cursor-pointer transition-colors ${
                            waterGoalDraft === preset
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.toLocaleString()} ml
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-7 space-y-2">
                    <label className="block text-xs font-medium text-slate-700">
                      เพิ่มเวลาดื่มน้ำตามตาราง (HH:MM)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="time"
                        value={newWaterTime}
                        onChange={(e) => setNewWaterTime(e.target.value)}
                        className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newWaterTime || waterTimesDraft.includes(newWaterTime)) return;
                          setWaterTimesDraft((prev) => [...prev, newWaterTime].sort());
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        เพิ่มเวลา
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setWaterTimesDraft([
                            '08:00',
                            '10:00',
                            '12:30',
                            '15:00',
                            '17:30',
                            '20:00',
                          ])
                        }
                        className="px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                      >
                        ใช้ตาราง 6 เวลาแนะนำ
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-600">
                    เวลาดื่มน้ำที่กำหนด ({waterTimesDraft.length} ช่วงเวลา):
                  </div>
                  {waterTimesDraft.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                      ยังไม่ได้เพิ่มเวลาดื่มน้ำ กด "+ เพิ่มเวลา" หรือเลือก "ใช้ตาราง 6 เวลาแนะนำ"
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {waterTimesDraft.map((t) => (
                        <div
                          key={t}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800"
                        >
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          <span>{t} น.</span>
                          <button
                            type="button"
                            onClick={() =>
                              setWaterTimesDraft((prev) => prev.filter((item) => item !== t))
                            }
                            className="ml-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="ลบเวลา"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    เมื่อบันทึก ระบบจะส่งการแจ้งเตือนตารางดื่มน้ำใหม่ไปยังบัญชีของลูกเทรนทันที
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    บันทึกและส่งตารางดื่มน้ำให้ลูกเทรน
                  </button>
                </div>
              </form>

              {/* Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">
                    แคลอรี่ 7 วันล่าสุดของลูกเทรน
                  </h4>
                  <CalorieBarChart
                    data={clientWeeklyKcal}
                    targetCalories={activeClient.dailyCalorieGoal}
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">
                    กราฟน้ำหนักของลูกเทรน
                  </h4>
                  <WeightTrendChart
                    points={clientWeightHistory}
                    targetWeightKg={activeClient.targetWeightKg}
                  />
                </div>
              </div>

              {/* Advice & Notification Forms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <form
                  onSubmit={handleSendAdvice}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <MessageSquarePlus className="w-4 h-4 text-emerald-600" />
                    เพิ่มคำแนะนำให้ลูกเทรน
                  </div>
                  <input
                    type="text"
                    required
                    value={adviceTopic}
                    onChange={(e) => setAdviceTopic(e.target.value)}
                    placeholder="หัวข้อคำแนะนำ"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <textarea
                    required
                    rows={3}
                    value={adviceContent}
                    onChange={(e) => setAdviceContent(e.target.value)}
                    placeholder="รายละเอียดคำแนะนำจากเทรนเนอร์..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                  >
                    บันทึกคำแนะนำ
                  </button>
                </form>

                <form
                  onSubmit={handleSendNotification}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Send className="w-4 h-4 text-blue-600" />
                    ส่งการแจ้งเตือนถึงลูกเทรน
                  </div>
                  <input
                    type="text"
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="หัวข้อการแจ้งเตือน"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <textarea
                    required
                    rows={3}
                    value={notifMsg}
                    onChange={(e) => setNotifMsg(e.target.value)}
                    placeholder="ข้อความแจ้งเตือน..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    ส่งการแจ้งเตือน
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export function TrainerMealPlanBuilder({
  selectedClientId,
  onSelectClientId,
}: {
  selectedClientId: string;
  onSelectClientId: (id: string) => void;
}) {
  const {
    db,
    currentUser,
    upsertMealPlan,
    addMealPlanItem,
    updateMealPlanItem,
    removeMealPlanItem,
    updateMealPlanDetails,
    deleteMealPlan,
    sendNotification,
  } = useApp();
  const clients = db.users.filter(
    (u) => u.role === 'user' && u.trainerId === currentUser?.id
  );
  const activeClient = clients.find((c) => c.id === selectedClientId) ?? clients[0];

  const [title, setTitle] = useState('ตารางอาหารแนะนำจากโค้ช');
  const [dayLabel, setDayLabel] = useState('ทุกวัน');
  const [notes, setNotes] = useState('สามารถกดเปลี่ยนเมนูที่ใกล้เคียงกันได้ตามสะดวก');
  const [items, setItems] = useState<MealPlanItem[]>([]);
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [foodId, setFoodId] = useState<string>(db.foods[0]?.id ?? '');
  const [servings, setServings] = useState<number>(1);
  const [extraNote, setExtraNote] = useState<string>('');
  const [savedMsg, setSavedMsg] = useState(false);
  const [showAddFoodModal, setShowAddFoodModal] = useState(false);

  // Add item to existing plan modal
  const [addItemPlan, setAddItemPlan] = useState<MealPlan | null>(null);
  const [addMealType, setAddMealType] = useState<MealType>('lunch');
  const [addFoodId, setAddFoodId] = useState<string>(db.foods[0]?.id ?? '');
  const [addServings, setAddServings] = useState<number>(1);
  const [addExtraNote, setAddExtraNote] = useState<string>('');

  // Edit single meal item modal
  const [editItemTarget, setEditItemTarget] = useState<{
    planId: string;
    item: MealPlanItem;
  } | null>(null);
  const [editItemMealType, setEditItemMealType] = useState<MealType>('lunch');
  const [editItemFoodId, setEditItemFoodId] = useState<string>('');
  const [editItemServings, setEditItemServings] = useState<number>(1);
  const [editItemExtraNote, setEditItemExtraNote] = useState<string>('');

  // Edit existing plan metadata modal
  const [editPlan, setEditPlan] = useState<MealPlan | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDayLabel, setEditDayLabel] = useState('');
  const [editNotes, setEditNotes] = useState('');

  if (!currentUser) return null;

  if (!activeClient) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
        <p className="text-sm font-bold text-slate-800">ยังไม่มีลูกเทรนที่เชื่อมต่อกับคุณ</p>
        <p className="text-xs text-slate-500">
          กรุณาเพิ่มลูกเทรนด้วย User ID ก่อน จึงจะสามารถส่งตารางอาหารให้ผู้ใช้งานทั่วไปได้
        </p>
      </div>
    );
  }

  const clientPlans = db.mealPlans.filter((p) => p.clientId === activeClient.id);

  const handleAddDraftItem = () => {
    const food = db.foods.find((f) => f.id === foodId) ?? db.foods[0];
    if (!food) return;
    const mult = Math.max(0.25, Number(servings) || 1);
    setItems((prev) => [
      ...prev,
      {
        id: `mpi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        mealType,
        foodId: food.id,
        foodNameTh: food.nameTh,
        servings: mult,
        calories: Math.round(food.nutrition.calories * mult),
        proteinG: Number((food.nutrition.proteinG * mult).toFixed(1)),
        carbsG: Number((food.nutrition.carbsG * mult).toFixed(1)),
        fatG: Number((food.nutrition.fatG * mult).toFixed(1)),
        extraNote: extraNote.trim() || undefined,
      },
    ]);
    setExtraNote('');
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || items.length === 0) return;
    upsertMealPlan({
      clientId: activeClient.id,
      trainerId: currentUser.id,
      ownerType: 'trainer',
      title: title.trim(),
      dayLabel: dayLabel.trim(),
      notes: notes.trim(),
      items,
    });
    sendNotification({
      recipientId: activeClient.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      title: 'เทรนเนอร์ส่งตารางอาหารใหม่ให้คุณแล้ว',
      message: `${currentUser.name} ได้จัดตาราง "${title.trim()}" (${items.reduce((s, i) => s + i.calories, 0)} kcal) ส่งให้คุณเรียบร้อยแล้ว`,
      type: 'plan_update',
    });
    setItems([]);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            จัดตารางอาหารส่งให้ผู้ใช้งานทั่วไป
          </h2>
          <button
            type="button"
            onClick={() => setShowAddFoodModal(true)}
            className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            + บันทึกเมนูอาหารใหม่
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            เลือกผู้รับตารางอาหาร
          </label>
          <select
            value={activeClient.id}
            onChange={(e) => onSelectClientId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.publicId} · เป้า {c.dailyCalorieGoal} kcal)
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSavePlan} className="space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ชื่อตารางอาหาร"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          <input
            type="text"
            value={dayLabel}
            onChange={(e) => setDayLabel(e.target.value)}
            placeholder="ช่วงวันที่ใช้งาน"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ข้อมูลเพิ่มเติม / หมายเหตุจากโค้ช"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />

          {db.foods.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
              <span>ยังไม่มีเมนูอาหารในระบบ กรุณาเพิ่มเมนูอาหารก่อน</span>
              <button
                type="button"
                onClick={() => setShowAddFoodModal(true)}
                className="px-3 py-1.5 font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
              >
                + เพิ่มเมนู
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">เพิ่มเมนูเข้าในตาราง</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {MEAL_TYPE_LABELS[m].th}
                    </option>
                  ))}
                </select>
                <select
                  value={foodId || db.foods[0]?.id || ''}
                  onChange={(e) => setFoodId(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {db.foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nameTh} ({f.nutrition.calories} kcal)
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="ข้อมูลเพิ่มเติมสำหรับมื้อนี้ (เช่น งดหนังไก่, เพิ่มผัก)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0.25}
                  max={5}
                  step={0.25}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-24 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddDraftItem}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  เพิ่มเมนูนี้
                </button>
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
              {items.map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div>
                      <strong className="text-blue-700 mr-1.5">
                        [{MEAL_TYPE_LABELS[item.mealType].th}]
                      </strong>
                      {item.foodNameTh} × {item.servings}
                    </div>
                    {item.extraNote && (
                      <div className="text-[11px] text-slate-500">เพิ่มเติม: {item.extraNote}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    <span>{item.calories} kcal</span>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {savedMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              ส่งตารางอาหารให้ {activeClient.name} เรียบร้อยแล้ว
            </div>
          )}

          <button
            type="submit"
            disabled={items.length === 0}
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg cursor-pointer"
          >
            ส่งตารางอาหารให้ผู้ใช้งาน ({items.reduce((s, i) => s + i.calories, 0)} kcal)
          </button>
        </form>
      </section>

      <section className="lg:col-span-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          ตารางอาหารทั้งหมดของ {activeClient.name} ({clientPlans.length})
        </h3>
        {clientPlans.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            ยังไม่มีตารางอาหารของลูกเทรนคนนี้
          </div>
        ) : (
          clientPlans.map((plan) => (
            <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="min-w-0">
                  <div className="text-xs text-emerald-700 font-medium">
                    {plan.ownerType === 'trainer' ? 'ตารางจากโค้ช' : 'ตารางที่ลูกเทรนจัดเอง'} ·{' '}
                    {plan.dayLabel}
                  </div>
                  <div className="text-base font-bold text-slate-900">{plan.title}</div>
                  {plan.notes && (
                    <div className="text-xs text-slate-600 mt-1">
                      ข้อมูลเพิ่มเติม: {plan.notes}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditPlan(plan);
                      setEditTitle(plan.title);
                      setEditDayLabel(plan.dayLabel);
                      setEditNotes(plan.notes);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    title="แก้ไขหมายเหตุ / รายละเอียด"
                  >
                    <Pencil className="w-3 h-3" />
                    แก้ไขข้อมูล
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddItemPlan(plan);
                      setAddMealType('lunch');
                      setAddFoodId(db.foods[0]?.id ?? '');
                      setAddServings(1);
                      setAddExtraNote('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    เพิ่มเมนู
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMealPlan(plan.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    title="ลบแผน"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {plan.items.map((it) => (
                  <div key={it.id} className="py-2 flex items-start justify-between gap-2">
                    <div>
                      <div>
                        <strong className="text-slate-700">{MEAL_TYPE_LABELS[it.mealType].th}:</strong>{' '}
                        {it.foodNameTh} ({it.servings})
                      </div>
                      {it.extraNote && (
                        <div className="text-[11px] text-blue-700 mt-0.5">
                          เพิ่มเติม: {it.extraNote}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-blue-700 font-semibold mr-1">
                        {it.calories} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditItemTarget({ planId: plan.id, item: it });
                          setEditItemMealType(it.mealType);
                          setEditItemFoodId(it.foodId || db.foods[0]?.id || '');
                          setEditItemServings(it.servings);
                          setEditItemExtraNote(it.extraNote ?? '');
                        }}
                        className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                        title="แก้ไขมื้อ / เปลี่ยนเมนู"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMealPlanItem(plan.id, it.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="ลบเมนูนี้"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Edit Single Meal Plan Item Modal */}
      {editItemTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const chosen = db.foods.find((f) => f.id === editItemFoodId) ?? db.foods[0];
              updateMealPlanItem(editItemTarget.planId, editItemTarget.item.id, {
                mealType: editItemMealType,
                foodId: chosen?.id,
                servings: Math.max(0.25, Number(editItemServings) || 1),
                extraNote: editItemExtraNote,
              });
              setEditItemTarget(null);
            }}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">แก้ไขเมนูในตารางของลูกเทรน</h3>
              <button
                type="button"
                onClick={() => setEditItemTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">มื้ออาหาร</label>
                <select
                  value={editItemMealType}
                  onChange={(e) => setEditItemMealType(e.target.value as MealType)}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">จำนวนหน่วย</label>
                <input
                  type="number"
                  min={0.25}
                  max={10}
                  step={0.25}
                  value={editItemServings}
                  onChange={(e) => setEditItemServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เมนูอาหาร</label>
              <select
                value={editItemFoodId}
                onChange={(e) => setEditItemFoodId(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">ข้อมูลเพิ่มเติม</label>
              <input
                type="text"
                value={editItemExtraNote}
                onChange={(e) => setEditItemExtraNote(e.target.value)}
                placeholder="เช่น เพิ่มโปรตีน, ลดข้าวครึ่งหนึ่ง"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditItemTarget(null)}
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

      {/* Add Item to Sent Plan Modal */}
      {addItemPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const chosen = db.foods.find((f) => f.id === addFoodId) ?? db.foods[0];
              if (!chosen) return;
              addMealPlanItem(
                addItemPlan.id,
                addMealType,
                chosen.id,
                Math.max(0.25, Number(addServings) || 1),
                addExtraNote
              );
              setAddItemPlan(null);
            }}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">เพิ่มเมนูในตารางโค้ช</h3>
              <button
                type="button"
                onClick={() => setAddItemPlan(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">มื้ออาหาร</label>
                <select
                  value={addMealType}
                  onChange={(e) => setAddMealType(e.target.value as MealType)}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">จำนวนหน่วย</label>
                <input
                  type="number"
                  min={0.25}
                  max={10}
                  step={0.25}
                  value={addServings}
                  onChange={(e) => setAddServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เมนูอาหาร</label>
              <select
                value={addFoodId}
                onChange={(e) => setAddFoodId(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">ข้อมูลเพิ่มเติม</label>
              <input
                type="text"
                value={addExtraNote}
                onChange={(e) => setAddExtraNote(e.target.value)}
                placeholder="เช่น เพิ่มโปรตีนหลังซ้อม"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAddItemPlan(null)}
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

      {/* Edit Sent Plan Modal */}
      {editPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMealPlanDetails(editPlan.id, {
                title: editTitle.trim() || editPlan.title,
                dayLabel: editDayLabel.trim() || editPlan.dayLabel,
                notes: editNotes.trim(),
              });
              setEditPlan(null);
            }}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">แก้ไขรายละเอียดตารางอาหาร</h3>
              <button
                type="button"
                onClick={() => setEditPlan(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแผน</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ช่วงวัน</label>
              <input
                type="text"
                value={editDayLabel}
                onChange={(e) => setEditDayLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ข้อมูลเพิ่มเติม / หมายเหตุโค้ช</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditPlan(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                บันทึก
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddFoodModal && (
        <FoodMenuModal
          onClose={() => setShowAddFoodModal(false)}
          onSaved={(food) => {
            setFoodId(food.id);
            setAddFoodId(food.id);
          }}
        />
      )}
    </div>
  );
}
