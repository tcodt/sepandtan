"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/* -------------------------------------------------------------------------- */
/* Jalali Calendar & Formatting Utilities                                     */
/* -------------------------------------------------------------------------- */

export interface JalaliDate {
  jy: number;
  jm: number; // 1..12
  jd: number; // 1..29/30/31
}

export interface JalaliDateTime extends JalaliDate {
  hour: number; // 0..23
  minute: number; // 0..59
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

const JALALI_MONTHS = [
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

const JALALI_WEEKDAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"] as const;
const JALALI_WEEKDAYS_FULL = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.min(59, Math.trunc(n)))).padStart(2, "0");
}

export function toJalali(gy: number, gm: number, gd: number): JalaliDate {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    (g_d_m[gm - 1] ?? 0);

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }

  return { jy, jm, jd };
}

export function toGregorian(
  jy: number,
  jm: number,
  jd: number,
): { gy: number; gm: number; gd: number } {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    Math.floor(jy2 / 33) * 8 +
    Math.floor(((jy2 % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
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

  let gm = 0;
  for (gm = 1; gm <= 12 && gd > (sal_a[gm] ?? 30); gm++) {
    gd -= sal_a[gm] ?? 30;
  }

  return { gy, gm, gd };
}

export function isJalaliLeapYear(jy: number): boolean {
  const rem = (jy + 1595) % 33;
  return (
    rem === 1 ||
    rem === 5 ||
    rem === 9 ||
    rem === 13 ||
    rem === 17 ||
    rem === 22 ||
    rem === 26 ||
    rem === 30
  );
}

export function getJalaliMonthDays(jy: number, jm: number): number {
  if (jm >= 1 && jm <= 6) return 31;
  if (jm >= 7 && jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function getJalaliWeekdayIndex(
  jy: number,
  jm: number,
  jd: number,
): number {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  const jsDay = new Date(gy, gm - 1, gd).getDay();
  return (jsDay + 1) % 7;
}

export function dateToJalaliDateTime(date: Date): JalaliDateTime {
  const j = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return {
    ...j,
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

export function jalaliDateTimeToDate(jdt: JalaliDateTime): Date {
  const maxDay = getJalaliMonthDays(jdt.jy, jdt.jm);
  const safeDay = Math.min(jdt.jd, maxDay);
  const { gy, gm, gd } = toGregorian(jdt.jy, jdt.jm, safeDay);
  return new Date(gy, gm - 1, gd, jdt.hour, jdt.minute, 0, 0);
}

export function parseLocalDateTimeString(value?: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const d = new Date(year, month - 1, day, hour, minute, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatLocalDateTimeString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatPersianDateTimeSummary(date: Date): string {
  const jdt = dateToJalaliDateTime(date);
  const weekday =
    JALALI_WEEKDAYS_FULL[getJalaliWeekdayIndex(jdt.jy, jdt.jm, jdt.jd)];
  const monthName = JALALI_MONTHS[jdt.jm - 1] ?? "";
  const datePart = `${weekday} ${toPersianDigits(jdt.jd)} ${monthName} ${toPersianDigits(jdt.jy)}`;
  const timePart = `${toPersianDigits(pad2(jdt.hour))}:${toPersianDigits(pad2(jdt.minute))}`;
  return `${datePart} — ${timePart}`;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

interface PersianDateTimePickerProps {
  id?: string;
  value?: string;
  onChange: (localValue: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  placeholder?: string;
  minuteStep?: number;
  className?: string;
}

export function PersianDateTimePicker({
  id,
  value,
  onChange,
  disabled = false,
  hasError = false,
  placeholder = "انتخاب تاریخ و ساعت شمسی…",
  minuteStep = 5,
  className,
}: PersianDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseLocalDateTimeString(value), [value]);
  const todayJalali = useMemo(() => {
    const now = new Date();
    return toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }, []);

  const activeJdt: JalaliDateTime = useMemo(() => {
    if (selectedDate) return dateToJalaliDateTime(selectedDate);
    return {
      ...todayJalali,
      hour: 9,
      minute: 0,
    };
  }, [selectedDate, todayJalali]);

  const [viewYear, setViewYear] = useState<number>(activeJdt.jy);
  const [viewMonth, setViewMonth] = useState<number>(activeJdt.jm);
  const [draft, setDraft] = useState<JalaliDateTime>(activeJdt);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(activeJdt);
      setViewYear(activeJdt.jy);
      setViewMonth(activeJdt.jm);
    }
  }, [open, activeJdt]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const commitDraft = (nextDraft: JalaliDateTime) => {
    setDraft(nextDraft);
    const asDate = jalaliDateTimeToDate(nextDraft);
    onChange(formatLocalDateTimeString(asDate));
  };

  const handleSelectDay = (day: number) => {
    commitDraft({
      ...draft,
      jy: viewYear,
      jm: viewMonth,
      jd: day,
    });
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const adjustHour = (delta: number) => {
    const nextHour = (draft.hour + delta + 24) % 24;
    commitDraft({ ...draft, hour: nextHour });
  };

  const adjustMinute = (delta: number) => {
    const step = Math.max(1, minuteStep);
    const nextMinute = (draft.minute + delta * step + 60) % 60;
    commitDraft({ ...draft, minute: nextMinute });
  };

  const applyPreset = (offsetDays: number) => {
    const base = new Date();
    base.setDate(base.getDate() + offsetDays);
    const jdt = dateToJalaliDateTime(base);
    setViewYear(jdt.jy);
    setViewMonth(jdt.jm);
    commitDraft(jdt);
  };

  const calendarCells = useMemo(() => {
    const daysInMonth = getJalaliMonthDays(viewYear, viewMonth);
    const firstWeekday = getJalaliWeekdayIndex(viewYear, viewMonth, 1);

    const cells: Array<{
      key: string;
      day: number | null;
      isToday: boolean;
      isSelected: boolean;
      isFriday: boolean;
    }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({
        key: `empty-${i}`,
        day: null,
        isToday: false,
        isSelected: false,
        isFriday: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const weekday = getJalaliWeekdayIndex(viewYear, viewMonth, d);
      const isToday =
        viewYear === todayJalali.jy &&
        viewMonth === todayJalali.jm &&
        d === todayJalali.jd;
      const isSelected =
        Boolean(selectedDate) &&
        viewYear === draft.jy &&
        viewMonth === draft.jm &&
        d === draft.jd;

      cells.push({
        key: `${viewYear}-${viewMonth}-${d}`,
        day: d,
        isToday,
        isSelected,
        isFriday: weekday === 6,
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayJalali, selectedDate, draft]);

  const yearOptions = useMemo(() => {
    const center = viewYear || todayJalali.jy;
    const list: number[] = [];
    for (let y = center - 3; y <= center + 5; y++) {
      list.push(y);
    }
    return list;
  }, [viewYear, todayJalali.jy]);

  const hourOptions = useMemo(
    () => Array.from({ length: 24 }, (_, h) => h),
    [],
  );

  const minuteOptions = useMemo(() => {
    const step = Math.max(1, minuteStep);
    const list: number[] = [];
    for (let m = 0; m < 60; m += step) {
      list.push(m);
    }
    if (!list.includes(draft.minute)) {
      list.push(draft.minute);
      list.sort((a, b) => a - b);
    }
    return list;
  }, [minuteStep, draft.minute]);

  return (
    <div
      ref={containerRef}
      dir="rtl"
      className={cn("relative w-full min-w-0", className)}
    >
      {/* Trigger Button */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-md border bg-background px-3 py-2 text-start text-xs transition-all duration-150 sm:text-sm",
          "hover:border-foreground/30 hover:bg-muted/30 active:scale-[0.995]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50",
          hasError
            ? "border-destructive ring-1 ring-destructive/30"
            : "border-input",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <CalendarIcon
            className="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          {selectedDate ? (
            <span className="truncate font-medium text-foreground">
              {formatPersianDateTimeSummary(selectedDate)}
            </span>
          ) : (
            <span className="truncate text-muted-foreground">
              {placeholder}
            </span>
          )}
        </span>

        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180 text-foreground",
          )}
          aria-hidden="true"
        />
      </button>

      {/* Responsive Inline/Expanded Picker Panel (never clipped by dialog overflow) */}
      {open && (
        <div
          role="dialog"
          aria-label="انتخابگر تاریخ و ساعت شمسی"
          className={cn(
            "mt-2 w-full min-w-0 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg ring-1 ring-black/5 dark:ring-white/10 sm:p-3.5",
            "animate-in fade-in-0 duration-150 motion-reduce:animate-none",
          )}
        >
          {/* Quick Presets */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5 border-b border-border/70 pb-2.5">
            <button
              type="button"
              onClick={() => applyPreset(0)}
              className="rounded-md bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              اکنون
            </button>
            <button
              type="button"
              onClick={() => applyPreset(1)}
              className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              فردا
            </button>
            <button
              type="button"
              onClick={() => applyPreset(7)}
              className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              +۱ هفته
            </button>
            <button
              type="button"
              onClick={() => applyPreset(30)}
              className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              +۱ ماه
            </button>
          </div>

          {/* Month & Year Navigation */}
          <div className="mb-2.5 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="ماه قبل"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <select
                aria-label="انتخاب ماه"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="h-8 min-w-0 flex-1 cursor-pointer rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
              >
                {JALALI_MONTHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label="انتخاب سال"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="h-8 w-20 shrink-0 cursor-pointer rounded-lg border border-border bg-background px-2 text-center text-xs font-semibold text-foreground tabular-nums transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="ماه بعد"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mb-1 grid grid-cols-7 gap-1 text-center">
            {JALALI_WEEKDAYS_SHORT.map((dayLabel, idx) => (
              <div
                key={dayLabel}
                className={cn(
                  "py-1 text-[11px] font-medium",
                  idx === 6
                    ? "text-rose-500 dark:text-rose-400"
                    : "text-muted-foreground",
                )}
              >
                {dayLabel}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              if (!cell.day) {
                return <div key={cell.key} className="h-8 w-full sm:h-9" />;
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handleSelectDay(cell.day!)}
                  aria-pressed={cell.isSelected}
                  className={cn(
                    "relative flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-all duration-150 active:scale-95 sm:h-9 sm:text-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    cell.isSelected
                      ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                      : cell.isFriday
                        ? "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        : "text-foreground hover:bg-muted",
                    cell.isToday &&
                      !cell.isSelected &&
                      "font-semibold text-primary ring-1 ring-inset ring-primary/60",
                  )}
                >
                  {toPersianDigits(cell.day)}
                </button>
              );
            })}
          </div>

          {/* Responsive Time Picker Section */}
          <div className="mt-3 space-y-2.5 border-t border-border/70 pt-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Clock
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                <span>ساعت و دقیقه</span>
              </div>

              {/* Quick Hour Pills */}
              <div className="flex flex-wrap items-center gap-1">
                {[0, 9, 12, 18, 23].map((presetHour) => (
                  <button
                    key={presetHour}
                    type="button"
                    onClick={() => commitDraft({ ...draft, hour: presetHour })}
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      draft.hour === presetHour
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {toPersianDigits(pad2(presetHour))}:۰۰
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-lg border border-border/70 bg-muted/25 p-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              {/* Hour Selector + Stepper */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] text-muted-foreground sm:hidden">
                  ساعت
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustHour(-1)}
                    aria-label="کاهش ساعت"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-bold transition-colors hover:bg-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    −
                  </button>
                  <select
                    aria-label="انتخاب ساعت"
                    value={draft.hour}
                    onChange={(e) =>
                      commitDraft({ ...draft, hour: Number(e.target.value) })
                    }
                    className="h-8 w-14 cursor-pointer rounded-md border border-border bg-background px-1 text-center text-xs font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {hourOptions.map((h) => (
                      <option key={h} value={h}>
                        {toPersianDigits(pad2(h))}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => adjustHour(1)}
                    aria-label="افزایش ساعت"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-bold transition-colors hover:bg-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    +
                  </button>
                </div>
              </div>

              <span className="hidden text-center text-base font-bold text-muted-foreground sm:block">
                :
              </span>

              {/* Minute Selector + Stepper */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] text-muted-foreground sm:hidden">
                  دقیقه
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustMinute(-1)}
                    aria-label="کاهش دقیقه"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-bold transition-colors hover:bg-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    −
                  </button>
                  <select
                    aria-label="انتخاب دقیقه"
                    value={draft.minute}
                    onChange={(e) =>
                      commitDraft({ ...draft, minute: Number(e.target.value) })
                    }
                    className="h-8 w-14 cursor-pointer rounded-md border border-border bg-background px-1 text-center text-xs font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {minuteOptions.map((m) => (
                      <option key={m} value={m}>
                        {toPersianDigits(pad2(m))}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => adjustMinute(1)}
                    aria-label="افزایش دقیقه"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-bold transition-colors hover:bg-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Action */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
            <button
              type="button"
              onClick={() => applyPreset(0)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>زمان حال</span>
            </button>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                commitDraft(draft);
                setOpen(false);
              }}
              className="h-8 px-3.5 text-xs active:scale-[0.98]"
            >
              تایید
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
