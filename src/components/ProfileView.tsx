import React, { useRef, useState } from 'react';
import {
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ActivityLevel, Gender, HealthGoal } from '../types/kcalvibe';
import {
  ACTIVITY_MULTIPLIERS,
  GOAL_ADJUSTMENTS,
  ROLE_LABELS,
  calculateBMR,
  calculateTDEE,
  calculateTargetMacros,
} from '../utils/nutrition';
import { compressImageFileToDataUrl } from '../utils/image';

export function ProfileView() {
  const { currentUser, db, updateUserProfile } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(currentUser?.name ?? '');
  const [englishName, setEnglishName] = useState(currentUser?.englishName ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [specialty, setSpecialty] = useState(currentUser?.specialty ?? '');
  const [experienceYears, setExperienceYears] = useState<number>(
    currentUser?.experienceYears ?? 1
  );
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(currentUser?.avatarUrl);

  const [gender, setGender] = useState<Gender>(currentUser?.gender ?? 'male');
  const [age, setAge] = useState<number>(currentUser?.age ?? 25);
  const [weightKg, setWeightKg] = useState<number>(currentUser?.weightKg ?? 65);
  const [heightCm, setHeightCm] = useState<number>(currentUser?.heightCm ?? 170);
  const [targetWeightKg, setTargetWeightKg] = useState<number>(
    currentUser?.targetWeightKg ?? 62
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    currentUser?.activityLevel ?? 'moderate'
  );
  const [goal, setGoal] = useState<HealthGoal>(currentUser?.goal ?? 'maintain');

  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(
    currentUser?.dailyCalorieGoal ?? 2000
  );
  const [proteinGoalG, setProteinGoalG] = useState<number>(
    currentUser?.proteinGoalG ?? 130
  );
  const [carbsGoalG, setCarbsGoalG] = useState<number>(currentUser?.carbsGoalG ?? 220);
  const [fatGoalG, setFatGoalG] = useState<number>(currentUser?.fatGoalG ?? 65);

  const [subPlan, setSubPlan] = useState<'trainer_monthly' | 'trainer_yearly'>(
    currentUser?.subscriptionPlan === 'trainer_yearly'
      ? 'trainer_yearly'
      : 'trainer_monthly'
  );
  const [newPassword, setNewPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!currentUser) return null;

  const isTrainer = currentUser.role === 'trainer';
  const connectedTrainer = db.users.find((u) => u.id === currentUser.trainerId);
  const clientCount = db.users.filter(
    (u) => u.role === 'user' && u.trainerId === currentUser.id
  ).length;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 360, 0.8);
      setAvatarUrl(compressed);
    } catch {
      // ignore invalid image files
    }
  };

  const handleRecalculateFromBmr = () => {
    const safeAge = Math.max(12, Math.min(100, Number(age) || 25));
    const safeWeight = Math.max(30, Math.min(250, Number(weightKg) || 65));
    const safeHeight = Math.max(120, Math.min(230, Number(heightCm) || 170));
    const bmr = calculateBMR(gender, safeWeight, safeHeight, safeAge);
    const tdee = calculateTDEE(bmr, activityLevel);
    const targetKcal = Math.max(1200, tdee + GOAL_ADJUSTMENTS[goal].deltaKcal);
    const macros = calculateTargetMacros(targetKcal, goal);
    setDailyCalorieGoal(targetKcal);
    setProteinGoalG(macros.proteinG);
    setCarbsGoalG(macros.carbsG);
    setFatGoalG(macros.fatG);
  };

  const handleCopyId = () => {
    try {
      navigator.clipboard?.writeText(currentUser.publicId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedPwd = newPassword.trim();
    if (trimmedPwd.length > 0 && trimmedPwd.length < 4) {
      setFormError('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร');
      return;
    }

    updateUserProfile(currentUser.id, {
      name: name.trim() || currentUser.name,
      englishName: englishName.trim() || name.trim() || currentUser.englishName,
      phone: phone.trim() || undefined,
      bio: bio.trim() || undefined,
      specialty: isTrainer ? specialty.trim() || undefined : undefined,
      experienceYears: isTrainer ? Math.max(0, Number(experienceYears) || 0) : undefined,
      avatarUrl,
      gender,
      age: Math.max(12, Math.min(100, Number(age) || currentUser.age)),
      weightKg: Math.max(30, Math.min(250, Number(weightKg) || currentUser.weightKg)),
      heightCm: Math.max(120, Math.min(230, Number(heightCm) || currentUser.heightCm)),
      targetWeightKg: Math.max(30, Math.min(250, Number(targetWeightKg) || currentUser.targetWeightKg)),
      activityLevel,
      goal,
      dailyCalorieGoal: Math.max(800, Number(dailyCalorieGoal) || currentUser.dailyCalorieGoal),
      proteinGoalG: Math.max(10, Number(proteinGoalG) || currentUser.proteinGoalG),
      carbsGoalG: Math.max(10, Number(carbsGoalG) || currentUser.carbsGoalG),
      fatGoalG: Math.max(10, Number(fatGoalG) || currentUser.fatGoalG),
      subscriptionPlan: isTrainer ? subPlan : 'free',
      subscriptionPriceThb: isTrainer
        ? subPlan === 'trainer_yearly'
          ? 2990
          : 299
        : 0,
      ...(trimmedPwd.length >= 4 ? { password: trimmedPwd } : {}),
    });
    setNewPassword('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Identity Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={currentUser.name}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
                <User className="w-9 h-9" />
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-blue-600 cursor-pointer"
              title="เปลี่ยนรูปโปรไฟล์"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="text-xs font-medium text-blue-700">
              {ROLE_LABELS[currentUser.role].th} · {ROLE_LABELS[currentUser.role].en}
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{currentUser.name}</h2>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{currentUser.email}</p>
            <p className="text-xs text-slate-500 mt-1">
              เข้าร่วมเมื่อ {currentUser.joinedAt}
              {isTrainer
                ? ` · ดูแลลูกเทรน ${clientCount} คน`
                : connectedTrainer
                  ? ` · เทรนเนอร์: ${connectedTrainer.name}`
                  : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-xl text-sm font-mono font-bold text-blue-700 cursor-pointer"
          >
            <span>ID: {currentUser.publicId}</span>
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
          </button>
          <span className="text-[11px] text-slate-500">
            {currentUser.role === 'admin'
              ? 'รหัสประจำตัวผู้ดูแลระบบ (Admin ID)'
              : isTrainer
                ? 'แชร์ ID นี้ให้ผู้ใช้งานทั่วไปเพื่อเชื่อมต่อเป็นลูกเทรน'
                : 'แชร์ ID นี้ให้เทรนเนอร์เพื่อเพิ่มคุณเข้ารับคำแนะนำ'}
          </span>
        </div>
      </div>

      {/* Main Editable Profile Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Personal & Role Details */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">
            ข้อมูลส่วนตัวและโปรไฟล์ (Personal Information)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อ-นามสกุล (ภาษาไทย)
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อภาษาอังกฤษ (English Name)
              </label>
              <input
                type="text"
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เบอร์โทรศัพท์ / Line ID (สำหรับติดต่อ)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="เช่น 08x-xxx-xxxx หรือ @lineid"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เปลี่ยนรหัสผ่านใหม่ (ไม่บังคับ)
              </label>
              <input
                type="password"
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="ปล่อยว่างหากไม่ต้องการเปลี่ยน"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {isTrainer && (
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                ข้อมูลโปรไฟล์เทรนเนอร์ (Trainer Credentials)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ความเชี่ยวชาญ (Specialty)
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="เช่น ลดไขมัน, โภชนาการคลีน, เพิ่มกล้ามเนื้อ"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ประสบการณ์ (ปี)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  แพ็กเกจสมาชิกเทรนเนอร์ (จำลอง)
                </label>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
                  <select
                    value={subPlan}
                    onChange={(e) =>
                      setSubPlan(e.target.value as 'trainer_monthly' | 'trainer_yearly')
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="trainer_monthly">รายเดือน Pro (฿299 / เดือน · จำลอง)</option>
                    <option value="trainer_yearly">รายปี Pro (฿2,990 / ปี · จำลอง)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {isTrainer
                ? 'แนะนำตัวและแนวทางการดูแลลูกเทรน (Trainer Bio)'
                : 'บันทึกส่วนตัว / ข้อจำกัดด้านอาหาร (Bio / Dietary Notes)'}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                isTrainer
                  ? 'เช่น เน้นจัดตารางอาหารที่ทานได้จริงในชีวิตประจำวัน ไม่เครียด...'
                  : 'เช่น แพ้อาหารทะเล ไม่ทานเผ็ด ต้องการลดไขมันหน้าท้อง...'
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </section>

        {/* Right: Body Metrics & Daily Nutrition Targets */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              ข้อมูลร่างกายและเป้าหมายโภชนาการ (Body & Targets)
            </h3>
            <button
              type="button"
              onClick={handleRecalculateFromBmr}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              คำนวณเป้าอัตโนมัติ
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เพศ</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="male">ชาย (Male)</option>
                <option value="female">หญิง (Female)</option>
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
                น้ำหนักปัจจุบัน (กก.)
              </label>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                น้ำหนักเป้าหมาย (กก.)
              </label>
              <input
                type="number"
                step="0.1"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เป้าหมายหลัก</label>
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

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ระดับกิจกรรมประจำสัปดาห์
            </label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {ACTIVITY_MULTIPLIERS[lvl].labelTh}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เป้าแคลอรี่ (kcal)
              </label>
              <input
                type="number"
                value={dailyCalorieGoal}
                onChange={(e) => setDailyCalorieGoal(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono font-bold text-blue-700 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">โปรตีน (g)</label>
              <input
                type="number"
                value={proteinGoalG}
                onChange={(e) => setProteinGoalG(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">คาร์บ (g)</label>
              <input
                type="number"
                value={carbsGoalG}
                onChange={(e) => setCarbsGoalG(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ไขมัน (g)</label>
              <input
                type="number"
                value={fatGoalG}
                onChange={(e) => setFatGoalG(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {formError}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              บันทึกข้อมูลโปรไฟล์และเป้าหมายของคุณเรียบร้อยแล้ว
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            บันทึกโปรไฟล์ทั้งหมด (Save Profile)
          </button>
        </section>
      </form>
    </div>
  );
}
