"use client";

/**
 * Compatibility adapter: features/logs (GET /log/dashboard)
 * → legacy weights/workouts/nutritions shapes for existing dashboard charts.
 *
 * Prefer importing useDashboardLogs from @/features/logs/hooks in new code.
 */

import { useMemo } from "react";
import { useDashboardLogs as useRealDashboardLogs } from "@/features/logs/hooks";
import type { WeightLog, WorkoutLog, NutritionLog } from "@/lib/types/plan";
import type { UserLogSummary } from "@/features/logs/types";

function mapWeight(log: UserLogSummary): WeightLog | null {
  if (log.weightKg == null) return null;
  return {
    id: `w-${log.id}`,
    userId: "",
    weight: log.weightKg,
    date: log.date,
    note: undefined,
  };
}

function mapWorkout(log: UserLogSummary): WorkoutLog {
  const planned = Math.max(0, log.plannedExercises || 0);
  const done = Math.max(0, log.doneExercises || 0);
  const exercises = Array.from({ length: Math.max(planned, done) }, (_, i) => ({
    exerciseId: `ex-${log.id}-${i}`,
    completed: i < done,
    completedSets: i < done ? 1 : 0,
  }));

  return {
    id: log.id,
    userId: "",
    planId: log.userPlanId ?? "",
    dayNumber: 1,
    date: log.date,
    exercises,
  };
}

function mapNutrition(log: UserLogSummary): NutritionLog {
  const planned = Math.max(0, log.plannedMeals || 0);
  const done = Math.max(0, log.doneMeals || 0);
  const meals = Array.from({ length: Math.max(planned, done, 1) }, (_, i) => ({
    mealId: `meal-${log.id}-${i}`,
    status: (i < done ? "eaten" : "pending") as
      | "pending"
      | "eaten"
      | "skipped"
      | "replaced",
  }));
  return {
    id: `n-${log.id}`,
    userId: "",
    planId: log.userPlanId ?? "",
    date: log.date,
    meals,
  };
}

export function useDashboardLogs(refreshKey = 0) {
  const q = useRealDashboardLogs(true);

  // refreshKey kept for API compatibility with dashboard-shell
  void refreshKey;

  const weights = useMemo(() => {
    const list = (q.data ?? [])
      .map(mapWeight)
      .filter((x): x is WeightLog => x !== null)
      .sort((a, b) => a.date.localeCompare(b.date));
    return list;
  }, [q.data]);

  const workouts = useMemo(() => {
    return (q.data ?? [])
      .filter((l) => l.plannedExercises > 0 || l.doneExercises > 0)
      .map(mapWorkout)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [q.data]);

  const nutritions = useMemo(() => {
    return (q.data ?? [])
      .filter(
        (l) =>
          l.plannedMeals > 0 || l.doneMeals > 0 || l.caloriesConsumed != null,
      )
      .map(mapNutrition)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [q.data]);

  return {
    weights,
    workouts,
    nutritions,
    isLoading: q.isLoading,
    error: q.error
      ? q.error instanceof Error
        ? q.error.message
        : "خطا در بارگذاری فعالیت‌ها"
      : null,
    refresh: async () => {
      await q.refetch();
    },
  };
}
