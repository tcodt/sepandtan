/**
 * Pure Jalali (Persian) ↔ Gregorian helpers — no external deps.
 * Calendar day is converted via **local** midnight/end-of-day so
 * «امروز» is never in the future for the user's timezone (e.g. Asia/Tehran).
 */

export type JalaliParts = { jy: number; jm: number; jd: number };

const JALALI_MONTHS_FA = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

export function jalaliMonthName(jm: number): string {
  if (jm < 1 || jm > 12) return "";
  return JALALI_MONTHS_FA[jm - 1];
}

export function jalaliMonthOptions(): { value: number; label: string }[] {
  return JALALI_MONTHS_FA.map((label, i) => ({ value: i + 1, label }));
}

function div(a: number, b: number) {
  return Math.floor(a / b);
}

/** Digits only — no thousand separator (never use toLocaleString for years) */
export function toFaDigits(n: number, width = 0): string {
  const s = String(Math.trunc(Math.abs(n))).padStart(width, "0");
  return s.replace(/\d/g, (x) => "۰۱۲۳۴۵۶۷۸۹"[Number(x)]!);
}

/** Gregorian Y-M-D → Jalali */
export function toJalali(gy: number, gm: number, gd: number): JalaliParts {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    div(gy2 + 3, 4) -
    div(gy2 + 99, 100) +
    div(gy2 + 399, 400) +
    gd +
    g_d_m[gm - 1];

  let jy = -1595 + 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;

  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }

  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

/** Jalali → Gregorian Y-M-D */
export function toGregorian(
  jy: number,
  jm: number,
  jd: number,
): { gy: number; gm: number; gd: number } {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    div(jy2, 33) * 8 +
    div((jy2 % 33) + 3, 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  let gy = 400 * div(days, 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * div(days, 1461);
  days %= 1461;

  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;
  const sal_a = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 1;
  for (; gm <= 12 && gd > sal_a[gm]; gm++) {
    gd -= sal_a[gm];
  }
  return { gy, gm, gd };
}

export function isJalaliLeap(jy: number): boolean {
  const r = (jy - (jy > 0 ? 474 : 473)) % 2820;
  return ((r + 474 + 38) * 682) % 2816 < 682;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeap(jy) ? 30 : 29;
}

/** Local wall-clock calendar day → Jalali */
export function dateToJalali(date: Date): JalaliParts {
  return toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/**
 * Jalali day → ISO at **local** midnight.
 * Clamped so start is never in the future (backend window checks).
 */
export function jalaliToIsoStart(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  const d = new Date(gy, gm - 1, gd, 0, 0, 0, 0);
  const now = Date.now();
  if (d.getTime() > now) {
    return new Date(now).toISOString();
  }
  return d.toISOString();
}

/** Jalali day → ISO at **local** end of day */
export function jalaliToIsoEnd(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  const d = new Date(gy, gm - 1, gd, 23, 59, 59, 999);
  return d.toISOString();
}

export function isoToJalaliParts(
  iso: string | null | undefined,
): JalaliParts | null {
  if (!iso?.trim()) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return dateToJalali(d);
}

/** ISO → display «۱۴۰۵/۱۰/۰۸» — no comma */
export function formatJalaliFa(iso: string | null | undefined): string {
  const parts = isoToJalaliParts(iso);
  if (!parts) return "";
  const { jy, jm, jd } = parts;
  return `${toFaDigits(jy)}/${toFaDigits(jm, 2)}/${toFaDigits(jd, 2)}`;
}

export function currentJalaliYear(): number {
  return dateToJalali(new Date()).jy;
}

export function todayIsoStart(): string {
  const { jy, jm, jd } = dateToJalali(new Date());
  return jalaliToIsoStart(jy, jm, jd);
}

export function todayIsoEnd(): string {
  const { jy, jm, jd } = dateToJalali(new Date());
  return jalaliToIsoEnd(jy, jm, jd);
}
