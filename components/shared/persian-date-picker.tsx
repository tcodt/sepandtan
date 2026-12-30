"use client";

/**
 * Persian (Jalali) DatePicker — Shadcn Select only (no native date)
 * «امروز» = local calendar day. Display digits without thousand separators.
 */

import { useMemo } from "react";
import { CalendarDays, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  currentJalaliYear,
  dateToJalali,
  formatJalaliFa,
  isoToJalaliParts,
  jalaliMonthLength,
  jalaliMonthName,
  jalaliMonthOptions,
  jalaliToIsoEnd,
  jalaliToIsoStart,
  toFaDigits,
  type JalaliParts,
} from "@/lib/jalali";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: string | null | undefined;
  onChange: (iso: string | null) => void;
  mode?: "start" | "end";
  disabled?: boolean;
  allowClear?: boolean;
  showToday?: boolean;
  hint?: string;
  className?: string;
  yearFrom?: number;
  yearTo?: number;
};

function todayParts(): JalaliParts {
  return dateToJalali(new Date());
}

export function PersianDatePicker({
  label,
  value,
  onChange,
  mode = "start",
  disabled,
  allowClear = true,
  showToday = true,
  hint,
  className,
  yearFrom,
  yearTo,
}: Props) {
  const hasValue = Boolean(value?.trim());
  const parts = isoToJalaliParts(value);
  // Always recompute «today» on render so it stays correct across midnight
  const today = todayParts();
  const nowY = currentJalaliYear();
  const yFrom = yearFrom ?? nowY - 2;
  const yTo = yearTo ?? nowY + 5;

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = yFrom; y <= yTo; y++) list.push(y);
    return list;
  }, [yFrom, yTo]);

  const months = useMemo(() => jalaliMonthOptions(), []);

  const jy = parts?.jy ?? today.jy;
  const jm = parts?.jm ?? today.jm;
  const jd = parts?.jd ?? today.jd;

  const dayCount = jalaliMonthLength(jy, jm);
  const days = Array.from({ length: dayCount }, (_, index) => index + 1);

  const safeJd = Math.min(jd, dayCount);

  const toIso = (nextJy: number, nextJm: number, nextJd: number) => {
    const len = jalaliMonthLength(nextJy, nextJm);
    const day = Math.min(Math.max(1, nextJd), len);
    return mode === "end"
      ? jalaliToIsoEnd(nextJy, nextJm, day)
      : jalaliToIsoStart(nextJy, nextJm, day);
  };

  const commit = (nextJy: number, nextJm: number, nextJd: number) => {
    onChange(toIso(nextJy, nextJm, nextJd));
  };

  const setToday = () => {
    const t = todayParts();
    commit(t.jy, t.jm, t.jd);
  };

  const display = hasValue ? formatJalaliFa(value) : "تاریخی انتخاب نشده";

  const summary =
    hasValue && parts
      ? `${toFaDigits(parts.jd)} ${jalaliMonthName(parts.jm)} ${toFaDigits(parts.jy)}`
      : null;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm">{label}</Label>
        <div className="flex shrink-0 items-center gap-1">
          {showToday ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 rounded-lg px-2 text-xs"
              disabled={disabled}
              onClick={setToday}
            >
              <CalendarDays className="size-3.5" aria-hidden />
              امروز
            </Button>
          ) : null}
          {allowClear && hasValue ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground"
              disabled={disabled}
              onClick={() => onChange(null)}
            >
              <X className="size-3.5" />
              پاک کردن
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className={cn(
          "rounded-lg border px-3 py-2 text-center",
          hasValue
            ? "border-border/50 bg-muted/20 text-foreground"
            : "border-dashed border-border/60 bg-muted/10 text-muted-foreground",
        )}
      >
        <p className="text-sm font-medium tabular-nums" dir="ltr">
          {display}
        </p>
        {summary ? (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{summary}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        <Select
          value={String(jy)}
          onValueChange={(v) => commit(Number(v), jm, safeJd)}
          disabled={disabled}
        >
          <SelectTrigger
            className="h-11 rounded-xl px-2 text-xs sm:text-sm"
            aria-label="سال شمسی"
          >
            <SelectValue placeholder="سال" />
          </SelectTrigger>
          <SelectContent dir="rtl" className="max-h-56">
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {/* no toLocaleString — avoids ۱٬۴۰۵ */}
                {toFaDigits(y)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={String(jm)}
          onValueChange={(v) => commit(jy, Number(v), safeJd)}
          disabled={disabled}
        >
          <SelectTrigger
            className="h-11 rounded-xl px-2 text-xs sm:text-sm"
            aria-label="ماه شمسی"
          >
            <SelectValue placeholder="ماه" />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {months.map((m) => (
              <SelectItem key={m.value} value={String(m.value)}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={String(safeJd)}
          onValueChange={(v) => commit(jy, jm, Number(v))}
          disabled={disabled}
        >
          <SelectTrigger
            className="h-11 rounded-xl px-2 text-xs sm:text-sm"
            aria-label="روز شمسی"
          >
            <SelectValue placeholder="روز" />
          </SelectTrigger>
          <SelectContent dir="rtl" className="max-h-56">
            {days.map((d) => (
              <SelectItem key={d} value={String(d)}>
                {toFaDigits(d)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          دکمه «امروز» تاریخ امروز را ثبت می‌کند.
        </p>
      )}
    </div>
  );
}
