import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  Edit3,
  Info,
  Plus,
  RefreshCw,
  ScanSearch,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';
import { FoodCategory, FoodItem, UserRole } from '../types/kcalvibe';
import { ROLE_LABELS, formatThaiShortDate } from '../utils/nutrition';
import { FoodMenuModal } from './FoodMenuModal';
import { NutritionDetailsCard } from './NutritionDetailsCard';

export function AdminDashboardOverview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { db } = useApp();
  const today = getLocalDateStr(0);

  const generalUsers = db.users.filter((u) => u.role === 'user');
  const trainers = db.users.filter((u) => u.role === 'trainer');
  const admins = db.users.filter((u) => u.role === 'admin');
  const activeCount = db.users.filter((u) => u.status === 'active').length;

  const todayLogsCount =
    db.foodDiary.filter((d) => d.date === today).length +
    db.waterLogs.filter((w) => w.date === today).length;

  const monthlyTrainers = trainers.filter((t) => t.subscriptionPlan === 'trainer_monthly').length;
  const yearlyTrainers = trainers.filter((t) => t.subscriptionPlan === 'trainer_yearly').length;

  // Real 7-day usage metrics (Food + Water + Scan)
  const weeklyActivity = useMemo(() => {
    const arr: { date: string; count: number; foodCount: number; waterCount: number }[] = [];
    for (let i = -6; i <= 0; i++) {
      const dateStr = getLocalDateStr(i);
      const foodCount = db.foodDiary.filter((f) => f.date === dateStr).length;
      const waterCount = db.waterLogs.filter((w) => w.date === dateStr).length;
      const scanCount = db.aiScanLogs.filter((s) => s.createdAt.slice(0, 10) === dateStr).length;
      arr.push({
        date: dateStr,
        count: foodCount + waterCount + scanCount,
        foodCount,
        waterCount,
      });
    }
    return arr;
  }, [db.foodDiary, db.waterLogs, db.aiScanLogs]);

  const maxWeekly = Math.max(4, ...weeklyActivity.map((d) => d.count));

  // Role distribution donut calculations
  const totalAccounts = Math.max(1, db.users.length);
  const uPct = Math.round((generalUsers.length / totalAccounts) * 100);
  const tPct = Math.round((trainers.length / totalAccounts) * 100);
  const aPct = Math.max(0, 100 - uPct - tPct);

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const uLen = (generalUsers.length / totalAccounts) * circumference;
  const tLen = (trainers.length / totalAccounts) * circumference;
  const aLen = (admins.length / totalAccounts) * circumference;

  const recentEvents = useMemo(() => {
    const events: { id: string; title: string; detail: string; time: string }[] = [];
    db.users.slice(0, 4).forEach((u) => {
      events.push({
        id: `u-${u.id}`,
        title: `บัญชี ${ROLE_LABELS[u.role].th}: ${u.name}`,
        detail: `${u.publicId} · ${u.email}`,
        time: u.joinedAt,
      });
    });
    db.aiScanLogs.slice(0, 3).forEach((s) => {
      events.push({
        id: s.id,
        title: `AI Scan: ${s.matchedFoodNameTh}`,
        detail: `โดย ${s.userName} (${s.method === 'camera' ? 'กล้องสด' : 'อัปโหลด'})`,
        time: s.createdAt.slice(0, 10),
      });
    });
    return events.slice(0, 6);
  }, [db.users, db.aiScanLogs]);

  return (
    <div className="space-y-6">
      {/* KPI Row matching Slide 9 Admin Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">สมาชิกทั้งหมด</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {db.users.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ผู้ใช้งานทั่วไป {generalUsers.length} · ใช้งานอยู่ {activeCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">เทรนเนอร์ในระบบ</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {trainers.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            รายเดือน {monthlyTrainers} · รายปี {yearlyTrainers}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">ฐานข้อมูลเมนูอาหาร</span>
            <UtensilsCrossed className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {db.foods.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            พร้อมข้อมูลโภชนาการ FoodData Central
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">การใช้งานวันนี้ / AI Scan</span>
            <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-2">
            {todayLogsCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            AI Scan สะสม {db.aiScanLogs.length} ครั้ง · {db.aiScanConfig.enabled ? 'เปิดอยู่' : 'ปิดอยู่'}
          </div>
        </div>
      </div>

      {/* Charts Row matching Slide 9 Admin Screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                สถิติการใช้งานระบบ 7 วันล่าสุด (7-Day Activity Overview)
              </h2>
              <p className="text-xs text-slate-500">
                จำนวนการบันทึกอาหาร น้ำดื่ม และ AI Scan ในระบบรายวัน
              </p>
            </div>
          </div>

          <div className="h-48 flex items-end gap-3 pt-4 pb-2 border-b border-slate-200">
            {weeklyActivity.map((day) => {
              const hPct = Math.max(4, Math.round((day.count / maxWeekly) * 100));
              return (
                <div key={day.date} className="flex-1 h-full flex flex-col items-center justify-end gap-1">
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 font-semibold">
                    {day.count}
                  </span>
                  <div
                    className={`w-full max-w-[40px] rounded-t-md transition-all ${
                      day.count > 0 ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                    style={{ height: `${day.count > 0 ? hPct : 4}%` }}
                    title={`อาหาร ${day.foodCount} · น้ำ ${day.waterCount}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            {weeklyActivity.map((day) => (
              <div key={day.date} className="flex-1 text-center text-[11px] text-slate-500">
                {formatThaiShortDate(day.date)}
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              สัดส่วนประเภทผู้ใช้งาน (User Distribution)
            </h2>
            <p className="text-xs text-slate-500">
              แบ่งตามบทบาทในระบบ KcalVibe ({db.users.length} บัญชี)
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            <div className="relative w-32 h-32 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="14" />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="14"
                  strokeDasharray={`${uLen} ${circumference}`}
                  strokeDashoffset={0}
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="14"
                  strokeDasharray={`${tLen} ${circumference}`}
                  strokeDashoffset={-uLen}
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="14"
                  strokeDasharray={`${aLen} ${circumference}`}
                  strokeDashoffset={-(uLen + tLen)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {db.users.length}
                </span>
                <span className="text-[11px] text-slate-500">บัญชี</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                  ผู้ใช้งานทั่วไป
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {generalUsers.length} ({uPct}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                  เทรนเนอร์
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {trainers.length} ({tPct}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-900" />
                  ผู้ดูแลระบบ
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {admins.length} ({aPct}%)
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom 2-column panels: Recent Activities & Admin Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">กิจกรรมล่าสุดในระบบ (Recent Activity)</h3>
          {recentEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              ยังไม่มีกิจกรรมในระบบ
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentEvents.map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{ev.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{ev.detail}</div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {ev.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            เมนูลัดตรวจสอบและจัดการระบบ (Admin Shortcuts)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left cursor-pointer transition-colors"
            >
              <div className="text-xs font-bold text-slate-900">จัดการสมาชิกและเทรนเนอร์</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                ตรวจสอบบัญชี แพ็กเกจ และระงับ/เปิดสิทธิ์
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('foods-db')}
              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left cursor-pointer transition-colors"
            >
              <div className="text-xs font-bold text-slate-900">จัดการฐานข้อมูลอาหาร</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                เพิ่ม แก้ไข และตรวจสอบสารอาหาร FoodData Central
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-scan-admin')}
              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left cursor-pointer transition-colors"
            >
              <div className="text-xs font-bold text-slate-900">จัดการระบบ AI Scan</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                กฎจับคู่คำค้นกับเมนู ({db.aiScanConfig.rules.length} กฎ) &amp; ประวัติสแกน
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('system-audit')}
              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left cursor-pointer transition-colors"
            >
              <div className="text-xs font-bold text-slate-900">ตรวจสอบและสำรองข้อมูล</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                ส่งออก/นำเข้า JSON และส่งประกาศถึงสมาชิก
              </div>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export function AdminUsersManager() {
  const {
    db,
    currentUser,
    adminCreateUser,
    updateUserProfile,
    toggleUserStatus,
    deleteUserAccount,
  } = useApp();

  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Create user modal states
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('123456');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [newPlan, setNewPlan] = useState<'free' | 'trainer_monthly' | 'trainer_yearly'>('free');

  const notifyToast = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 3500);
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.publicId.toLowerCase().includes(q)
      );
    });
  }, [db.users, roleFilter, search]);

  const trainers = db.users.filter((u) => u.role === 'trainer');
  const monthlyCount = trainers.filter((t) => t.subscriptionPlan === 'trainer_monthly').length;
  const yearlyCount = trainers.filter((t) => t.subscriptionPlan === 'trainer_yearly').length;
  const totalSimRevenue = trainers.reduce((sum, t) => sum + (t.subscriptionPriceThb ?? 0), 0);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminCreateUser({
      name: newName,
      email: newEmail,
      password: newPassword,
      role: newRole,
      subscriptionPlan:
        newRole === 'trainer'
          ? newPlan === 'free'
            ? 'trainer_monthly'
            : newPlan
          : 'free',
      gender: 'male',
      age: 26,
      weightKg: 68,
      heightCm: 172,
      targetWeightKg: 65,
      activityLevel: 'moderate',
      goal: 'maintain',
    });
    if (!res.ok) {
      notifyToast(false, res.error ?? 'ไม่สามารถสร้างบัญชีได้');
      return;
    }
    setShowCreateModal(false);
    setNewName('');
    setNewEmail('');
    setNewPassword('123456');
    notifyToast(true, `สร้างบัญชี "${res.user?.name}" (${res.user?.publicId}) เรียบร้อยแล้ว`);
  };

  const handlePlanChange = (userId: string, plan: 'free' | 'trainer_monthly' | 'trainer_yearly') => {
    const price = plan === 'trainer_monthly' ? 299 : plan === 'trainer_yearly' ? 2990 : 0;
    updateUserProfile(userId, { subscriptionPlan: plan, subscriptionPriceThb: price });
    notifyToast(true, 'อัปเดตแพ็กเกจสมาชิกและบริการเรียบร้อยแล้ว');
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

      {/* Membership & Paid Trainer Service Summary (Slide 9) */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">ผู้ใช้งานทั่วไป (Free)</div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {db.users.filter((u) => u.role === 'user').length} บัญชี
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">เทรนเนอร์ (Paid Plans)</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {trainers.length} บัญชี
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">แพ็กเกจรายเดือน / รายปี</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {monthlyCount} / {yearlyCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            ยอดค่าบริการจำลอง
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            ฿{totalSimRevenue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filter & Actions Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              จัดการข้อมูลสมาชิก เทรนเนอร์ และแพ็กเกจบริการ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ตรวจสอบสถานะบัญชี จัดการสิทธิ์การใช้งาน แพ็กเกจเทรนเนอร์ และการจับคู่ลูกเทรน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, อีเมล, ID..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              เพิ่มสมาชิก / เทรนเนอร์
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${db.users.length})` },
              { id: 'user', label: `ผู้ใช้งานทั่วไป (${db.users.filter((u) => u.role === 'user').length})` },
              { id: 'trainer', label: `เทรนเนอร์ (${trainers.length})` },
              { id: 'admin', label: `Admin (${db.users.filter((u) => u.role === 'admin').length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                roleFilter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredUsers.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            ไม่พบบัญชีสมาชิกที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">ID</th>
                  <th className="py-2.5 pr-3 font-medium">ชื่อ / อีเมล</th>
                  <th className="py-2.5 pr-3 font-medium">บทบาท</th>
                  <th className="py-2.5 pr-3 font-medium">แพ็กเกจบริการ</th>
                  <th className="py-2.5 pr-3 font-medium">ความเชื่อมโยง</th>
                  <th className="py-2.5 pr-3 font-medium">สถานะ</th>
                  <th className="py-2.5 text-right font-medium">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const clientCount = db.users.filter((c) => c.trainerId === u.id).length;
                  const linkedTrainer = u.trainerId
                    ? db.users.find((t) => t.id === u.trainerId)
                    : null;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-mono font-semibold text-blue-700 whitespace-nowrap">
                        {u.publicId}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{u.name}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-slate-700">
                        {ROLE_LABELS[u.role].th}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        {u.role === 'trainer' ? (
                          <select
                            value={u.subscriptionPlan ?? 'trainer_monthly'}
                            onChange={(e) =>
                              handlePlanChange(
                                u.id,
                                e.target.value as 'free' | 'trainer_monthly' | 'trainer_yearly'
                              )
                            }
                            className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white"
                          >
                            <option value="trainer_monthly">รายเดือน (฿299)</option>
                            <option value="trainer_yearly">รายปี (฿2,990)</option>
                            <option value="free">ทดลองใช้ (ฟรี)</option>
                          </select>
                        ) : (
                          <span className="text-slate-500">ฟรี (Free)</span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">
                        {u.role === 'trainer'
                          ? `ดูแล ${clientCount} คน`
                          : u.role === 'user'
                            ? linkedTrainer
                              ? `โค้ช: ${linkedTrainer.name}`
                              : 'ยังไม่เชื่อมโค้ช'
                            : 'ผู้ดูแลระบบ'}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            u.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {u.status === 'active' ? 'ใช้งานอยู่' : 'ถูกระงับ'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(u.id)}
                              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                                u.status === 'active'
                                  ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              {u.status === 'active' ? 'ระงับสิทธิ์' : 'เปิดใช้งาน'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = deleteUserAccount(u.id);
                                if (!res.ok) notifyToast(false, res.error ?? 'ลบไม่ได้');
                                else notifyToast(true, `ลบบัญชี ${u.name} แล้ว`);
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer align-middle"
                              title="ลบบัญชี"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">สร้างบัญชีผู้ใช้ใหม่ (โดย Admin)</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ประเภทบัญชี</label>
                <select
                  value={newRole}
                  onChange={(e) => {
                    const r = e.target.value as UserRole;
                    setNewRole(r);
                    setNewPlan(r === 'trainer' ? 'trainer_monthly' : 'free');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="user">ผู้ใช้งานทั่วไป (General User)</option>
                  <option value="trainer">เทรนเนอร์ (Paid Trainer)</option>
                  <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                </select>
              </div>

              {newRole === 'trainer' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    แพ็กเกจเทรนเนอร์
                  </label>
                  <select
                    value={newPlan}
                    onChange={(e) =>
                      setNewPlan(
                        e.target.value as 'free' | 'trainer_monthly' | 'trainer_yearly'
                      )
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="trainer_monthly">รายเดือน (฿299/เดือน)</option>
                    <option value="trainer_yearly">รายปี (฿2,990/ปี)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อ-นามสกุล *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">อีเมล *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">รหัสผ่าน *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="flex-1 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                สร้างบัญชี
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const FOOD_CATEGORIES: ('ทั้งหมด' | FoodCategory)[] = [
  'ทั้งหมด',
  'อาหารจานเดียว',
  'กับข้าวและแกง',
  'คลีนและสุขภาพ',
  'ของว่างและผลไม้',
  'เครื่องดื่ม',
];

export function AdminFoodDatabaseManager() {
  const { db, deleteFoodItem, resetFoodDatabaseToDefault } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'ทั้งหมด' | FoodCategory>('ทั้งหมด');
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [inspectFood, setInspectFood] = useState<FoodItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.foods.filter((f) => {
      if (category !== 'ทั้งหมด' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.nameTh.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [db.foods, query, category]);

  return (
    <div className="space-y-6">
      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              จัดการฐานข้อมูลอาหารและโภชนาการ (Food &amp; Nutrition Database)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ดูแลรายการอาหารทั้งหมด {db.foods.length} เมนู พร้อมข้อมูลสารอาหารเชิงลึก (FoodData Central)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาเมนูอาหาร..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                resetFoodDatabaseToDefault();
                setToast('รีเซ็ตฐานข้อมูลอาหารมาตรฐาน 14 เมนูเรียบร้อยแล้ว');
                setTimeout(() => setToast(null), 3000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              รีเซ็ตเมนูมาตรฐาน
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingFood(null);
                setShowModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่มเมนูอาหารใหม่
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                category === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-medium">เมนูอาหาร</th>
                <th className="py-2.5 pr-3 font-medium">หมวดหมู่</th>
                <th className="py-2.5 pr-3 font-medium text-right">แคลอรี่</th>
                <th className="py-2.5 pr-3 font-medium text-right">P / C / F (g)</th>
                <th className="py-2.5 pr-3 font-medium text-right">โซเดียม / โพแทสเซียม</th>
                <th className="py-2.5 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((food) => (
                <tr key={food.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900">{food.nameTh}</div>
                    <div className="text-slate-500">{food.servingUnit} ({food.servingGrams}g)</div>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{food.category}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-bold text-blue-700">
                    {food.nutrition.calories} kcal
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-700">
                    {food.nutrition.proteinG} / {food.nutrition.carbsG} / {food.nutrition.fatG}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">
                    {food.nutrition.sodiumMg}mg / {food.nutrition.potassiumMg ?? '-'}mg
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => setInspectFood(food)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded cursor-pointer"
                      title="ดูตารางโภชนาการเชิงลึก"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFood(food);
                        setShowModal(true);
                      }}
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded cursor-pointer"
                      title="แก้ไข"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteFoodItem(food.id);
                        setToast(`ลบเมนู "${food.nameTh}" แล้ว`);
                        setTimeout(() => setToast(null), 2500);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      title="ลบ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <FoodMenuModal
          initialFood={editingFood}
          onClose={() => {
            setShowModal(false);
            setEditingFood(null);
          }}
          onSaved={(saved) => {
            setToast(`บันทึกเมนู "${saved.nameTh}" เรียบร้อยแล้ว`);
            setTimeout(() => setToast(null), 3000);
          }}
        />
      )}

      {inspectFood && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">ตรวจสอบโภชนาการเชิงลึก</h3>
              <button
                type="button"
                onClick={() => setInspectFood(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <NutritionDetailsCard
              nameTh={inspectFood.nameTh}
              nameEn={inspectFood.nameEn}
              category={inspectFood.category}
              servingUnit={inspectFood.servingUnit}
              servingGrams={inspectFood.servingGrams}
              nutrition={inspectFood.nutrition}
              description={inspectFood.description}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAiScanManager() {
  const { db, updateAiScanConfig, upsertAiScanRule, deleteAiScanRule } = useApp();
  const [keyword, setKeyword] = useState('');
  const [foodId, setFoodId] = useState(db.foods[0]?.id ?? '');
  const [toast, setToast] = useState<string | null>(null);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim() || !foodId) return;
    upsertAiScanRule({ keyword: keyword.trim(), foodId, enabled: true });
    setKeyword('');
    setToast('เพิ่มกฎจับคู่คำค้น AI Scan เรียบร้อยแล้ว');
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* AI Scan System Switch & Confidence Config */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                จัดการระบบ AI Scan (AI Food Recognition Control)
              </h2>
              <p className="text-xs text-slate-500">
                ควบคุมการเปิด-ปิดฟีเจอร์สแกนภาพอาหาร และกำหนดกฎจับคู่คำค้นกับฐานข้อมูลเมนู
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={db.aiScanConfig.enabled}
              onChange={(e) => updateAiScanConfig({ enabled: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600"
            />
            {db.aiScanConfig.enabled ? 'เปิดให้บริการ AI Scan' : 'ปิดระบบ AI Scan ชั่วคราว'}
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              เกณฑ์ความมั่นใจขั้นต่ำในการจับคู่อาหาร: {db.aiScanConfig.confidenceThresholdPct}%
            </label>
            <input
              type="range"
              min={50}
              max={95}
              step={5}
              value={db.aiScanConfig.confidenceThresholdPct}
              onChange={(e) =>
                updateAiScanConfig({ confidenceThresholdPct: Number(e.target.value) })
              }
              className="w-full accent-blue-600"
            />
          </div>

          <form onSubmit={handleAddRule} className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              เพิ่มกฎจับคู่คำค้น (Keyword Rule) สำหรับระบบ AI Scan
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                required
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="คำสำคัญ เช่น ชาบู, ข้าวต้ม"
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <select
                value={foodId}
                onChange={(e) => setFoodId(e.target.value)}
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {db.foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameTh}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
              >
                + เพิ่มกฎ
              </button>
            </div>
          </form>
        </div>

        {/* Active Rules Table */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">
            กฎการจับคู่ภาพอาหารกับเมนู ({db.aiScanConfig.rules.length} กฎ)
          </div>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
            {db.aiScanConfig.rules.map((rule) => {
              const targetFood = db.foods.find((f) => f.id === rule.foodId);
              return (
                <div key={rule.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => upsertAiScanRule({ ...rule, enabled: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span className="font-mono font-semibold text-blue-700">
                      &quot;{rule.keyword}&quot;
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="font-medium text-slate-900 truncate">
                      {targetFood?.nameTh ?? 'ไม่พบเมนู'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAiScanRule(rule.id)}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scan History Log */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ScanSearch className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">
            ประวัติการสแกนอาหารจากผู้ใช้งาน ({db.aiScanLogs.length} รายการ)
          </h3>
        </div>
        {db.aiScanLogs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            ยังไม่มีประวัติการสแกนภาพอาหารจากผู้ใช้งานในระบบ
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">ผู้ใช้งาน</th>
                  <th className="py-2 pr-3 font-medium">เมนูที่วิเคราะห์ได้</th>
                  <th className="py-2 pr-3 font-medium">คำค้นช่วยจับคู่</th>
                  <th className="py-2 pr-3 font-medium">ช่องทาง</th>
                  <th className="py-2 pr-3 font-medium text-right">ความมั่นใจ</th>
                  <th className="py-2 text-right font-medium">วันที่</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.aiScanLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{log.userName}</td>
                    <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                      {log.matchedFoodNameTh}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{log.hintKeyword || '-'}</td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {log.method === 'camera' ? 'กล้องถ่ายรูป' : 'อัปโหลดภาพ'}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      {log.confidencePct}%
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-500">
                      {log.createdAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSystemAuditView() {
  const { db, currentUser, sendNotification, importDatabaseJson } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [targetGroup, setTargetGroup] = useState<'all' | 'user' | 'trainer'>('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; msg: string } | null>(null);

  const storageKb = useMemo(() => {
    try {
      return Math.round(new Blob([JSON.stringify(db)]).size / 1024);
    } catch {
      return 0;
    }
  }, [db]);

  const orphanLinks = db.trainerClients.filter(
    (tc) =>
      !db.users.some((u) => u.id === tc.clientId) ||
      !db.users.some((u) => u.id === tc.trainerId)
  ).length;

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !title.trim() || !message.trim()) return;
    const recipients = db.users.filter((u) => {
      if (u.id === currentUser.id) return false;
      if (targetGroup === 'all') return true;
      return u.role === targetGroup;
    });
    recipients.forEach((r) => {
      sendNotification({
        recipientId: r.id,
        senderId: currentUser.id,
        senderName: 'ผู้ดูแลระบบ KcalVibe',
        title: title.trim(),
        message: message.trim(),
        type: 'info',
      });
    });
    setTitle('');
    setMessage('');
    setStatusMsg({
      ok: true,
      msg: `ส่งประกาศระบบถึงผู้รับจำนวน ${recipients.length} บัญชีเรียบร้อยแล้ว`,
    });
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kcalvibe-backup-${getLocalDateStr(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importDatabaseJson(String(reader.result ?? ''));
      setStatusMsg({
        ok: res.ok,
        msg: res.ok ? 'นำเข้าข้อมูลสำรอง JSON เรียบร้อยแล้ว' : res.error ?? 'นำเข้าไม่สำเร็จ',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm font-medium ${
            statusMsg.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {statusMsg.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          {statusMsg.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Audit Summary */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ตรวจสอบความสมบูรณ์ข้อมูลและดูแลระบบ
              </h2>
              <p className="text-xs text-slate-500">
                สรุปข้อมูล LocalStorage และความพร้อมของระบบ KcalVibe Simulator
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">บัญชีผู้ใช้ทั้งหมดในระบบ</span>
              <span className="font-mono font-semibold text-slate-900">{db.users.length} บัญชี</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">รายการอาหารและโภชนาการ</span>
              <span className="font-mono font-semibold text-slate-900">{db.foods.length} เมนู</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">บันทึกการทานอาหารสะสม</span>
              <span className="font-mono font-semibold text-slate-900">{db.foodDiary.length} รายการ</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">ตารางอาหารโค้ชและแผนส่วนตัว</span>
              <span className="font-mono font-semibold text-slate-900">{db.mealPlans.length} แผน</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">ขนาดพื้นที่ข้อมูล (LocalStorage)</span>
              <span className="font-mono font-semibold text-blue-700">{storageKb.toLocaleString()} KB</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">ความสมบูรณ์การเชื่อมโยงเทรนเนอร์</span>
              <span className={`font-semibold ${orphanLinks === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                {orphanLinks === 0 ? 'ปกติ (0 ข้อผิดพลาด)' : `พบรายการค้าง ${orphanLinks} รายการ`}
              </span>
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Download className="w-4 h-4" />
              สำรองข้อมูล (Export JSON)
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              กู้คืนข้อมูล (Import JSON)
            </button>
          </div>
        </section>

        {/* System-wide Broadcast Announcement */}
        <form
          onSubmit={handleBroadcast}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ส่งประกาศแจ้งเตือนจากผู้ดูแลระบบ (Broadcast)
              </h2>
              <p className="text-xs text-slate-500">
                ส่งข่าวสาร การอัปเดตเมนู หรือคำแนะนำไปยังกลุ่มผู้ใช้ที่เลือก
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">กลุ่มผู้รับ</label>
            <select
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value as 'all' | 'user' | 'trainer')}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">สมาชิกทุกคน (ผู้ใช้งานทั่วไป + เทรนเนอร์)</option>
              <option value="user">เฉพาะผู้ใช้งานทั่วไป</option>
              <option value="trainer">เฉพาะเทรนเนอร์</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">หัวข้อประกาศ *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น อัปเดตฐานข้อมูลสารอาหารใหม่"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ข้อความแจ้งเตือน *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="รายละเอียดประกาศถึงสมาชิก..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            <Send className="w-4 h-4" />
            ส่งประกาศถึงกลุ่มที่เลือก
          </button>
        </form>
      </div>
    </div>
  );
}
