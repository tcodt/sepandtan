// lib/price.ts

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Convert any Persian/Arabic digits in a string to Latin digits */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Convert Latin digits to Persian digits for display */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Strip everything except digits, parse to number (0 if invalid) */
export function parsePrice(value: string): number {
  const digits = toLatinDigits(value).replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

/** Format a number with thousand separators (Latin digits, for input value) */
export function formatPriceInput(value: number | string): string {
  const n = typeof value === "string" ? parsePrice(value) : value;
  if (!n) return "";
  return n.toLocaleString("en-US"); // "1,250,000"
}

/** Format a number for display in Persian (with separators + Persian digits) */
export function formatPriceFa(value: number): string {
  return toPersianDigits(value.toLocaleString("en-US"));
}

/**
 * Persian number-to-words (تومان). Handles up to billions.
 * e.g. 1250000 -> "یک میلیون و دویست و پنجاه هزار"
 */
const ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const TEENS = [
  "ده",
  "یازده",
  "دوازده",
  "سیزده",
  "چهارده",
  "پانزده",
  "شانزده",
  "هفده",
  "هجده",
  "نوزده",
];
const TENS = [
  "",
  "",
  "بیست",
  "سی",
  "چهل",
  "پنجاه",
  "شصت",
  "هفتاد",
  "هشتاد",
  "نود",
];
const HUNDREDS = [
  "",
  "صد",
  "دویست",
  "سیصد",
  "چهارصد",
  "پانصد",
  "ششصد",
  "هفتصد",
  "هشتصد",
  "نهصد",
];
const SCALES = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];

function threeDigitsToWords(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 10 && rest < 20) {
    parts.push(TEENS[rest - 10]);
  } else {
    const t = Math.floor(rest / 10);
    const o = rest % 10;
    if (t) parts.push(TENS[t]);
    if (o) parts.push(ONES[o]);
  }
  return parts.join(" و ");
}

export function numberToPersianWords(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "";
  const n = Math.floor(num);
  if (n === 0) return "صفر";

  const groups: number[] = [];
  let rest = n;
  while (rest > 0) {
    groups.push(rest % 1000);
    rest = Math.floor(rest / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    const words = threeDigitsToWords(g);
    const scale = SCALES[i];
    parts.push(scale ? `${words} ${scale}` : words);
  }
  return parts.join(" و ");
}

/** Full label: "یک میلیون و دویست و پنجاه هزار تومان" */
export function priceToWordsFa(value: number): string {
  const words = numberToPersianWords(value);
  return words ? `${words} تومان` : "";
}
