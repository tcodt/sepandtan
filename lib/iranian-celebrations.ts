/**
 * Ancient Iranian celebration presets for Admin Banner form.
 * Jalali fixed dates → ISO for API. Admin still POSTs via /banner.
 *
 * Scope: traditional Iranian / Zoroastrian name-day & seasonal festivals only.
 * Excluded: Islamic lunar holidays, modern political commemorations.
 *
 * Name-day rule (Zoroastrian civil mapping):
 * day Hormozd=1 … Bahman=2, Ordibehesht=3, Shahrivar=4, Sepandarmaz=5,
 * Khordad=6, Amordad=7, Azar=9, Aban=10, Tir=13, Mehr=16, Farvardin=19
 * Festival = month N on the day whose name matches that month.
 */

import {
  currentJalaliYear,
  jalaliToIsoEnd,
  jalaliToIsoStart,
  type JalaliParts,
} from "@/lib/jalali";
import type { BannerPosition } from "@/features/admin/banners/types";

export type CelebrationPreset = {
  id: string;
  title: string;
  campaign: string;
  subtitle: string;
  ctaText: string;
  link: string;
  position: BannerPosition[];
  window: (jy: number) => { start: JalaliParts; end: JalaliParts };
  ctaColor: string;
  ctaBg: string;
  sortOrder: number;
};

