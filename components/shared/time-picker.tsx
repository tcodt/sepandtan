"use client";

/**
 * Custom time picker with Shadcn Select (never native <select> or type="time")
 * Value: HH:MM (24h)
 */

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

function parseHm(value: string): { h: number; m: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((value || "").trim());
  if (!m) return { h: 9, m: 0 };
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return { h, m: min };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

export function TimePicker({
  id,
  value,
  onChange,
  disabled,
  className,
  "aria-label": ariaLabel,
}: Props) {
  const { h, m } = parseHm(value);
  const minuteOption = MINUTES.reduce((best, cur) =>
    Math.abs(cur - m) < Math.abs(best - m) ? cur : best,
  );

  return (
    <div
      id={id}
      dir="ltr"
      className={cn("flex items-center gap-1.5", className)}
      aria-label={ariaLabel}
    >
      <Select
        value={String(h)}
        disabled={disabled}
        onValueChange={(v) =>
          onChange(`${pad(Number(v))}:${pad(minuteOption)}`)
        }
      >
        <SelectTrigger
          className="h-11 w-full min-w-0 flex-1 rounded-xl"
          size="default"
        >
          <SelectValue placeholder="ساعت" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-56">
          {HOURS.map((hour) => (
            <SelectItem key={hour} value={String(hour)}>
              {pad(hour)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span className="text-sm text-muted-foreground" aria-hidden>
        :
      </span>

      <Select
        value={String(minuteOption)}
        disabled={disabled}
        onValueChange={(v) => onChange(`${pad(h)}:${pad(Number(v))}`)}
      >
        <SelectTrigger
          className="h-11 w-full min-w-0 flex-1 rounded-xl"
          size="default"
        >
          <SelectValue placeholder="دقیقه" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-56">
          {MINUTES.map((min) => (
            <SelectItem key={min} value={String(min)}>
              {pad(min)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
