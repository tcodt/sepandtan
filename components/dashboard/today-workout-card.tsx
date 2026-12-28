"use client";

/**
 * Today workout list on dashboard — exercises from useUserPlan (real user-plan)
 */

import { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  ChevronLeft,
  Dumbbell,
  Loader2,
  Play,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/common/empty-state";
import { useUserPlan } from "@/hooks/use-user-plan";
import { useLogByDate } from "@/features/logs/hooks";
import { cn } from "@/lib/utils";

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function TodayWorkoutCard() {
  const {
    plan,
    todayDay,
    currentDayNumber,
    isLoading,
    hasPlan,
    noPlan,
    error,
  } = useUserPlan();

  const logQ = useLogByDate(todayIso());

  const completedCount = useMemo(() => {
    const planned = todayDay?.exercises?.length ?? 0;
    if (!planned) return 0;
    const log = logQ.data;
    if (!log) return 0;
    // Prefer doneExercises from real log; fallback to unCompleted list
    if (typeof log.doneExercises === "number") {
      return Math.min(planned, Math.max(0, log.doneExercises));
    }
    if (Array.isArray(log.unCompletedExerciseIds)) {
      const incomplete = new Set(log.unCompletedExerciseIds.map(String));
      return todayDay!.exercises.filter((ex) => !incomplete.has(String(ex.id)))
        .length;
    }
    return 0;
  }, [logQ.data, todayDay]);

  if (isLoading) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent className="flex items-center justify-center py-16">
          <Loader2 className="size-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (noPlan || error || !hasPlan || !todayDay) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <EmptyState
              icon={<Dumbbell className="size-5" />}
              title={
                noPlan ? "هنوز برنامه فعالی ندارید" : "برنامه امروز آماده نیست"
              }
              description={
                error
                  ? "بارگذاری برنامه با مشکل روبه‌رو شد."
                  : "با داشتن برنامه فعال، تمرین روزانه اینجا نمایش داده می‌شود."
              }
              actionLabel={noPlan ? "مشاهده برنامه‌ها" : "مشاهده مربیان"}
              actionHref={noPlan ? "/plans" : "/coaches"}
              className="py-8"
            />
          </motion.div>
        </CardContent>
      </Card>
    );
  }

  const exercises = todayDay.exercises;
  const total = exercises.length;
  const progress = total > 0 ? (completedCount / total) * 100 : 0;
  const allDone = total > 0 && completedCount === total;
  const planHref = plan?.id
    ? `/plans/${encodeURIComponent(plan.id)}`
    : "/plans";

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div>
          <CardTitle className="text-base sm:text-lg">برنامه امروز</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            روز {Number(currentDayNumber).toLocaleString("fa-IR")}
            {todayDay.title ? ` · ${todayDay.title}` : ""}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {completedCount.toLocaleString("fa-IR")} از{" "}
            {total.toLocaleString("fa-IR")} حرکت
          </p>
        </div>

        <Button asChild size="sm" className="shrink-0 gap-1.5 rounded-xl">
          <Link href={planHref}>
            <Play className="size-3.5" />
            {allDone ? "مشاهده" : "ادامه"}
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <Progress value={progress} className="h-2" />

        <div className="space-y-2">
          {exercises.map((item, index) => {
            const done = index < completedCount;
            const setsReps = [
              item.sets != null
                ? `${Number(item.sets).toLocaleString("fa-IR")} ست`
                : null,
              item.reps != null ? String(item.reps) : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3",
                  done
                    ? "border-primary/30 bg-primary/5"
                    : "border-border bg-background",
                )}
              >
                {done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-primary" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-sm font-medium",
                      done ? "text-primary" : "text-foreground",
                    )}
                  >
                    {item.name}
                  </p>
                  {setsReps ? (
                    <p className="text-xs text-muted-foreground">{setsReps}</p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <Button asChild variant="outline" className="w-full gap-2 rounded-xl">
          <Link href={planHref}>
            {allDone ? "مرور برنامه" : "مشاهده کامل برنامه"}
            <ChevronLeft className="size-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
