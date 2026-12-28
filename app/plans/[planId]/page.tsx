"use client";

/**
 * User plan detail — GET /user-plan/{id}/workout|diet + current metadata
 * No lib/api/plans or db.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight,
  AlertCircle,
  Dumbbell,
  Salad,
  Calendar,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/hooks/use-require-auth";
import {
  useCurrentUserPlan,
  useMyUserPlans,
  useUserPlanWorkout,
  useUserPlanDiet,
} from "@/features/user-plan/hooks";
import type {
  UserPlanListItem,
  UserPlanStatus,
} from "@/features/user-plan/types";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const STATUS_FA: Record<UserPlanStatus, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "تمام‌شده",
  CANCELLED: "لغو شده",
};

type Tab = "workout" | "diet";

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

/** Resilient view of PartEntity-like payloads */
function PartViewer({ data, kind }: { data: unknown; kind: Tab }) {
  const root = asRecord(data) ?? {};
  const phase = asRecord(root.phase) ?? asRecord(root.data) ?? root;
  const outline = asArray(root.outline);
  const days =
    asArray(phase.days) ||
    asArray(root.days) ||
    asArray((asRecord(phase.week) ?? {}).days);

  const summary = asRecord(root.summary);
  const status = asString(root.status);
  const currentWeek = asNumber(root.currentWeek);
  const durationWeeks = asNumber(root.durationWeeks);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {status ? (
          <Badge variant="outline" className="h-6 text-[10px]">
            {status}
          </Badge>
        ) : null}
        {currentWeek != null ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
            <Calendar className="size-3.5" />
            هفته جاری {currentWeek.toLocaleString("fa-IR")}
            {durationWeeks != null
              ? ` از ${durationWeeks.toLocaleString("fa-IR")}`
              : ""}
          </span>
        ) : null}
        {summary && asNumber(summary.exerciseCount) != null ? (
          <span className="rounded-lg bg-muted/50 px-2 py-1">
            {Number(summary.exerciseCount).toLocaleString("fa-IR")} حرکت
          </span>
        ) : null}
        {summary && asNumber(summary.mealCount) != null ? (
          <span className="rounded-lg bg-muted/50 px-2 py-1">
            {Number(summary.mealCount).toLocaleString("fa-IR")} وعده
          </span>
        ) : null}
      </div>

      {outline.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">فازها</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {outline.map((item, idx) => {
              const o = asRecord(item) ?? {};
              const title =
                asString(o.title) ?? `فاز ${(idx + 1).toLocaleString("fa-IR")}`;
              const start = asNumber(o.startWeek);
              const end = asNumber(o.endWeek);
              const isCurrent = Boolean(o.isCurrent);
              return (
                <li
                  key={idx}
                  className={cn(
                    "rounded-xl border border-border/60 px-3 py-2 text-sm",
                    isCurrent && "border-primary/40 bg-primary/5",
                  )}
                >
                  <p className="font-medium">{title}</p>
                  {start != null || end != null ? (
                    <p className="text-[11px] text-muted-foreground">
                      هفته {start?.toLocaleString("fa-IR") ?? "—"}
                      {end != null ? ` تا ${end.toLocaleString("fa-IR")}` : ""}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {days.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold">
            {kind === "workout" ? "روزهای تمرین" : "روزهای تغذیه"}
          </p>
          <ul className="space-y-2">
            {days.map((dayRaw, idx) => {
              const day = asRecord(dayRaw) ?? {};
              const title =
                asString(day.title) ||
                asString(day.name) ||
                `روز ${(asNumber(day.weekday) ?? idx + 1).toLocaleString("fa-IR")}`;
              const exercises = asArray(day.exercises).length
                ? asArray(day.exercises)
                : asArray(day.items);
              const meals = asArray(day.meals);
              return (
                <li
                  key={asString(day.id) ?? String(idx)}
                  className="rounded-2xl border border-border/60 bg-card p-3"
                >
                  <p className="mb-2 text-sm font-semibold">{title}</p>
                  {kind === "workout" && exercises.length > 0 ? (
                    <ul className="space-y-1.5">
                      {exercises.map((exRaw, i) => {
                        const ex = asRecord(exRaw) ?? {};
                        const name =
                          asString(ex.title) ||
                          asString(ex.name) ||
                          asString(asRecord(ex.exercise)?.title) ||
                          `حرکت ${(i + 1).toLocaleString("fa-IR")}`;
                        const sets = asNumber(ex.sets);
                        const reps = asString(ex.reps) ?? asNumber(ex.reps);
                        return (
                          <li
                            key={asString(ex.id) ?? String(i)}
                            className="flex items-center justify-between gap-2 rounded-lg bg-muted/30 px-2.5 py-1.5 text-xs"
                          >
                            <span className="min-w-0 truncate font-medium">
                              {name}
                            </span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">
                              {sets != null
                                ? `${sets.toLocaleString("fa-IR")} ست`
                                : ""}
                              {reps != null ? ` · ${reps}` : ""}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                  {kind === "diet" && meals.length > 0 ? (
                    <ul className="space-y-2">
                      {meals.map((mRaw, i) => {
                        const m = asRecord(mRaw) ?? {};
                        const type = asString(m.type) ?? "وعده";
                        const items = asArray(m.items);
                        return (
                          <li
                            key={asString(m.id) ?? String(i)}
                            className="rounded-lg bg-muted/30 px-2.5 py-2 text-xs"
                          >
                            <p className="mb-1 font-medium">{type}</p>
                            {items.length > 0 ? (
                              <ul className="space-y-0.5 text-muted-foreground">
                                {items.map((itRaw, j) => {
                                  const it = asRecord(itRaw) ?? {};
                                  const food =
                                    asString(it.foodName) ||
                                    asString(asRecord(it.food)?.name) ||
                                    "خوراکی";
                                  const grams = asNumber(it.quantityGrams);
                                  return (
                                    <li key={asString(it.id) ?? String(j)}>
                                      {food}
                                      {grams != null
                                        ? ` · ${grams.toLocaleString("fa-IR")} گرم`
                                        : ""}
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : (
                              <p className="text-muted-foreground">
                                آیتمی ثبت نشده
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                  {kind === "workout" && exercises.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      حرکتی برای این روز نیست.
                    </p>
                  ) : null}
                  {kind === "diet" && meals.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      وعده‌ای برای این روز نیست.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
          جزئیات این بخش هنوز آماده نمایش نیست یا برای هفته جاری خالی است.
        </p>
      )}
    </div>
  );
}

export default function UserPlanDetailPage() {
  const params = useParams();
  const planId = typeof params?.planId === "string" ? params.planId : "";
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: true,
    blockCoach: true,
  });

  const [tab, setTab] = useState<Tab>("workout");

  const listQ = useMyUserPlans(Boolean(planId));
  const currentQ = useCurrentUserPlan(Boolean(planId));
  const workoutQ = useUserPlanWorkout(
    planId,
    Boolean(planId) && tab === "workout",
  );
  const dietQ = useUserPlanDiet(planId, Boolean(planId) && tab === "diet");

  const meta: UserPlanListItem | null = useMemo(() => {
    const fromList = (listQ.data ?? []).find((p) => p.id === planId) ?? null;
    if (fromList) return fromList;
    const cur = currentQ.data;
    if (cur && cur.id === planId) {
      return {
        id: cur.id,
        title: cur.title,
        status: cur.status,
        type: cur.type,
        source: cur.source,
        startDate: cur.startDate,
        endDate: cur.endDate,
        activatedAt: cur.activatedAt,
        coach: cur.coach,
      };
    }
    return null;
  }, [listQ.data, currentQ.data, planId]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const partQ = tab === "workout" ? workoutQ : dietQ;

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex items-start gap-2">
          <Link
            href="/plans"
            className="-me-2 mt-0.5 rounded-xl p-2 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            aria-label="بازگشت"
          >
            <ChevronRight className="size-5" />
          </Link>
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-xl font-bold sm:text-2xl">
              {meta?.title ?? "جزئیات برنامه"}
            </h1>
            {meta ? (
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="h-5 text-[10px]">
                  {STATUS_FA[meta.status]}
                </Badge>
                {meta.coach?.name ? (
                  <Badge variant="secondary" className="h-5 text-[10px]">
                    {meta.coach.name}
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-9 rounded-xl"
            onClick={() => void partQ.refetch()}
            disabled={partQ.isFetching}
            aria-label="بروزرسانی"
          >
            <RefreshCw
              className={cn("size-4", partQ.isFetching && "animate-spin")}
            />
          </Button>
        </header>

        <div className="flex gap-2">
          {(
            [
              ["workout", "تمرین", Dumbbell],
              ["diet", "تغذیه", Salad],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors",
                tab === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-card text-muted-foreground hover:bg-muted/50",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>

        <Card className="border-border/70">
          <CardContent className="p-4 sm:p-5">
            {partQ.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : null}

            {partQ.isError ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <AlertCircle className="size-6 text-destructive" />
                <p className="text-sm text-destructive">
                  {getErrorMessage(
                    partQ.error,
                    tab === "workout"
                      ? "بارگذاری برنامه تمرینی ناموفق بود"
                      : "بارگذاری برنامه تغذیه ناموفق بود",
                  )}
                </p>
                <Button
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => void partQ.refetch()}
                >
                  تلاش مجدد
                </Button>
              </div>
            ) : null}

            {!partQ.isLoading && !partQ.isError ? (
              <PartViewer data={partQ.data} kind={tab} />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
