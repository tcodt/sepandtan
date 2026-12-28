"use client";

/**
 * Active training-plan summary on dashboard — real /user-plan/my/current
 */

import Link from "next/link";
import {
  Bot,
  UserRound,
  CalendarDays,
  ChevronLeft,
  Loader2,
  Sparkles,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUserPlan } from "@/hooks/use-user-plan";
import { PlanAccessState } from "@/components/plans/plan-access-state";
import { cn } from "@/lib/utils";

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

export function ActiveWorkoutPlanCard() {
  const { plan, current, currentDayNumber, isLoading, hasPlan, noPlan, error } =
    useUserPlan();

  if (noPlan) {
    return <PlanAccessState variant="no-plan" className="min-h-0 py-8" />;
  }

  if (isLoading) {
    return (
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm dark:bg-card/60">
        <CardContent className="flex items-center justify-center py-10">
          <Loader2
            className="size-6 animate-spin text-primary"
            aria-label="بارگذاری"
          />
        </CardContent>
      </Card>
    );
  }

  if (error || !hasPlan || !plan) {
    return <PlanAccessState variant="no-plan" className="min-h-0 py-8" />;
  }

  const isCoachPlan = plan.source === "coach";
  const coachName = plan.coachName ?? current?.coach?.name ?? null;
  const title = plan.title || "برنامه فعال";
  const start = formatDate(plan.startDate ?? current?.startDate);
  const end = formatDate(plan.endDate ?? current?.endDate);

  return (
    <Card
      className={cn(
        "border-primary/25 bg-card/80 shadow-sm shadow-primary/5 backdrop-blur-md dark:bg-card/60",
      )}
    >
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="gap-1 rounded-full border-0 bg-primary/15 text-[10px] text-primary sm:text-xs">
            <Sparkles className="size-3" />
            برنامه فعال
          </Badge>

          {isCoachPlan ? (
            <Badge
              variant="outline"
              className="gap-1 rounded-full text-[10px] font-normal sm:text-xs"
            >
              <UserRound className="size-3" />
              برنامه مربی
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="gap-1 rounded-full text-[10px] font-normal sm:text-xs"
            >
              <Bot className="size-3" />
              برنامه سیستمی
            </Badge>
          )}

          {current?.status ? (
            <Badge
              variant="outline"
              className="rounded-full text-[10px] font-normal sm:text-xs"
            >
              {current.status === "ACTIVE"
                ? "فعال"
                : current.status === "DRAFT"
                  ? "پیش‌نویس"
                  : current.status === "COMPLETED"
                    ? "تمام‌شده"
                    : current.status === "CANCELLED"
                      ? "لغو شده"
                      : current.status}
            </Badge>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold leading-snug text-foreground sm:text-lg">
            {title}
          </h3>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            {isCoachPlan ? (
              <UserRound className="size-3.5 shrink-0" />
            ) : (
              <Bot className="size-3.5 shrink-0" />
            )}
            {isCoachPlan
              ? coachName
                ? `مربی: ${coachName}`
                : "برنامه مربی"
              : "منبع برنامه: سیستم"}
          </p>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5 shrink-0" />
            {current?.currentWeek != null
              ? `هفته ${Number(current.currentWeek).toLocaleString("fa-IR")}`
              : `روز ${Number(currentDayNumber).toLocaleString("fa-IR")}`}
            {start || end ? ` · ${start ?? "—"} تا ${end ?? "—"}` : null}
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-0.5 sm:flex-row">
          <Button asChild className="h-11 flex-1 rounded-xl font-semibold">
            <Link href={`/plans/${encodeURIComponent(plan.id)}`}>
              مشاهده برنامه
              <ChevronLeft className="ms-1 size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 flex-1 rounded-xl">
            <Link href="/plans">همه برنامه‌ها</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
