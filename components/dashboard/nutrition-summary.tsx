"use client";

/**
 * Nutrition summary — GET /log/date/{date} (real), not lib/api/logs
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { Apple, ChevronLeft, Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/common/empty-state";
import { useUserPlan } from "@/hooks/use-user-plan";
import { useLogByDate } from "@/features/logs/hooks";
import { cn } from "@/lib/utils";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function NutritionSummary() {
  const { isLoading: planLoading, hasPlan, plan } = useUserPlan();
  const logQ = useLogByDate(todayIso());

  const log = logQ.data ?? null;
  const planned = Math.max(0, log?.plannedMeals ?? 0);
  const done = Math.max(0, log?.doneMeals ?? 0);
  const progress = planned > 0 ? Math.min(100, (done / planned) * 100) : 0;
  const calories = log?.caloriesConsumed;

  if (planLoading || logQ.isLoading) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent className="flex items-center justify-center py-10">
          <Loader2 className="size-5 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!hasPlan) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <EmptyState
              icon={<Apple className="size-5" />}
              title="رژیمی برای امروز نیست"
              description="با داشتن برنامه فعال، وضعیت وعده‌ها اینجا دیده می‌شود."
              actionLabel="مشاهده برنامه‌ها"
              actionHref="/plans"
              className="py-6"
            />
          </motion.div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10">
            <Apple className="size-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base">تغذیه امروز</CardTitle>
            <p className="text-xs text-muted-foreground">
              {done.toLocaleString("fa-IR")} از{" "}
              {planned.toLocaleString("fa-IR")} وعده
            </p>
          </div>
        </div>
        <Button asChild variant="ghost" size="sm" className="gap-1 rounded-xl">
          <Link
            href={plan?.id ? `/plans/${encodeURIComponent(plan.id)}` : "/plans"}
          >
            جزئیات
            <ChevronLeft className="size-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        <Progress value={progress} className="h-2" />

        {calories != null ? (
          <p className="text-sm text-muted-foreground">
            کالری ثبت‌شده:{" "}
            <span className="font-medium tabular-nums text-foreground">
              {Number(calories).toLocaleString("fa-IR")}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            هنوز وعده‌ای برای امروز ثبت نشده است.
          </p>
        )}

        {planned > 0 ? (
          <ul className="space-y-1.5">
            {Array.from({ length: planned }).map((_, i) => {
              const eaten = i < done;
              return (
                <li
                  key={i}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2 text-sm",
                    eaten
                      ? "border-primary/30 bg-primary/5 text-primary"
                      : "border-border bg-background text-muted-foreground",
                  )}
                >
                  <span>وعده {(i + 1).toLocaleString("fa-IR")}</span>
                  <span className="text-xs">
                    {eaten ? "انجام شد" : "باقی‌مانده"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