export const IRANIAN_CELEBRATION_PRESETS: CelebrationPreset[] = [
  // ── Major seasonal / national-ancient ────────────────────

  {
    id: "nowruz",
    title: "نوروز مبارک",
    campaign: "جشن نوروز",
    subtitle: "آغاز سال نو ایرانی؛ همگام با اعتدال بهاری",
    ctaText: "شروع مسیر",
    link: "/plans",
    position: ["HOME", "ALL"],
    window: (jy) => ({
      start: { jy, jm: 1, jd: 1 },
      end: { jy, jm: 1, jd: 13 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#16a34a",
    sortOrder: 0,
  },
  {
    id: "sizdah-bedar",
    title: "سیزده‌به‌در",
    campaign: "روز طبیعت",
    subtitle: "پایان نوروز؛ روز بیرون‌رفتن به دشت و صحرا",
    ctaText: "برنامه من",
    link: "/dashboard",
    position: ["HOME"],
    window: (jy) => ({
      start: { jy, jm: 1, jd: 13 },
      end: { jy, jm: 1, jd: 13 },
    }),
    ctaColor: "#0f172a",
    ctaBg: "#84cc16",
    sortOrder: 1,
  },
  {
    id: "yalda",
    title: "شب یلدا مبارک",
    campaign: "یلدا",
    subtitle: "بلندترین شب سال؛ زایش خورشید",
    ctaText: "ثبت‌نام",
    link: "/plans",
    position: ["HOME", "ALL"],
    /** شب آخر آذر تا آغاز دی (آذر همیشه ۳۰ روز) */
    window: (jy) => ({
      start: { jy, jm: 9, jd: 30 },
      end: { jy, jm: 10, jd: 1 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#e11d48",
    sortOrder: 2,
  },
  {
    id: "sadeh",
    title: "جشن سده",
    campaign: "سده",
    subtitle: "جشن آتش؛ چهل روز پس از یلدا",
    ctaText: "ادامه",
    link: "/dashboard",
    position: ["HOME"],
    /** ۱۰ بهمن — تاریخ رایج تقویم رسمی */
    window: (jy) => ({
      start: { jy, jm: 11, jd: 10 },
      end: { jy, jm: 11, jd: 10 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#f97316",
    sortOrder: 3,
  },

  // ── Name-day festivals (ماه = نام روز) ───────────────────

  {
    id: "farvardinegan",
    title: "جشن فروردینگان",
    campaign: "فروردینگان",
    subtitle: "یادبود فروهرها و روان درگذشتگان",
    ctaText: "مشاهده",
    link: "/",
    position: ["HOME"],
    /** روز فروردین = ۱۹ */
    window: (jy) => ({
      start: { jy, jm: 1, jd: 19 },
      end: { jy, jm: 1, jd: 19 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#64748b",
    sortOrder: 10,
  },
  {
    id: "ordibeheshtgan",
    title: "جشن اردیبهشتگان",
    campaign: "اردیبهشتگان",
    subtitle: "جشن اشه و پاکی",
    ctaText: "مشاهده",
    link: "/plans",
    position: ["HOME"],
    /** روز اردیبهشت = ۳ (نه ۲) */
    window: (jy) => ({
      start: { jy, jm: 2, jd: 3 },
      end: { jy, jm: 2, jd: 3 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#dc2626",
    sortOrder: 11,
  },
  {
    id: "khordadgan",
    title: "جشن خردادگان",
    campaign: "خردادگان",
    subtitle: "جشن کمال و تندرستی",
    ctaText: "پلن‌ها",
    link: "/plans",
    position: ["HOME"],
    /** روز خرداد = ۶ */
    window: (jy) => ({
      start: { jy, jm: 3, jd: 6 },
      end: { jy, jm: 3, jd: 6 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#0ea5e9",
    sortOrder: 12,
  },
  {
    id: "tirgan",
    title: "جشن تیرگان",
    campaign: "تیرگان",
    subtitle: "جشن باران؛ یادبود آرش کمانگیر",
    ctaText: "شروع",
    link: "/plans",
    position: ["HOME", "PLAN"],
    /** روز تیر = ۱۳ تیر */
    window: (jy) => ({
      start: { jy, jm: 4, jd: 13 },
      end: { jy, jm: 4, jd: 13 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#2563eb",
    sortOrder: 13,
  },
  {
    id: "amordadgan",
    title: "جشن امردادگان",
    campaign: "امردادگان",
    subtitle: "جشن بی‌مرگی و گیاهان",
    ctaText: "مشاهده",
    link: "/plans",
    position: ["HOME"],
    /** روز امرداد = ۷ مرداد (نه ۳) */
    window: (jy) => ({
      start: { jy, jm: 5, jd: 7 },
      end: { jy, jm: 5, jd: 7 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#16a34a",
    sortOrder: 14,
  },
  {
    id: "shahrivargan",
    title: "جشن شهریورگان",
    campaign: "شهریورگان",
    subtitle: "جشن شهریاری و فلز",
    ctaText: "مشاهده",
    link: "/plans",
    position: ["HOME"],
    /** روز شهریور = ۴ */
    window: (jy) => ({
      start: { jy, jm: 6, jd: 4 },
      end: { jy, jm: 6, jd: 4 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#ca8a04",
    sortOrder: 15,
  },
  {
    id: "mehregan",
    title: "جشن مهرگان",
    campaign: "مهرگان",
    subtitle: "جشن مهر و دوستی؛ یادبود پیروزی فریدون",
    ctaText: "پلن‌ها",
    link: "/plans",
    position: ["HOME", "ALL"],
    /**
     * روز مهر = ۱۶ مهر (اصلی).
     * بازه ۱۰ تا ۱۶ در سنت رایج چندروزه نگه داشته شده.
     */
    window: (jy) => ({
      start: { jy, jm: 7, jd: 10 },
      end: { jy, jm: 7, jd: 16 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#ea580c",
    sortOrder: 16,
  },
  {
    id: "abangan",
    title: "جشن آبانگان",
    campaign: "آبانگان",
    subtitle: "جشن آب‌های پاک",
    ctaText: "مشاهده",
    link: "/plans",
    position: ["HOME"],
    /** روز آبان = ۱۰ */
    window: (jy) => ({
      start: { jy, jm: 8, jd: 10 },
      end: { jy, jm: 8, jd: 10 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#0284c7",
    sortOrder: 17,
  },
  {
    id: "azargan",
    title: "جشن آذرگان",
    campaign: "آذرگان",
    subtitle: "جشن آتش",
    ctaText: "جزئیات",
    link: "/plans",
    position: ["HOME"],
    /** روز آذر = ۹ */
    window: (jy) => ({
      start: { jy, jm: 9, jd: 9 },
      end: { jy, jm: 9, jd: 9 },
    }),
    ctaColor: "#ffffff",
    ctaBg: "#ea580c",
    sortOrder: 18,
  },
  {
    id: "bahmanagan",
    title: "جشن بهمنگان",
    campaign: "بهمنگان",
    subtitle: "جشن اندیشه نیک",
    ctaText: "مشاهده",
    link: "/",
    position: ["HOME"],
    /** روز بهمن = ۲ */
    window: (jy) => ({
      start: { jy, jm: 11, jd: 2 },
      end: { jy, jm: 11, jd: 2 },
    }),
    ctaColor: "#0f172a",
    ctaBg: "#f59e0b",
    sortOrder: 19,
  },
  {
    id: "sepandarmazgan",
    title: "سپندارمذگان",
    campaign: "روز عشق ایرانی",
    subtitle: "روز زمین و سپندارمذ؛ قدردانی از همراهان",
    ctaText: "مشاهده",
    link: "/plans",
    position: ["HOME"],
    /** روز سپندارمذ = ۵ اسفند */
    window: (jy) => ({
      start: { jy, jm: 12, jd: 5 },
      end: { jy, jm: 12, jd: 5 },
    }),
    ctaColor: "#0f172a",
    ctaBg: "#f472b6",
    sortOrder: 20,
  },
];

export type AppliedCelebration = {
  title: string;
  campaign: string;
  subtitle: string;
  ctaText: string;
  link: string;
  position: BannerPosition[];
  ctaColor: string;
  ctaBg: string;
  sortOrder: number;
  startsAt: string;
  endsAt: string;
  isActive: true;
};

export function applyCelebrationPreset(
  presetId: string,
  jy: number = currentJalaliYear(),
): AppliedCelebration | null {
  const preset = IRANIAN_CELEBRATION_PRESETS.find((p) => p.id === presetId);
  if (!preset) return null;
  const { start, end } = preset.window(jy);
  return {
    title: preset.title,
    campaign: preset.campaign,
    subtitle: preset.subtitle,
    ctaText: preset.ctaText,
    link: preset.link,
    position: [...preset.position],
    ctaColor: preset.ctaColor,
    ctaBg: preset.ctaBg,
    sortOrder: preset.sortOrder,
    startsAt: jalaliToIsoStart(start.jy, start.jm, start.jd),
    endsAt: jalaliToIsoEnd(end.jy, end.jm, end.jd),
    isActive: true,
  };
}

export function celebrationSelectOptions() {
  return IRANIAN_CELEBRATION_PRESETS.map((p) => ({
    value: p.id,
    label: p.campaign,
  }));
}
