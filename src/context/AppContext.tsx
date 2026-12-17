import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ADMIN_USER,
  DEFAULT_AI_SCAN_CONFIG,
  INITIAL_FOODS,
  createInitialDatabase,
  generatePublicId,
  getCurrentTimeHHMM,
  getLocalDateStr,
} from '../data/seedData';
import {
  ActivityLevel,
  AiScanConfig,
  AiScanLog,
  AiScanRule,
  FoodDiaryEntry,
  FoodItem,
  Gender,
  HealthGoal,
  KcalVibeDatabase,
  MealPlan,
  MealReminderSettings,
  MealType,
  NotificationItem,
  TrainerAdvice,
  User,
  UserRole,
  WaterReminderSettings,
} from '../types/kcalvibe';
import {
  GOAL_ADJUSTMENTS,
  MEAL_TYPE_LABELS,
  calculateBMR,
  calculateTDEE,
  calculateTargetMacros,
} from '../utils/nutrition';

const STORAGE_KEY = 'kcalvibe_simulator_clean_v2';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  subscriptionPlan: 'free' | 'trainer_monthly' | 'trainer_yearly';
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: HealthGoal;
}

interface AppContextValue {
  db: KcalVibeDatabase;
  currentUser: User | null;
  liveAlert: { title: string; message: string; type: 'water' | 'meal' } | null;
  dismissLiveAlert: () => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  registerAccount: (payload: RegisterPayload) => { ok: boolean; error?: string; user?: User };
  adminCreateUser: (payload: RegisterPayload) => { ok: boolean; error?: string; user?: User };
  toggleUserStatus: (userId: string) => void;
  deleteUserAccount: (userId: string) => { ok: boolean; error?: string };
  logout: () => void;
  clearAllData: () => void;
  updateUserProfile: (userId: string, updates: Partial<User>) => void;
  connectTrainerById: (userId: string, trainerPublicId: string) => { ok: boolean; error?: string; trainerName?: string };
  disconnectTrainer: (userId: string) => void;
  addClientByUserId: (trainerId: string, userPublicId: string, programName?: string) => { ok: boolean; error?: string; clientName?: string };
  removeClientRelation: (trainerId: string, clientId: string) => void;
  addDiaryEntry: (entry: Omit<FoodDiaryEntry, 'id' | 'createdAt'>) => void;
  updateDiaryEntry: (id: string, updates: Partial<FoodDiaryEntry>) => void;
  deleteDiaryEntry: (id: string) => void;
  addFoodItem: (food: Omit<FoodItem, 'id'>) => FoodItem;
  updateFoodItem: (id: string, updates: Partial<FoodItem>) => void;
  deleteFoodItem: (id: string) => void;
  resetFoodDatabaseToDefault: () => void;
  addWaterLog: (userId: string, amountMl: number, date?: string, note?: string) => void;
  deleteWaterLog: (id: string) => void;
  updateWaterSettings: (userId: string, settings: WaterReminderSettings) => void;
  updateMealReminders: (userId: string, settings: MealReminderSettings) => void;
  triggerReminderNow: (kind: 'water' | 'meal', mealType?: MealType) => void;
  addWeightEntry: (userId: string, weightKg: number, date?: string, note?: string) => void;
  deleteWeightEntry: (id: string) => void;
  upsertMealPlan: (plan: Omit<MealPlan, 'id' | 'updatedAt'> & { id?: string }) => void;
  addMealPlanItem: (planId: string, mealType: MealType, foodId: string, servings: number, extraNote?: string) => void;
  updateMealPlanItem: (planId: string, itemId: string, updates: { mealType?: MealType; foodId?: string; servings?: number; extraNote?: string }) => void;
  removeMealPlanItem: (planId: string, itemId: string) => void;
  updateMealPlanDetails: (planId: string, updates: { title?: string; dayLabel?: string; notes?: string }) => void;
  swapMealPlanItem: (planId: string, itemId: string, newFoodId: string, newServings?: number, extraNote?: string) => void;
  deleteMealPlan: (id: string) => void;
  addTrainerAdvice: (advice: Omit<TrainerAdvice, 'id' | 'createdAt'>) => void;
  sendNotification: (notification: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  updateAiScanConfig: (updates: Partial<AiScanConfig>) => void;
  upsertAiScanRule: (rule: Omit<AiScanRule, 'id'> & { id?: string }) => void;
  deleteAiScanRule: (ruleId: string) => void;
  recordAiScanLog: (log: Omit<AiScanLog, 'id' | 'createdAt'>) => void;
  importDatabaseJson: (jsonText: string) => { ok: boolean; error?: string };
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_WATER_SETTINGS: WaterReminderSettings = {
  enabled: true,
  dailyGoalMl: 2000,
  times: ['08:30', '11:00', '14:00', '16:30', '19:30'],
};

const DEFAULT_MEAL_REMINDERS: MealReminderSettings = {
  enabled: true,
  times: {
    breakfast: '08:00',
    lunch: '12:00',
    snack: '15:30',
    dinner: '18:30',
  },
};

function normalizeUser(rawUser: Partial<User>, idx: number): User {
  const role: UserRole =
    rawUser.role === 'admin' ? 'admin' : rawUser.role === 'trainer' ? 'trainer' : 'user';
  const goal: HealthGoal =
    rawUser.goal === 'lose' || rawUser.goal === 'gain' || rawUser.goal === 'maintain'
      ? rawUser.goal
      : 'maintain';
  const activityLevel: ActivityLevel =
    rawUser.activityLevel &&
    ['sedentary', 'light', 'moderate', 'active', 'very_active'].includes(rawUser.activityLevel)
      ? rawUser.activityLevel
      : 'moderate';
  const gender: Gender = rawUser.gender === 'female' ? 'female' : 'male';

  return {
    id: rawUser.id || `u-migrated-${idx}`,
    publicId:
      rawUser.publicId ||
      `${role === 'admin' ? 'AD' : role === 'trainer' ? 'TR' : 'KV'}-${1000 + idx}`,
    email: rawUser.email || `user${idx}@example.com`,
    password: rawUser.password || '1234',
    name: rawUser.name || 'ผู้ใช้งาน',
    englishName: rawUser.englishName || rawUser.name || 'User',
    role,
    subscriptionPlan: rawUser.subscriptionPlan ?? (role === 'trainer' ? 'trainer_monthly' : 'free'),
    subscriptionPriceThb: rawUser.subscriptionPriceThb ?? (role === 'trainer' ? 299 : 0),
    gender,
    age: Number.isFinite(Number(rawUser.age)) && Number(rawUser.age) > 0 ? Number(rawUser.age) : 25,
    weightKg:
      Number.isFinite(Number(rawUser.weightKg)) && Number(rawUser.weightKg) > 0
        ? Number(rawUser.weightKg)
        : 65,
    heightCm:
      Number.isFinite(Number(rawUser.heightCm)) && Number(rawUser.heightCm) > 0
        ? Number(rawUser.heightCm)
        : 170,
    targetWeightKg:
      Number.isFinite(Number(rawUser.targetWeightKg)) && Number(rawUser.targetWeightKg) > 0
        ? Number(rawUser.targetWeightKg)
        : 62,
    activityLevel,
    goal,
    dailyCalorieGoal:
      Number.isFinite(Number(rawUser.dailyCalorieGoal)) && Number(rawUser.dailyCalorieGoal) > 0
        ? Number(rawUser.dailyCalorieGoal)
        : 2000,
    proteinGoalG:
      Number.isFinite(Number(rawUser.proteinGoalG)) && Number(rawUser.proteinGoalG) > 0
        ? Number(rawUser.proteinGoalG)
        : 130,
    carbsGoalG:
      Number.isFinite(Number(rawUser.carbsGoalG)) && Number(rawUser.carbsGoalG) > 0
        ? Number(rawUser.carbsGoalG)
        : 220,
    fatGoalG:
      Number.isFinite(Number(rawUser.fatGoalG)) && Number(rawUser.fatGoalG) > 0
        ? Number(rawUser.fatGoalG)
        : 65,
    trainerId: rawUser.trainerId,
    avatarUrl: rawUser.avatarUrl,
    phone: rawUser.phone,
    bio: rawUser.bio,
    specialty: rawUser.specialty,
    experienceYears: rawUser.experienceYears,
    waterSettings: {
      enabled: rawUser.waterSettings?.enabled ?? DEFAULT_WATER_SETTINGS.enabled,
      dailyGoalMl:
        Number(rawUser.waterSettings?.dailyGoalMl) > 0
          ? Number(rawUser.waterSettings?.dailyGoalMl)
          : DEFAULT_WATER_SETTINGS.dailyGoalMl,
      times: Array.isArray(rawUser.waterSettings?.times)
        ? rawUser.waterSettings.times
        : DEFAULT_WATER_SETTINGS.times,
    },
    mealReminders: {
      enabled: rawUser.mealReminders?.enabled ?? DEFAULT_MEAL_REMINDERS.enabled,
      times: {
        breakfast:
          rawUser.mealReminders?.times?.breakfast || DEFAULT_MEAL_REMINDERS.times.breakfast,
        lunch: rawUser.mealReminders?.times?.lunch || DEFAULT_MEAL_REMINDERS.times.lunch,
        snack: rawUser.mealReminders?.times?.snack || DEFAULT_MEAL_REMINDERS.times.snack,
        dinner: rawUser.mealReminders?.times?.dinner || DEFAULT_MEAL_REMINDERS.times.dinner,
      },
    },
    joinedAt: rawUser.joinedAt || getLocalDateStr(0),
    status: rawUser.status === 'inactive' ? 'inactive' : 'active',
  };
}

function loadDatabase(): KcalVibeDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDatabase();
    const parsed = JSON.parse(raw) as KcalVibeDatabase;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.foods)) {
      return createInitialDatabase();
    }
    let normalizedUsers = parsed.users.map((u, idx) => normalizeUser(u, idx));
    if (!normalizedUsers.some((u) => u.role === 'admin')) {
      normalizedUsers = [DEFAULT_ADMIN_USER, ...normalizedUsers];
    }
    const validCurrentUserId = normalizedUsers.some((u) => u.id === parsed.currentUserId)
      ? parsed.currentUserId
      : null;

    const aiScanConfig: AiScanConfig = {
      enabled: parsed.aiScanConfig?.enabled ?? DEFAULT_AI_SCAN_CONFIG.enabled,
      confidenceThresholdPct:
        Number(parsed.aiScanConfig?.confidenceThresholdPct) || DEFAULT_AI_SCAN_CONFIG.confidenceThresholdPct,
      rules: Array.isArray(parsed.aiScanConfig?.rules)
        ? parsed.aiScanConfig.rules
        : DEFAULT_AI_SCAN_CONFIG.rules,
    };

    return {
      ...createInitialDatabase(),
      ...parsed,
      users: normalizedUsers,
      foods: parsed.foods.length > 0 ? parsed.foods : INITIAL_FOODS,
      foodDiary: Array.isArray(parsed.foodDiary) ? parsed.foodDiary : [],
      waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
      trainerClients: Array.isArray(parsed.trainerClients) ? parsed.trainerClients : [],
      mealPlans: Array.isArray(parsed.mealPlans) ? parsed.mealPlans : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      weightHistory: Array.isArray(parsed.weightHistory) ? parsed.weightHistory : [],
      trainerAdvice: Array.isArray(parsed.trainerAdvice) ? parsed.trainerAdvice : [],
      aiScanConfig,
      aiScanLogs: Array.isArray(parsed.aiScanLogs) ? parsed.aiScanLogs : [],
      currentUserId: validCurrentUserId,
    };
  } catch {
    return createInitialDatabase();
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<KcalVibeDatabase>(() => loadDatabase());
  const [liveAlert, setLiveAlert] = useState<{
    title: string;
    message: string;
    type: 'water' | 'meal';
  } | null>(null);
  const firedMinuteRef = useRef<Record<string, string>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('Failed to persist state to localStorage:', err);
    }
  }, [db]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === db.currentUserId) ?? null,
    [db.users, db.currentUserId]
  );

  // Live scheduler for Water & Meal Time Reminders
  useEffect(() => {
    if (!currentUser) return;

    const checkSchedule = () => {
      const today = getLocalDateStr(0);
      const hhmm = getCurrentTimeHHMM();
      const stamp = `${today}-${hhmm}`;

      if (currentUser.waterSettings?.enabled && currentUser.waterSettings.times.includes(hhmm)) {
        const key = `water-${currentUser.id}-${stamp}`;
        if (!firedMinuteRef.current[key]) {
          firedMinuteRef.current[key] = '1';
          const title = `ถึงเวลาดื่มน้ำแล้ว (${hhmm} น.)`;
          const message = `อย่าลืมดื่มน้ำ 1 แก้ว (~250 ml) เพื่อเป้าหมาย ${currentUser.waterSettings.dailyGoalMl.toLocaleString()} ml/วัน`;
          setLiveAlert({ title, message, type: 'water' });
          setDb((prev) => ({
            ...prev,
            notifications: [
              {
                id: `n-w-${Date.now()}`,
                recipientId: currentUser.id,
                senderId: 'system',
                senderName: 'ระบบแจ้งเตือนการดื่มน้ำ',
                title,
                message,
                type: 'water_reminder',
                read: false,
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ],
          }));
        }
      }

      if (currentUser.mealReminders?.enabled) {
        const meals: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
        for (const m of meals) {
          if (currentUser.mealReminders.times[m] === hhmm) {
            const key = `meal-${m}-${currentUser.id}-${stamp}`;
            if (!firedMinuteRef.current[key]) {
              firedMinuteRef.current[key] = '1';
              const label = MEAL_TYPE_LABELS[m].th;
              const title = `ถึงเวลา${label}แล้ว (${hhmm} น.)`;
              const message = `ได้เวลารับประทาน${label}ตามตารางเวลาของคุณแล้ว อย่าลืมบันทึกอาหารเพื่อติดตามแคลอรี่`;
              setLiveAlert({ title, message, type: 'meal' });
              setDb((prev) => ({
                ...prev,
                notifications: [
                  {
                    id: `n-m-${Date.now()}`,
                    recipientId: currentUser.id,
                    senderId: 'system',
                    senderName: 'ระบบแจ้งเตือนเวลาอาหาร',
                    title,
                    message,
                    type: 'meal_reminder',
                    read: false,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev.notifications,
                ],
              }));
            }
          }
        }
      }
    };

    const timer = window.setInterval(checkSchedule, 15000);
    return () => window.clearInterval(timer);
  }, [currentUser]);

  const dismissLiveAlert = () => setLiveAlert(null);

  const triggerReminderNow = (kind: 'water' | 'meal', mealType: MealType = 'lunch') => {
    if (!currentUser) return;
    const hhmm = getCurrentTimeHHMM();
    const title =
      kind === 'water'
        ? `แจ้งเตือนดื่มน้ำ (${hhmm} น.)`
        : `แจ้งเตือนเวลา${MEAL_TYPE_LABELS[mealType].th} (${hhmm} น.)`;
    const message =
      kind === 'water'
        ? `ถึงเวลาดื่มน้ำ 250 ml เพื่อรักษาความชุ่มชื้น (เป้าหมาย ${currentUser.waterSettings.dailyGoalMl.toLocaleString()} ml)`
        : `ถึงเวลา${MEAL_TYPE_LABELS[mealType].th}แล้ว อย่าลืมรับประทานอาหารและบันทึกลงไดอารี่`;

    setLiveAlert({ title, message, type: kind });

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body: message });
      } catch {
        // Ignore browser notification errors in sandboxed iframes
      }
    }

    setDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-test-${Date.now()}`,
          recipientId: currentUser.id,
          senderId: 'system',
          senderName: kind === 'water' ? 'ระบบแจ้งเตือนดื่มน้ำ' : 'ระบบแจ้งเตือนเวลาอาหาร',
          title,
          message,
          type: kind === 'water' ? 'water_reminder' : 'meal_reminder',
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
  };

  const login = (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const matched = db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!matched) {
      return { ok: false, error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่มีบัญชีนี้ในระบบ' };
    }
    if (matched.status === 'inactive') {
      return { ok: false, error: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราวโดยผู้ดูแลระบบ (Admin)' };
    }
    setDb((prev) => ({ ...prev, currentUserId: matched.id }));
    return { ok: true };
  };

  const buildNewUserRecord = (payload: RegisterPayload) => {
    const bmr = calculateBMR(payload.gender, payload.weightKg, payload.heightCm, payload.age);
    const tdee = calculateTDEE(bmr, payload.activityLevel);
    const dailyCalorieGoal = Math.max(1200, tdee + GOAL_ADJUSTMENTS[payload.goal].deltaKcal);
    const macros = calculateTargetMacros(dailyCalorieGoal, payload.goal);

    const existingPublicIds = db.users.map((u) => u.publicId);
    const publicId = generatePublicId(payload.role, existingPublicIds);
    const userId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const today = getLocalDateStr(0);

    const newUser: User = {
      id: userId,
      publicId,
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      name: payload.name.trim(),
      englishName: payload.name.trim(),
      role: payload.role,
      subscriptionPlan: payload.subscriptionPlan,
      subscriptionPriceThb:
        payload.subscriptionPlan === 'trainer_monthly'
          ? 299
          : payload.subscriptionPlan === 'trainer_yearly'
            ? 2990
            : 0,
      gender: payload.gender,
      age: Number(payload.age),
      weightKg: Number(payload.weightKg),
      heightCm: Number(payload.heightCm),
      targetWeightKg: Number(payload.targetWeightKg),
      activityLevel: payload.activityLevel,
      goal: payload.goal,
      dailyCalorieGoal,
      proteinGoalG: macros.proteinG,
      carbsGoalG: macros.carbsG,
      fatGoalG: macros.fatG,
      waterSettings: {
        enabled: payload.role !== 'admin',
        dailyGoalMl: 2000,
        times: ['08:30', '11:00', '14:00', '16:30', '19:30'],
      },
      mealReminders: {
        enabled: payload.role !== 'admin',
        times: {
          breakfast: '08:00',
          lunch: '12:00',
          snack: '15:30',
          dinner: '18:30',
        },
      },
      joinedAt: today,
      status: 'active',
    };

    return { newUser, today };
  };

  const registerAccount = (payload: RegisterPayload) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!payload.name.trim() || !normalizedEmail || !payload.password) {
      return { ok: false, error: 'กรุณากรอกชื่อ อีเมล และรหัสผ่านให้ครบถ้วน' };
    }
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'อีเมลนี้ถูกใช้ลงทะเบียนแล้ว กรุณาใช้อีเมลอื่นหรือเข้าสู่ระบบ' };
    }

    const { newUser, today } = buildNewUserRecord(payload);

    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      weightHistory: [
        ...prev.weightHistory,
        {
          id: `wh-${Date.now()}`,
          userId: newUser.id,
          date: today,
          weightKg: Number(payload.weightKg),
          note: 'น้ำหนักเริ่มต้น',
        },
      ],
      currentUserId: newUser.id,
    }));

    return { ok: true, user: newUser };
  };

  const adminCreateUser = (payload: RegisterPayload) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!payload.name.trim() || !normalizedEmail || !payload.password) {
      return { ok: false, error: 'กรุณากรอกชื่อ อีเมล และรหัสผ่านให้ครบถ้วน' };
    }
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'อีเมลนี้ถูกใช้ลงทะเบียนแล้วในระบบ' };
    }

    const { newUser, today } = buildNewUserRecord(payload);
    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      weightHistory: [
        ...prev.weightHistory,
        {
          id: `wh-${Date.now()}`,
          userId: newUser.id,
          date: today,
          weightKg: Number(payload.weightKg),
          note: 'สร้างบัญชีโดย Admin',
        },
      ],
    }));

    return { ok: true, user: newUser };
  };

  const toggleUserStatus = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId && u.id !== prev.currentUserId
          ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' }
          : u
      ),
    }));
  };

  const deleteUserAccount = (userId: string) => {
    if (userId === db.currentUserId) {
      return { ok: false, error: 'ไม่สามารถลบบัญชี Admin ที่กำลังเข้าสู่ระบบอยู่ได้' };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users
        .filter((u) => u.id !== userId)
        .map((u) => (u.trainerId === userId ? { ...u, trainerId: undefined } : u)),
      trainerClients: prev.trainerClients.filter(
        (tc) => tc.clientId !== userId && tc.trainerId !== userId
      ),
      foodDiary: prev.foodDiary.filter((d) => d.userId !== userId),
      waterLogs: prev.waterLogs.filter((w) => w.userId !== userId),
      weightHistory: prev.weightHistory.filter((w) => w.userId !== userId),
      mealPlans: prev.mealPlans.filter((m) => m.clientId !== userId),
      notifications: prev.notifications.filter((n) => n.recipientId !== userId),
    }));
    return { ok: true };
  };

  const logout = () => {
    setDb((prev) => ({ ...prev, currentUserId: null }));
    setLiveAlert(null);
  };

  const clearAllData = () => {
    const fresh = createInitialDatabase();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setDb(fresh);
    setLiveAlert(null);
  };

  const updateUserProfile = (userId: string, updates: Partial<User>) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
    }));
  };

  const connectTrainerById = (userId: string, trainerPublicId: string) => {
    const code = trainerPublicId.trim().toUpperCase();
    const trainer = db.users.find(
      (u) => u.role === 'trainer' && u.publicId.toUpperCase() === code
    );
    if (!trainer) {
      return {
        ok: false,
        error: `ไม่พบเทรนเนอร์รหัส "${code}" ในระบบ กรุณาตรวจสอบ Trainer ID อีกครั้ง`,
      };
    }

    const user = db.users.find((u) => u.id === userId);
    if (!user) return { ok: false, error: 'ไม่พบบัญชีผู้ใช้' };

    setDb((prev) => {
      const exists = prev.trainerClients.some(
        (tc) => tc.clientId === userId && tc.trainerId === trainer.id
      );
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, trainerId: trainer.id } : u)),
        trainerClients: exists
          ? prev.trainerClients
          : [
              ...prev.trainerClients.filter((tc) => tc.clientId !== userId),
              {
                id: `tc-${Date.now()}`,
                trainerId: trainer.id,
                clientId: userId,
                programName: 'โปรแกรมดูแลโภชนาการส่วนบุคคล',
                startDate: getLocalDateStr(0),
                notes: 'เชื่อมต่อด้วย Trainer ID',
              },
            ],
        notifications: [
          {
            id: `n-link-${Date.now()}`,
            recipientId: trainer.id,
            senderId: user.id,
            senderName: user.name,
            title: 'มีผู้ใช้งานเชื่อมต่อกับคุณ',
            message: `${user.name} (ID: ${user.publicId}) ได้เพิ่มคุณเป็นเทรนเนอร์เรียบร้อยแล้ว`,
            type: 'info',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      };
    });

    return { ok: true, trainerName: trainer.name };
  };

  const disconnectTrainer = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, trainerId: undefined } : u)),
      trainerClients: prev.trainerClients.filter((tc) => tc.clientId !== userId),
    }));
  };

  const addClientByUserId = (
    trainerId: string,
    userPublicId: string,
    programName = 'โปรแกรมโภชนาการส่วนบุคคล'
  ) => {
    const code = userPublicId.trim().toUpperCase();
    const targetUser = db.users.find(
      (u) => u.role === 'user' && u.publicId.toUpperCase() === code
    );
    if (!targetUser) {
      return {
        ok: false,
        error: `ไม่พบบัญชีผู้ใช้งานทั่วไปรหัส "${code}" กรุณาตรวจสอบ User ID (เช่น KV-1234)`,
      };
    }

    const trainer = db.users.find((u) => u.id === trainerId);

    setDb((prev) => {
      const exists = prev.trainerClients.some(
        (tc) => tc.clientId === targetUser.id && tc.trainerId === trainerId
      );
      return {
        ...prev,
        users: prev.users.map((u) =>
          u.id === targetUser.id ? { ...u, trainerId } : u
        ),
        trainerClients: exists
          ? prev.trainerClients.map((tc) =>
              tc.clientId === targetUser.id ? { ...tc, trainerId, programName } : tc
            )
          : [
              ...prev.trainerClients.filter((tc) => tc.clientId !== targetUser.id),
              {
                id: `tc-${Date.now()}`,
                trainerId,
                clientId: targetUser.id,
                programName,
                startDate: getLocalDateStr(0),
                notes: 'เทรนเนอร์เพิ่มด้วย User ID',
              },
            ],
        notifications: [
          {
            id: `n-addc-${Date.now()}`,
            recipientId: targetUser.id,
            senderId: trainerId,
            senderName: trainer?.name ?? 'เทรนเนอร์',
            title: 'เทรนเนอร์ได้เพิ่มคุณเข้าสู่การดูแลแล้ว',
            message: `${trainer?.name ?? 'เทรนเนอร์'} (ID: ${trainer?.publicId ?? ''}) ได้เชื่อมต่อบัญชีของคุณเพื่อติดตามโภชนาการและจัดตารางอาหารให้คุณ`,
            type: 'coaching',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      };
    });

    return { ok: true, clientName: targetUser.name };
  };

  const removeClientRelation = (trainerId: string, clientId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === clientId && u.trainerId === trainerId ? { ...u, trainerId: undefined } : u
      ),
      trainerClients: prev.trainerClients.filter(
        (tc) => !(tc.trainerId === trainerId && tc.clientId === clientId)
      ),
    }));
  };

  const addDiaryEntry = (entry: Omit<FoodDiaryEntry, 'id' | 'createdAt'>) => {
    const newEntry: FoodDiaryEntry = {
      ...entry,
      id: `fd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      foodDiary: [newEntry, ...prev.foodDiary],
    }));
  };

  const updateDiaryEntry = (id: string, updates: Partial<FoodDiaryEntry>) => {
    setDb((prev) => ({
      ...prev,
      foodDiary: prev.foodDiary.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    }));
  };

  const deleteDiaryEntry = (id: string) => {
    setDb((prev) => ({
      ...prev,
      foodDiary: prev.foodDiary.filter((item) => item.id !== id),
    }));
  };

  const addFoodItem = (food: Omit<FoodItem, 'id'>): FoodItem => {
    const newFood: FoodItem = {
      ...food,
      id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setDb((prev) => ({
      ...prev,
      foods: [newFood, ...prev.foods],
    }));
    return newFood;
  };

  const updateFoodItem = (id: string, updates: Partial<FoodItem>) => {
    setDb((prev) => ({
      ...prev,
      foods: prev.foods.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    }));
  };

  const deleteFoodItem = (id: string) => {
    setDb((prev) => ({
      ...prev,
      foods: prev.foods.filter((f) => f.id !== id),
    }));
  };

  const addWaterLog = (userId: string, amountMl: number, date = getLocalDateStr(0), note = '') => {
    const entry = {
      id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId,
      date,
      amountMl: Math.max(50, Math.round(amountMl)),
      time: getCurrentTimeHHMM(),
      note,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      waterLogs: [entry, ...prev.waterLogs],
    }));
  };

  const deleteWaterLog = (id: string) => {
    setDb((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((w) => w.id !== id),
    }));
  };

  const updateWaterSettings = (userId: string, settings: WaterReminderSettings) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, waterSettings: settings } : u)),
    }));
  };

  const updateMealReminders = (userId: string, settings: MealReminderSettings) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, mealReminders: settings } : u)),
    }));
  };

  const addWeightEntry = (userId: string, weightKg: number, date = getLocalDateStr(0), note = '') => {
    setDb((prev) => {
      const existing = prev.weightHistory.find((w) => w.userId === userId && w.date === date);
      const nextHistory = existing
        ? prev.weightHistory.map((w) =>
            w.id === existing.id ? { ...w, weightKg, note: note || w.note } : w
          )
        : [...prev.weightHistory, { id: `wh-${Date.now()}`, userId, date, weightKg, note }];
      return {
        ...prev,
        weightHistory: nextHistory,
        users: prev.users.map((u) => (u.id === userId ? { ...u, weightKg } : u)),
      };
    });
  };

  const deleteWeightEntry = (id: string) => {
    setDb((prev) => ({
      ...prev,
      weightHistory: prev.weightHistory.filter((w) => w.id !== id),
    }));
  };

  const upsertMealPlan = (plan: Omit<MealPlan, 'id' | 'updatedAt'> & { id?: string }) => {
    const now = getLocalDateStr(0);
    setDb((prev) => {
      if (plan.id && prev.mealPlans.some((p) => p.id === plan.id)) {
        return {
          ...prev,
          mealPlans: prev.mealPlans.map((p) =>
            p.id === plan.id ? { ...p, ...plan, id: p.id, updatedAt: now } : p
          ),
        };
      }
      const newPlan: MealPlan = {
        ...plan,
        id: `mp-${Date.now()}`,
        updatedAt: now,
      };
      return {
        ...prev,
        mealPlans: [newPlan, ...prev.mealPlans],
      };
    });
  };

  const addMealPlanItem = (
    planId: string,
    mealType: MealType,
    foodId: string,
    servings: number,
    extraNote = ''
  ) => {
    const mult = Math.max(0.25, Number(servings) || 1);
    setDb((prev) => {
      const food = prev.foods.find((f) => f.id === foodId) ?? prev.foods[0];
      if (!food) return prev;
      return {
        ...prev,
        mealPlans: prev.mealPlans.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: getLocalDateStr(0),
            items: [
              ...plan.items,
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
            ],
          };
        }),
      };
    });
  };

  const updateMealPlanItem = (
    planId: string,
    itemId: string,
    updates: {
      mealType?: MealType;
      foodId?: string;
      servings?: number;
      extraNote?: string;
    }
  ) => {
    setDb((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) => {
        if (plan.id !== planId) return plan;
        return {
          ...plan,
          updatedAt: getLocalDateStr(0),
          items: plan.items.map((item) => {
            if (item.id !== itemId) return item;
            const targetFood = updates.foodId
              ? prev.foods.find((f) => f.id === updates.foodId)
              : prev.foods.find((f) => f.id === item.foodId);
            const mult = Math.max(0.25, Number(updates.servings ?? item.servings) || 1);
            const ratio = mult / Math.max(0.25, item.servings);

            return {
              ...item,
              mealType: updates.mealType ?? item.mealType,
              foodId: targetFood ? targetFood.id : item.foodId,
              foodNameTh: targetFood ? targetFood.nameTh : item.foodNameTh,
              servings: mult,
              calories: targetFood
                ? Math.round(targetFood.nutrition.calories * mult)
                : Math.round(item.calories * ratio),
              proteinG: targetFood
                ? Number((targetFood.nutrition.proteinG * mult).toFixed(1))
                : Number((item.proteinG * ratio).toFixed(1)),
              carbsG: targetFood
                ? Number((targetFood.nutrition.carbsG * mult).toFixed(1))
                : Number((item.carbsG * ratio).toFixed(1)),
              fatG: targetFood
                ? Number((targetFood.nutrition.fatG * mult).toFixed(1))
                : Number((item.fatG * ratio).toFixed(1)),
              extraNote:
                updates.extraNote !== undefined
                  ? updates.extraNote.trim() || undefined
                  : item.extraNote,
            };
          }),
        };
      }),
    }));
  };

  const removeMealPlanItem = (planId: string, itemId: string) => {
    setDb((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              updatedAt: getLocalDateStr(0),
              items: plan.items.filter((i) => i.id !== itemId),
            }
          : plan
      ),
    }));
  };

  const updateMealPlanDetails = (
    planId: string,
    updates: { title?: string; dayLabel?: string; notes?: string }
  ) => {
    setDb((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) =>
        plan.id === planId
          ? { ...plan, ...updates, updatedAt: getLocalDateStr(0) }
          : plan
      ),
    }));
  };

  const swapMealPlanItem = (
    planId: string,
    itemId: string,
    newFoodId: string,
    newServings?: number,
    extraNote?: string
  ) => {
    setDb((prev) => {
      const food = prev.foods.find((f) => f.id === newFoodId) ?? prev.foods[0];
      if (!food) return prev;
      return {
        ...prev,
        mealPlans: prev.mealPlans.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: getLocalDateStr(0),
            items: plan.items.map((item) => {
              if (item.id !== itemId) return item;
              const rawServings = newServings ?? item.servings;
              const mult = Math.max(0.25, Number(rawServings) || 1);
              return {
                ...item,
                foodId: food.id,
                foodNameTh: food.nameTh,
                servings: mult,
                calories: Math.round(food.nutrition.calories * mult),
                proteinG: Number((food.nutrition.proteinG * mult).toFixed(1)),
                carbsG: Number((food.nutrition.carbsG * mult).toFixed(1)),
                fatG: Number((food.nutrition.fatG * mult).toFixed(1)),
                extraNote: extraNote !== undefined ? extraNote.trim() || undefined : item.extraNote,
              };
            }),
          };
        }),
      };
    });
  };

  const deleteMealPlan = (id: string) => {
    setDb((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.filter((p) => p.id !== id),
    }));
  };

  const addTrainerAdvice = (advice: Omit<TrainerAdvice, 'id' | 'createdAt'>) => {
    const newAdvice: TrainerAdvice = {
      ...advice,
      id: `ta-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      trainerAdvice: [newAdvice, ...prev.trainerAdvice],
    }));
  };

  const sendNotification = (notification: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => {
    const newItem: NotificationItem = {
      ...notification,
      id: `n-${Date.now()}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      notifications: [newItem, ...prev.notifications],
    }));
  };

  const markNotificationRead = (id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientId === userId ? { ...n, read: true } : n
      ),
    }));
  };

  const resetFoodDatabaseToDefault = () => {
    setDb((prev) => ({
      ...prev,
      foods: INITIAL_FOODS,
    }));
  };

  const updateAiScanConfig = (updates: Partial<AiScanConfig>) => {
    setDb((prev) => ({
      ...prev,
      aiScanConfig: {
        ...prev.aiScanConfig,
        ...updates,
      },
    }));
  };

  const upsertAiScanRule = (rule: Omit<AiScanRule, 'id'> & { id?: string }) => {
    setDb((prev) => {
      const existing = rule.id
        ? prev.aiScanConfig.rules.some((r) => r.id === rule.id)
        : false;
      const nextRules = existing
        ? prev.aiScanConfig.rules.map((r) =>
            r.id === rule.id ? { ...r, ...rule, id: r.id } : r
          )
        : [
            {
              ...rule,
              id: `asr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            },
            ...prev.aiScanConfig.rules,
          ];
      return {
        ...prev,
        aiScanConfig: {
          ...prev.aiScanConfig,
          rules: nextRules,
        },
      };
    });
  };

  const deleteAiScanRule = (ruleId: string) => {
    setDb((prev) => ({
      ...prev,
      aiScanConfig: {
        ...prev.aiScanConfig,
        rules: prev.aiScanConfig.rules.filter((r) => r.id !== ruleId),
      },
    }));
  };

  const recordAiScanLog = (log: Omit<AiScanLog, 'id' | 'createdAt'>) => {
    const newLog: AiScanLog = {
      ...log,
      id: `asl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      aiScanLogs: [newLog, ...prev.aiScanLogs].slice(0, 100),
    }));
  };

  const importDatabaseJson = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as KcalVibeDatabase;
      if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.foods)) {
        return { ok: false, error: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง (ต้องมี users และ foods)' };
      }
      let normalizedUsers = parsed.users.map((u, idx) => normalizeUser(u, idx));
      if (!normalizedUsers.some((u) => u.role === 'admin')) {
        normalizedUsers = [DEFAULT_ADMIN_USER, ...normalizedUsers];
      }
      setDb((prev) => ({
        ...createInitialDatabase(),
        ...parsed,
        users: normalizedUsers,
        foods: parsed.foods.length > 0 ? parsed.foods : INITIAL_FOODS,
        currentUserId: prev.currentUserId,
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'ไม่สามารถอ่านข้อมูล JSON ได้' };
    }
  };

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        liveAlert,
        dismissLiveAlert,
        login,
        registerAccount,
        adminCreateUser,
        toggleUserStatus,
        deleteUserAccount,
        logout,
        clearAllData,
        updateUserProfile,
        connectTrainerById,
        disconnectTrainer,
        addClientByUserId,
        removeClientRelation,
        addDiaryEntry,
        updateDiaryEntry,
        deleteDiaryEntry,
        addFoodItem,
        updateFoodItem,
        deleteFoodItem,
        resetFoodDatabaseToDefault,
        addWaterLog,
        deleteWaterLog,
        updateWaterSettings,
        updateMealReminders,
        triggerReminderNow,
        addWeightEntry,
        deleteWeightEntry,
        upsertMealPlan,
        addMealPlanItem,
        updateMealPlanItem,
        removeMealPlanItem,
        updateMealPlanDetails,
        swapMealPlanItem,
        deleteMealPlan,
        addTrainerAdvice,
        sendNotification,
        markNotificationRead,
        markAllNotificationsRead,
        updateAiScanConfig,
        upsertAiScanRule,
        deleteAiScanRule,
        recordAiScanLog,
        importDatabaseJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
