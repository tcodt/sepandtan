"use client";

/**
 * Today's exercises from GET /user-plan/my/current + /user-plan/{id}/workout
 */

import Link from "next/link";
import { Circle, Play, Loader2, Dumbbell } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useCurrentUserPlan,
  useUserPlanWorkout,
} from "@/features/user-plan/hooks";
import { cn } from "@/lib/utils";

type TodayExercise = {
  id: string;
  name: string;
  setsLabel: string;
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

function extractExercises(data: unknown): TodayExercise[] {
  const root = asRecord(data) ?? {};
  const phase = asRecord(root.phase) ?? asRecord(root.data) ?? root;
  const days =
    asArray(phase.days).length > 0
      ? asArray(phase.days)
      : asArray(root.days).length > 0
        ? asArray(root.days)
        : asArray((asRecord(phase.week) ?? {}).days);

  if (days.length === 0) return [];

  // Prefer current weekday if present, else first day with exercises
  const weekday = ((new Date().getDay() + 6) % 7) + 1; // Mon=1 … Sun=7
  const day =
    days.find((d) => asNumber(asRecord(d)?.weekday) === weekday) ??
    days.find((d) => {
      const r = asRecord(d) ?? {};
      return asArray(r.exercises).length > 0 || asArray(r.items).length > 0;
    }) ??
    days[0];

  const dayRec = asRecord(day) ?? {};
  const items = asArray(dayRec.exercises).length
    ? asArray(dayRec.exercises)
    : asArray(dayRec.items);

  return items
    .map((raw, i) => {
      const ex = asRecord(raw) ?? {};
      const nested = asRecord(ex.exercise);
      const name =
        asString(ex.title) ||
        asString(ex.name) ||
        asString(nested?.title) ||
        asString(nested?.name) ||
        `حرکت ${(i + 1).toLocaleString("fa-IR")}`;
      const sets = asNumber(ex.sets);
      const reps = asString(ex.reps) ?? asNumber(ex.reps);
      const rest = asNumber(ex.restSeconds);
      const parts: string[] = [];
      if (sets != null) parts.push(`${sets.toLocaleString("fa-IR")} ست`);
      if (reps != null) parts.push(String(reps));
      if (rest != null) parts.push(`استراحت ${rest.toLocaleString("fa-IR")}ث`);
      return {
        id: asString(ex.id) ?? `ex-${i}`,
        name,
        setsLabel: parts.join(" · ") || "—",
      };
    })
    .filter(Boolean);
}

export function TodayPlan() {
  const currentQ = useCurrentUserPlan(true);
  const planId = currentQ.data?.id;
  const workoutQ = useUserPlanWorkout(
    planId,
    Boolean(planId) && currentQ.data?.hasWorkout !== false,
  );

  const loading = currentQ.isLoading || (Boolean(planId) && workoutQ.isLoading);
  const exercises = extractExercises(workoutQ.data);

  if (loading) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
        </CardContent>
      </Card>
    );
  }

  if (!planId) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">برنامه امروز</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            برنامه فعالی ندارید. از مربیان درخواست بدهید یا اشتراک تهیه کنید.
          </p>
          <Button asChild size="sm" className="rounded-xl">
            <Link href="/coaches">مشاهده مربیان</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (exercises.length === 0) {
    return (
      <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">برنامه امروز</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Dumbbell className="size-4" aria-hidden />
            برای امروز حرکتی ثبت نشده است.
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href={`/plans/${encodeURIComponent(planId)}`}>
              مشاهده کل برنامه
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base sm:text-lg">برنامه امروز</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            {exercises.length.toLocaleString("fa-IR")} حرکت در برنامه
          </p>
        </div>
        <Button asChild size="sm" className="gap-1.5 rounded-xl">
          <Link href={`/plans/${encodeURIComponent(planId)}`}>
            <Play className="size-3.5" />
            مشاهده برنامه
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {exercises.map((item) => (
          <div
            key={item.id}
            className={cn(
              "flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors",
            )}
          >
            <Circle className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {item.name}
              </p>
              <p className="text-xs text-muted-foreground">{item.setsLabel}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
