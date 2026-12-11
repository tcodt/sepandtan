"use client";

import { cn } from "@/lib/utils";

type SettingsRowProps = {
  label: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
};

export function SettingsRow({
  label,
  description,
  children,
  className,
  disabled,
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-3.5 sm:gap-4 sm:px-5",
        disabled && "opacity-50",
        className,
      )}
    >
      <div className="min-w-0 flex-1 text-start">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
