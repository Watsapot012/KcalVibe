import { ActivityLevel, Gender, HealthGoal, MealType, UserRole } from '../types/kcalvibe';

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { factor: number; labelTh: string; labelEn: string; descTh: string }
> = {
  sedentary: {
    factor: 1.2,
    labelTh: 'นั่งทำงานเป็นส่วนใหญ่ (ไม่ออกกำลังกาย)',
    labelEn: 'Sedentary',
    descTh: 'ทำงานหน้าคอมพิวเตอร์ เดินน้อย',
  },
  light: {
    factor: 1.375,
    labelTh: 'ออกกำลังกายเบา ๆ 1–3 วัน/สัปดาห์',
    labelEn: 'Lightly Active',
    descTh: 'เดินเร็ว โยคะ หรือออกกำลังกายเบา',
  },
  moderate: {
    factor: 1.55,
    labelTh: 'ออกกำลังกายปานกลาง 3–5 วัน/สัปดาห์',
    labelEn: 'Moderately Active',
    descTh: 'เวทเทรนนิ่ง วิ่ง หรือกีฬา 3–5 วัน',
  },
  active: {
    factor: 1.725,
    labelTh: 'ออกกำลังกายหนัก 6–7 วัน/สัปดาห์',
    labelEn: 'Very Active',
    descTh: 'ฝึกซ้อมเข้มข้นเกือบทุกวัน',
  },
  very_active: {
    factor: 1.9,
    labelTh: 'ออกกำลังกายหนักมาก / นักกีฬา',
    labelEn: 'Extra Active',
    descTh: 'ฝึกซ้อมวันละ 2 รอบ หรือใช้แรงงานหนัก',
  },
};

export const GOAL_ADJUSTMENTS: Record<
  HealthGoal,
  { deltaKcal: number; labelTh: string; labelEn: string; descTh: string }
> = {
  lose: {
    deltaKcal: -450,
    labelTh: 'ลดน้ำหนักและลดไขมัน',
    labelEn: 'Lose Weight',
    descTh: 'ลดพลังงานจาก TDEE ประมาณ 450 kcal/วัน เพื่อลดไขมันอย่างปลอดภัย (0.4–0.5 กก./สัปดาห์)',
  },
  maintain: {
    deltaKcal: 0,
    labelTh: 'รักษาน้ำหนักและสมดุลสุขภาพ',
    labelEn: 'Maintain Weight',
    descTh: 'รับประทานพลังงานเท่ากับ TDEE เพื่อรักษาสมดุลน้ำหนักและมวลกล้ามเนื้อ',
  },
  gain: {
    deltaKcal: 350,
    labelTh: 'เพิ่มน้ำหนักและสร้างกล้ามเนื้อ',
    labelEn: 'Gain Muscle',
    descTh: 'เพิ่มพลังงานจาก TDEE ประมาณ 350 kcal/วัน ควบคู่เวทเทรนนิ่งเพื่อเสริมกล้ามเนื้อ',
  },
};

export const MEAL_TYPE_LABELS: Record<MealType, { th: string; en: string }> = {
  breakfast: { th: 'มื้อเช้า', en: 'Breakfast' },
  lunch: { th: 'มื้อกลางวัน', en: 'Lunch' },
  dinner: { th: 'มื้อเย็น', en: 'Dinner' },
  snack: { th: 'ของว่าง', en: 'Snack' },
};

export const ROLE_LABELS: Record<UserRole, { th: string; en: string }> = {
  user: { th: 'ผู้ใช้งานทั่วไป', en: 'General User' },
  trainer: { th: 'เทรนเนอร์ (Pro)', en: 'Paid Trainer' },
  admin: { th: 'ผู้ดูแลระบบ (Admin)', en: 'System Admin' },
};

export function calculateBMR(
  gender: Gender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === 'male' ? base + 5 : base - 161);
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel].factor);
}

export function calculateTargetMacros(dailyCalories: number, goal: HealthGoal) {
  const ratios =
    goal === 'lose'
      ? { p: 0.3, c: 0.4, f: 0.3 }
      : goal === 'gain'
        ? { p: 0.28, c: 0.47, f: 0.25 }
        : { p: 0.25, c: 0.48, f: 0.27 };

  return {
    proteinG: Math.round((dailyCalories * ratios.p) / 4),
    carbsG: Math.round((dailyCalories * ratios.c) / 4),
    fatG: Math.round((dailyCalories * ratios.f) / 9),
  };
}

export function formatThaiShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [, m, d] = parts;
  const thaiMonths = [
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ];
  const monthIndex = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
  return `${parseInt(d, 10)} ${thaiMonths[monthIndex]}`;
}
