"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReportStats } from "@/features/admin/reports/types";
import { cn } from "@/lib/utils";

const CARDS: {
  key: keyof ReportStats;
  label: string;
  className: string;
}[] = [
  { key: "total", label: "کل", className: "text-foreground" },
  {
    key: "pending",
    label: "در انتظار",
    className: "text-amber-600 dark:text-amber-400",
  },
  {
    key: "resolved",
    label: "رسیدگی‌شده",
    className: "text-emerald-600 dark:text-emerald-400",
  },
  { key: "closed", label: "بسته", className: "text-muted-foreground" },
];

export function ReportStatsCards({
  stats,
  isLoading,
}: {
  stats?: ReportStats;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CARDS.map((c) => (
          <Card key={c.key} className="border-border/60">
            <CardContent className="space-y-2 p-3">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-6 w-10" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {CARDS.map((c) => (
        <Card key={c.key} className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[11px] text-muted-foreground">{c.label}</p>
            <p className={cn("text-xl font-bold tabular-nums", c.className)}>
              {(stats?.[c.key] ?? 0).toLocaleString("fa-IR")}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
