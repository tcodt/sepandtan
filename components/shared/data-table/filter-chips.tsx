"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterChipOption<T extends string = string> = {
  id: T;
  label: string;
  count?: number;
};

type Props<T extends string = string> = {
  options: FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "xs";
};

export function FilterChips<T extends string = string>({
  options,
  value,
  onChange,
  className,
  size = "sm",
}: Props<T>) {
  return (
    <div
      dir="rtl"
      className={cn(
        "-mx-1 flex flex-wrap items-center gap-1.5 px-1",
        className,
      )}
      role="group"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <Button
            key={opt.id}
            type="button"
            size="sm"
            variant={active ? "default" : "outline"}
            className={cn(
              size === "xs" ? "h-7 px-2.5 text-[11px]" : "h-8 text-xs",
            )}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
          >
            {opt.label}
            {typeof opt.count === "number" ? (
              <span className="ms-1 tabular-nums opacity-70">
                {opt.count.toLocaleString("fa-IR")}
              </span>
            ) : null}
          </Button>
        );
      })}
    </div>
  );
}
