import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ActivityLevel, Gender, HealthGoal, UserRole } from '../types/kcalvibe';
import { ACTIVITY_MULTIPLIERS, GOAL_ADJUSTMENTS } from '../utils/nutrition';
import { resolveAssetUrl } from '../utils/image';

export function LoginView() {
  const { db, login, registerAccount } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>(
    db.users.length === 0 ? 'register' : 'login'
  );

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('user');
  const [trainerPlan, setTrainerPlan] = useState<'trainer_monthly' | 'trainer_yearly'>(
    'trainer_monthly'
  );
  const [paymentConfirmed, setPaymentConfirmed] = useState(true);
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState(24);
  const [weightKg, setWeightKg] = useState(65);
  const [heightCm, setHeightCm] = useState(170);
  const [targetWeightKg, setTargetWeightKg] = useState(62);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<HealthGoal>('maintain');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(loginEmail, loginPassword);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (regRole === 'trainer' && !paymentConfirmed) {
      setError('กรุณายืนยันแพ็กเกจค่าบริการเทรนเนอร์ (จำลอง) ก่อนสร้างบัญชี');
      return;
    }

    const res = registerAccount({
      name: regName,
      email: regEmail,
      password: regPassword,
      role: regRole,
      subscriptionPlan: regRole === 'trainer' ? trainerPlan : 'free',
      gender,
      age,
      weightKg,
      heightCm,
      targetWeightKg,
      activityLevel,
      goal,
    });

    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <img
              src={resolveAssetUrl('/assets/aistudio/image_975fe71d.png')}
              alt="KcalVibe Logo"
              className="w-10 h-10 rounded-full object-contain shrink-0"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              KcalVibe
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เข้าสู่ระบบ (Sign In)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              สร้างบัญชีใหม่ (Register)
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-10">
        {mode === 'login' ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-5">
              <img
                src={resolveAssetUrl('/assets/aistudio/image_975fe71d.png')}
                alt="KcalVibe Logo"
                className="w-16 h-16 rounded-full object-contain shrink-0"
              />
              <div>
                <div className="text-xl font-extrabold tracking-tight text-blue-700">
                  KCALVIBE
                </div>
                <p className="text-xs font-semibold text-slate-600 mt-0.5">
                  ระบบวิเคราะห์โภชนาการและแคลอรี่
                </p>
              </div>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-1">
              เข้าสู่ระบบบัญชีของคุณ
            </h1>
            <p className="text-sm text-slate-600 mb-6">
              เข้าสู่ระบบด้วยอีเมลและรหัสผ่านที่คุณสร้างไว้ในระบบ
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  อีเมล (Email)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  รหัสผ่าน (Password)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                เข้าสู่ระบบ
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-600 mb-2">
                ยังไม่มีบัญชีผู้ใช้งานหรือเทรนเนอร์ใช่หรือไม่? (บัญชีในระบบ: {db.users.length} บัญชี)
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                สร้างบัญชีใหม่ (ผู้ใช้งานทั่วไป / เทรนเนอร์)
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleRegisterSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div>
              <p className="text-xs font-medium text-blue-700 mb-1">
                Create New Account · LocalStorage Real Data
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                สร้างบัญชีผู้ใช้งานใหม่
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                เลือกประเภทบัญชีที่ต้องการ (ผู้ใช้งานทั่วไป หรือ เทรนเนอร์แบบชำระค่าบริการ) ระบบจะออกรหัส ID ประจำตัวให้ทันทีหลังสมัคร
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Step 1: Choose Role */}
            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-3">
                1. เลือกประเภทบัญชี (Account Type)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRegRole('user')}
                  className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    regRole === 'user'
                      ? 'bg-blue-50/70 border-blue-600 ring-1 ring-blue-600'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Activity className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-emerald-700">ฟรี (Free)</span>
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    ผู้ใช้งานทั่วไป (General User)
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    บันทึกอาหารประจำวัน, เพิ่มเมนูอาหารใหม่, จัดตารางอาหารเอง, ติดตามการดื่มน้ำพร้อมแจ้งเตือน, คำนวณ BMR/TDEE และเพิ่มเทรนเนอร์ด้วย ID
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRegRole('trainer')}
                  className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    regRole === 'trainer'
                      ? 'bg-emerald-50/70 border-emerald-600 ring-1 ring-emerald-600'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-blue-700">
                      แพ็กเกจชำระค่าบริการ (Paid Plan)
                    </span>
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    เทรนเนอร์ (Paid Trainer)
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    รับรหัส Trainer ID ประจำตัว, เพิ่มผู้ใช้งานทั่วไปเป็นลูกเทรนจาก User ID, ส่งตารางอาหารให้ลูกเทรน และดูข้อมูลการทานอาหาร/น้ำของลูกเทรนได้ทุกวัน
                  </p>
                </button>
              </div>
            </div>

            {/* Simulated Subscription Box for Paid Trainer */}
            {regRole === 'trainer' && (
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  เลือกแพ็กเกจเทรนเนอร์ (จำลองการชำระค่าบริการใน Prototype — ไม่มีค่าใช้จ่ายจริง)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTrainerPlan('trainer_monthly')}
                    className={`p-3.5 rounded-lg border text-left cursor-pointer ${
                      trainerPlan === 'trainer_monthly'
                        ? 'bg-white border-blue-600'
                        : 'bg-white/60 border-slate-200'
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">รายเดือน (Monthly Pro)</div>
                    <div className="text-xs font-mono text-blue-700 mt-0.5">฿299 / เดือน (จำลอง)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrainerPlan('trainer_yearly')}
                    className={`p-3.5 rounded-lg border text-left cursor-pointer ${
                      trainerPlan === 'trainer_yearly'
                        ? 'bg-white border-blue-600'
                        : 'bg-white/60 border-slate-200'
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">รายปี (Annual Pro)</div>
                    <div className="text-xs font-mono text-emerald-700 mt-0.5">฿2,990 / ปี (จำลอง)</div>
                  </button>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentConfirmed}
                    onChange={(e) => setPaymentConfirmed(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    ยืนยันการเปิดใช้งานแพ็กเกจเทรนเนอร์แบบจำลอง (Prototype Free Simulation · ไม่มีการตัดเงินหรือผูกบัตรจริง)
                  </span>
                </label>
              </div>
            )}

            {/* Step 2: Account Credentials */}
            <div className="space-y-4">
              <div className="text-sm font-semibold text-slate-900">
                2. ข้อมูลบัญชีผู้ใช้งาน (Account Details)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อ-นามสกุล
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="เช่น สมชาย ใจดี"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    อีเมล
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    รหัสผ่าน
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="อย่างน้อย 4 ตัวอักษร"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Health Profile */}
            <div className="space-y-4">
              <div className="text-sm font-semibold text-slate-900">
                3. ข้อมูลสุขภาพเบื้องต้นเพื่อคำนวณเป้าหมายแคลอรี่ (Health Profile)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">เพศ</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="male">ชาย</option>
                    <option value="female">หญิง</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">อายุ (ปี)</label>
                  <input
                    type="number"
                    min={12}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    น้ำหนัก (กก.)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ส่วนสูง (ซม.)
                  </label>
                  <input
                    type="number"
                    min={120}
                    max={230}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    น้ำหนักเป้า (กก.)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ระดับกิจกรรม
                  </label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((k) => (
                      <option key={k} value={k}>
                        {ACTIVITY_MULTIPLIERS[k].labelTh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เป้าหมายสุขภาพ
                  </label>
                  <select
                    value={goal}
                    onChange={(e) => setGoal(e.target.value as HealthGoal)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {(Object.keys(GOAL_ADJUSTMENTS) as HealthGoal[]).map((g) => (
                      <option key={g} value={g}>
                        {GOAL_ADJUSTMENTS[g].labelTh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                มีบัญชีอยู่แล้ว? เข้าสู่ระบบที่นี่
              </button>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-6 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {regRole === 'trainer'
                  ? 'ยืนยันแพ็กเกจและสร้างบัญชีเทรนเนอร์'
                  : 'สร้างบัญชีผู้ใช้งานทั่วไป'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
