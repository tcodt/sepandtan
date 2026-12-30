"use client";

/**
 * Plans list from GET /user-plan/my and /user-plan/my/current
 * No local db / lib/api/plans writes.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  RefreshCw,
  Calendar,
  User,
  Dumbbell,
  Salad,
  Sparkles,
  LayoutGrid,
  ChevronLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { useCurrentUserPlan, useMyUserPlans } from "@/features/user-plan/hooks";
import type {
  CurrentUserPlan,
  UserPlanListItem,
  UserPlanStatus,
} from "@/features/user-plan/types";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Tab = "all" | "active" | "other";

const STATUS_FA: Record<UserPlanStatus, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "تمام‌شده",
  CANCELLED: "لغو شده",
};

const STATUS_STYLE: Record<UserPlanStatus, string> = {
  DRAFT:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  ACTIVE:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  COMPLETED: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

function PlanCard({
  plan,
  highlight,
}: {
  plan: UserPlanListItem | CurrentUserPlan;
  highlight?: boolean;
}) {
  const start = formatDate(plan.startDate);
  const end = formatDate(plan.endDate);
  const coachName = plan.coach?.name;
  const href = `/plans/${encodeURIComponent(plan.id)}`;

  return (
    <Link
      href={href}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        className={cn(
          "h-full border-border/70 transition-shadow hover:border-primary/30 hover:shadow-sm",
          highlight && "border-primary/40 shadow-sm ring-1 ring-primary/15",
        )}
      >
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1.5">
              <p className="font-semibold leading-snug">{plan.title}</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 text-[10px] font-medium",
                    STATUS_STYLE[plan.status],
                  )}
                >
                  {STATUS_FA[plan.status]}
                </Badge>
                {plan.type ? (
                  <Badge variant="secondary" className="h-5 text-[10px]">
                    {plan.type === "WORKOUT"
                      ? "تمرین"
                      : plan.type === "DIET"
                        ? "تغذیه"
                        : "ترکیبی"}
                  </Badge>
                ) : null}
                {plan.source ? (
                  <Badge variant="outline" className="h-5 text-[10px]">
                    {plan.source === "COACH"
                      ? "مربی"
                      : plan.source === "AI"
                        ? "هوش مصنوعی"
                        : "سایت"}
                  </Badge>
                ) : null}
              </div>
            </div>
            <ChevronLeft
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
            {start || end ? (
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3.5" aria-hidden />
                {start ?? "شروع نامشخص"}
                {end ? ` تا ${end}` : ""}
              </span>
            ) : null}
            {coachName ? (
              <span className="inline-flex items-center gap-1">
                <User className="size-3.5" aria-hidden />
                {coachName}
              </span>
            ) : null}
          </div>

          {"hasWorkout" in plan || "hasDiet" in plan ? (
            <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
              {"hasWorkout" in plan && plan.hasWorkout ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                  <Dumbbell className="size-3.5" /> تمرین
                </span>
              ) : null}
              {"hasDiet" in plan && plan.hasDiet ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                  <Salad className="size-3.5" /> تغذیه
                </span>
              ) : null}
              {"currentWeek" in plan && plan.currentWeek != null ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                  هفته {Number(plan.currentWeek).toLocaleString("fa-IR")}
                </span>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </Link>
  );
}

export function PlansScreen() {
  const [tab, setTab] = useState<Tab>("all");
  const currentQ = useCurrentUserPlan(true);
  const listQ = useMyUserPlans(true);

  const current = currentQ.data ?? null;
  const all = useMemo(() => listQ.data ?? [], [listQ.data]);

  const list = useMemo(() => {
    if (tab === "active") {
      return all.filter((p) => p.status === "ACTIVE");
    }
    if (tab === "other") {
      return all.filter((p) => p.status !== "ACTIVE");
    }
    return all;
  }, [all, tab]);

  const loading = currentQ.isLoading || listQ.isLoading;
  const error = currentQ.error || listQ.error;
  const refetch = () => {
    void currentQ.refetch();
    void listQ.refetch();
  };

  const counts = useMemo(
    () => ({
      all: all.length,
      active: all.filter((p) => p.status === "ACTIVE").length,
      other: all.filter((p) => p.status !== "ACTIVE").length,
    }),
    [all],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "همه", counts.all],
            ["active", "فعال", counts.active],
            ["other", "سایر", counts.other],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
              tab === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/70 bg-card text-muted-foreground hover:bg-muted/50",
            )}
          >
            {label}
            <span className="tabular-nums opacity-80">
              {count.toLocaleString("fa-IR")}
            </span>
          </button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ms-auto h-9 rounded-full"
          disabled={listQ.isFetching || currentQ.isFetching}
          onClick={() => refetch()}
        >
          <RefreshCw
            className={cn(
              "size-3.5",
              (listQ.isFetching || currentQ.isFetching) && "animate-spin",
            )}
          />
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : null}

      {!loading && error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center"
        >
          <AlertCircle className="size-5 text-destructive" />
          <p className="text-sm text-destructive">
            {getErrorMessage(error, "بارگذاری برنامه‌ها ناموفق بود")}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            onClick={() => refetch()}
          >
            تلاش مجدد
          </Button>
        </div>
      ) : null}

      {!loading && !error && current && tab !== "other" ? (
        <section className="space-y-2" aria-label="برنامه فعال">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden />
            برنامه جاری
          </div>
          <PlanCard plan={current} highlight />
        </section>
      ) : null}

      {!loading && !error ? (
        <section className="space-y-3" aria-label="فهرست برنامه‌ها">
          {list.length === 0 ? (
            <EmptyState
              icon={<LayoutGrid className="size-6" />}
              title={
                tab === "active"
                  ? "برنامه فعالی ندارید"
                  : tab === "other"
                    ? "مورد دیگری نیست"
                    : "هنوز برنامه‌ای ندارید"
              }
              description={
                tab === "active"
                  ? "پس از فعال‌سازی توسط مربی یا آماده‌سازی برنامه، اینجا دیده می‌شود."
                  : "از مربیان درخواست برنامه بفرست یا از صفحه اشتراک شروع کن."
              }
              actionLabel="مشاهده مربیان"
              actionHref="/coaches"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  highlight={plan.status === "ACTIVE"}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button asChild variant="outline" className="h-10 rounded-xl">
          <Link href="/coaches">درخواست از مربی</Link>
        </Button>
        <Button asChild variant="secondary" className="h-10 rounded-xl">
          <Link href="/checkout">اشتراک‌ها</Link>
        </Button>
      </div>
    </div>
  );
}
