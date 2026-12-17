export type UserRole = 'user' | 'trainer' | 'admin';

export type Gender = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type HealthGoal = 'lose' | 'maintain' | 'gain';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type FoodCategory =
  | 'อาหารจานเดียว'
  | 'กับข้าวและแกง'
  | 'คลีนและสุขภาพ'
  | 'ของว่างและผลไม้'
  | 'เครื่องดื่ม';

export interface WaterReminderSettings {
  enabled: boolean;
  dailyGoalMl: number;
  times: string[]; // HH:MM
}

export interface MealReminderSettings {
  enabled: boolean;
  times: Record<MealType, string>; // HH:MM
}

export interface User {
  id: string;
  publicId: string; // e.g., KV-1024, TR-2048, or AD-0001
  email: string;
  password: string;
  name: string;
  englishName: string;
  role: UserRole;
  subscriptionPlan?: 'free' | 'trainer_monthly' | 'trainer_yearly';
  subscriptionPriceThb?: number;
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: HealthGoal;
  dailyCalorieGoal: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  trainerId?: string;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
  specialty?: string;
  experienceYears?: number;
  waterSettings: WaterReminderSettings;
  mealReminders: MealReminderSettings;
  joinedAt: string;
  status: 'active' | 'inactive';
}

export interface FoodNutrition {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sodiumMg: number;
  addedSugarG?: number;
  sugarAlcoholG?: number;
  saturatedFatG?: number;
  transFatG?: number;
  polyunsaturatedFatG?: number;
  monounsaturatedFatG?: number;
  cholesterolMg?: number;
  potassiumMg?: number;
}

export interface FoodItem {
  id: string;
  nameTh: string;
  nameEn: string;
  category: FoodCategory;
  servingUnit: string;
  servingGrams: number;
  nutrition: FoodNutrition;
  imageUrl?: string;
  plateAccent: 'blue' | 'green' | 'amber' | 'rose' | 'slate';
  description: string;
  keywords: string[];
  createdBy: string;
}

export interface FoodDiaryEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  foodId: string;
  foodNameTh: string;
  foodNameEn: string;
  servings: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sodiumMg?: number;
  addedSugarG?: number;
  sugarAlcoholG?: number;
  saturatedFatG?: number;
  transFatG?: number;
  polyunsaturatedFatG?: number;
  monounsaturatedFatG?: number;
  cholesterolMg?: number;
  potassiumMg?: number;
  photoUrl?: string;
  source: 'manual' | 'ai_scan_sim' | 'meal_plan';
  createdAt: string;
}

export interface WaterLogEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
  time: string; // HH:MM
  note?: string;
  createdAt: string;
}

export interface TrainerClientRelation {
  id: string;
  trainerId: string;
  clientId: string;
  programName: string;
  startDate: string;
  notes: string;
}

export interface MealPlanItem {
  id: string;
  mealType: MealType;
  foodId: string;
  foodNameTh: string;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  extraNote?: string;
}

export interface MealPlan {
  id: string;
  clientId: string;
  trainerId?: string;
  ownerType: 'self' | 'trainer';
  title: string;
  dayLabel: string;
  notes: string;
  items: MealPlanItem[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  title: string;
  message: string;
  type: 'info' | 'plan_update' | 'goal_alert' | 'coaching' | 'water_reminder' | 'meal_reminder';
  read: boolean;
  createdAt: string;
}

export interface WeightEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface TrainerAdvice {
  id: string;
  clientId: string;
  trainerId: string;
  trainerName: string;
  topic: string;
  content: string;
  createdAt: string;
}

export interface AiScanRule {
  id: string;
  keyword: string;
  foodId: string;
  enabled: boolean;
}

export interface AiScanLog {
  id: string;
  userId: string;
  userName: string;
  matchedFoodId: string;
  matchedFoodNameTh: string;
  hintKeyword?: string;
  method: 'camera' | 'upload';
  confidencePct: number;
  createdAt: string;
}

export interface AiScanConfig {
  enabled: boolean;
  confidenceThresholdPct: number;
  rules: AiScanRule[];
}

export interface KcalVibeDatabase {
  users: User[];
  foods: FoodItem[];
  foodDiary: FoodDiaryEntry[];
  waterLogs: WaterLogEntry[];
  trainerClients: TrainerClientRelation[];
  mealPlans: MealPlan[];
  notifications: NotificationItem[];
  weightHistory: WeightEntry[];
  trainerAdvice: TrainerAdvice[];
  aiScanConfig: AiScanConfig;
  aiScanLogs: AiScanLog[];
  currentUserId: string | null;
}
