"use client";

/**
 * Active training plan for dashboard widgets.
 * Source: GET /user-plan/my/current (not lib/api/plans / plan-store).
 */

import { useMemo } from "react";
import { useUserStore } from "@/lib/store/user-store";
import {
  useCurrentUserPlan,
  useUserPlanWorkout,
} from "@/features/user-plan/hooks";
import type { CurrentUserPlan } from "@/features/user-plan/types";

export type DashboardPlanDay = {
  dayNumber: number;
  title: string;
  exercises: Array<{
    id: string;
    name: string;
    sets?: number | null;
    reps?: string | number | null;
  }>;
};

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function asNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v))) {
    return Number(v);
  }
  return null;
}

function pickTodayDay(data: unknown): DashboardPlanDay | null {
  const root = asRecord(data) ?? {};
  const phase = asRecord(root.phase) ?? asRecord(root.data) ?? root;
  const days =
    asArray(phase.days).length > 0
      ? asArray(phase.days)
      : asArray(root.days).length > 0
        ? asArray(root.days)
        : asArray((asRecord(phase.week) ?? {}).days);

  if (!days.length) return null;

  const weekday = ((new Date().getDay() + 6) % 7) + 1;
  const raw =
    days.find((d) => asNumber(asRecord(d)?.weekday) === weekday) ?? days[0];
  const day = asRecord(raw) ?? {};
  const items = asArray(day.exercises).length
    ? asArray(day.exercises)
    : asArray(day.items);

  const exercises = items.map((exRaw, i) => {
    const ex = asRecord(exRaw) ?? {};
    const nested = asRecord(ex.exercise);
    return {
      id: asString(ex.id) ?? `ex-${i}`,
      name:
        asString(ex.title) ||
        asString(ex.name) ||
        asString(nested?.title) ||
        `حرکت ${(i + 1).toLocaleString("fa-IR")}`,
      sets: asNumber(ex.sets),
      reps: asString(ex.reps) ?? asNumber(ex.reps),
    };
  });

  return {
    dayNumber: asNumber(day.weekday) ?? weekday,
    title:
      asString(day.title) ||
      asString(day.name) ||
      `روز ${weekday.toLocaleString("fa-IR")}`,
    exercises,
  };
}

/** Legacy-ish plan object for cards that still read source/coachId/title */
function toLegacyPlanShape(current: CurrentUserPlan) {
  return {
    id: current.id,
    title: current.title,
    source:
      current.source === "COACH"
        ? "coach"
        : current.source === "AI"
          ? "ai"
          : "site",
    coachId: current.coach?.id ?? null,
    coachName: current.coach?.name ?? null,
    status: current.status.toLowerCase(),
    startDate: current.startDate,
    endDate: current.endDate,
    type: current.type,
  };
}

export function useUserPlan() {
  const user = useUserStore((s) => s.user);
  const onboardingDone =
    !!user &&
    (user.onboardingStatus === "completed" || !!user.onboardingCompleted);

  const currentQ = useCurrentUserPlan(Boolean(onboardingDone));
  const planId = currentQ.data?.id ?? null;
  const workoutQ = useUserPlanWorkout(
    planId,
    Boolean(onboardingDone && planId),
  );

  const plan = useMemo(
    () => (currentQ.data ? toLegacyPlanShape(currentQ.data) : null),
    [currentQ.data],
  );

  const todayDay = useMemo(() => pickTodayDay(workoutQ.data), [workoutQ.data]);

  const currentDayNumber =
    currentQ.data?.currentWeek != null
      ? Number(currentQ.data.currentWeek)
      : (todayDay?.dayNumber ?? 1);

  const isLoading =
    Boolean(onboardingDone) &&
    (currentQ.isLoading || (Boolean(planId) && workoutQ.isLoading));

  const error =
    currentQ.error instanceof Error
      ? currentQ.error.message
      : workoutQ.error instanceof Error
        ? workoutQ.error.message
        : null;

  const hasPlan = Boolean(plan && (todayDay || currentQ.data));
  const noPlan = onboardingDone && !currentQ.isLoading && !planId;

  return {
    user,
    plan,
    todayDay,
    currentDayNumber,
    isLoading,
    error,
    hasPlan,
    noPlan,
    hasPlanId: Boolean(planId),
    current: currentQ.data,
  };
}
