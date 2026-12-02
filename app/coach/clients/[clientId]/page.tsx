"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Scale,
  Activity,
  Calendar,
  FileText,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCoachUserPlans,
  useActivateUserPlanAsCoach,
  useCancelUserPlanAsCoach,
} from "@/features/user-plan/hooks";
import type {
  CoachUserPlanListItem,
  UserPlanStatus,
} from "@/features/user-plan/types";
import { useClientProgressSummary } from "@/features/logs/hooks";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STATUS_FA: Record<UserPlanStatus, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "تمام‌شده",
  CANCELLED: "لغو شده",
};

const STATUS_STYLE: Record<UserPlanStatus, string> = {
  DRAFT: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  ACTIVE:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  COMPLETED:
    "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
  CANCELLED:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

function rankStatus(s: UserPlanStatus): number {
  if (s === "ACTIVE") return 0;
  if (s === "DRAFT") return 1;
  if (s === "COMPLETED") return 2;
  return 3;
}

function pickPrimary(
  plans: CoachUserPlanListItem[],
): CoachUserPlanListItem | null {
  if (!plans.length) return null;
  return [...plans].sort((a, b) => {
    const rs = rankStatus(a.status) - rankStatus(b.status);
    if (rs !== 0) return rs;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  })[0]!;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR");
  } catch {
    return "—";
  }
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = String(params.clientId ?? "");

  /** همه برنامه‌های مربی — فیلتر client در کلاینت (swagger فیلتر userId ندارد) */
  const plansQuery = useCoachUserPlans({
    page: 1,
    limit: 100,
    order: "desc",
  });

  const clientPlans = useMemo(() => {
    const all = plansQuery.data?.data ?? [];
    if (!clientId) return [];
    return all.filter((p) => p.user.id === clientId);
  }, [plansQuery.data?.data, clientId]);

  const primary = useMemo(() => pickPrimary(clientPlans), [clientPlans]);
  const profile = primary?.user ?? clientPlans[0]?.user ?? null;

  const progressQuery = useClientProgressSummary(
    clientId || null,
    primary?.status ?? null,
    primary?.title,
    Boolean(clientId) && !plansQuery.isLoading,
  );

  const activateMut = useActivateUserPlanAsCoach();
  const cancelMut = useCancelUserPlanAsCoach();
  const anyMutPending = activateMut.isPending || cancelMut.isPending;

  const loading = plansQuery.isLoading;
  const notFound =
    !loading && !plansQuery.isError && clientId && clientPlans.length === 0;

  const progress = progressQuery.data ?? null;
  const initials =
    profile?.name
      ?.split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("") ?? "ه";

  const onActivate = async (planId: string) => {
    try {
      await activateMut.mutateAsync({ id: planId });
    } catch {
      /* toast in hook */
    }
  };

  const onCancel = async (planId: string) => {
    try {
      await cancelMut.mutateAsync(planId);
    } catch {
      /* toast in hook */
    }
  };

  /* ----------------------------- Loading shell ---------------------------- */

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4" dir="rtl">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  /* -------------------------------- Error -------------------------------- */

  if (plansQuery.isError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4" dir="rtl">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به هنرجویان
        </Button>
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive" />
            <p className="text-sm font-medium">بارگذاری اطلاعات ناموفق بود</p>
            <p className="text-xs text-muted-foreground">
              {plansQuery.error instanceof Error
                ? plansQuery.error.message
                : "خطای شبکه یا سرور"}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void plansQuery.refetch()}
            >
              <RefreshCw className="me-1.5 h-3.5 w-3.5" />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ------------------------------ Not found ------------------------------ */

  if (notFound || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4" dir="rtl">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به هنرجویان
        </Button>
        <Card className="border-dashed">
          <CardContent className="space-y-3 py-14 text-center">
            <p className="text-sm font-medium">
              هنرجو یا برنامه مرتبط پیدا نشد
            </p>
            <p className="text-xs text-muted-foreground">
              فقط شاگردانی که حداقل یک برنامه از مسیر{" "}
              <code className="text-[10px]">GET /user-plan/coach</code> دارند
              اینجا نمایش داده می‌شوند.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href="/coach/clients">لیست هنرجویان</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* -------------------------------- Main --------------------------------- */

  return (
    <div className="mx-auto max-w-2xl space-y-5" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 -me-2 text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به هنرجویان
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-9"
          disabled={plansQuery.isFetching}
          onClick={() => {
            void plansQuery.refetch();
            void progressQuery.refetch();
          }}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("h-4 w-4", plansQuery.isFetching && "animate-spin")}
          />
        </Button>
      </div>

      {/* Profile */}
      <Card className="overflow-hidden border-border/60 bg-card/60 backdrop-blur-md">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border border-border">
              {profile.avatar ? (
                <AvatarImage src={profile.avatar} alt={profile.name} />
              ) : null}
              <AvatarFallback className="bg-primary/15 text-lg text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="truncate text-xl font-bold">{profile.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {primary?.createdAt ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    از {formatDate(primary.startDate ?? primary.createdAt)}
                  </span>
                ) : null}
                <Badge variant="secondary" className="h-5 text-[10px]">
                  {clientPlans.length.toLocaleString("fa-IR")} برنامه
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats from real weekly API */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60 bg-card/60">
          <CardContent className="flex flex-col items-center gap-2 p-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Scale className="h-5 w-5 text-primary" />
            </div>
            {progressQuery.isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold tabular-nums">
                {progress?.lastWeight != null
                  ? progress.lastWeight.toLocaleString("fa-IR")
                  : "—"}
              </p>
            )}
            <p className="text-xs text-muted-foreground">آخرین وزن (کیلو)</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60">
          <CardContent className="flex flex-col items-center gap-2 p-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
              <Activity className="h-5 w-5 text-emerald-500" />
            </div>
            {progressQuery.isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold tabular-nums">
                {(progress?.sessionsLast7Days ?? 0).toLocaleString("fa-IR")}
              </p>
            )}
            <p className="text-xs text-muted-foreground">روز لاگ‌شده (هفته)</p>
          </CardContent>
        </Card>
      </div>

      {/* Primary plan + actions */}
      <Card className="border-border/60 bg-card/60">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">برنامه اصلی</h3>
          </div>

          {primary ? (
            <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{primary.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        STATUS_STYLE[primary.status],
                      )}
                    >
                      {STATUS_FA[primary.status]}
                    </Badge>
                    {primary.type ? (
                      <Badge variant="secondary" className="text-[10px]">
                        {primary.type}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(primary.startDate)} →{" "}
                    {formatDate(primary.endDate)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {primary.status === "DRAFT" ? (
                  <Button
                    className="h-10 font-semibold"
                    disabled={anyMutPending}
                    onClick={() => void onActivate(primary.id)}
                  >
                    {activateMut.isPending ? (
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : null}
                    فعال‌سازی برنامه
                  </Button>
                ) : null}

                {primary.status === "DRAFT" || primary.status === "ACTIVE" ? (
                  <Button
                    variant="outline"
                    className="h-10 text-destructive hover:text-destructive"
                    disabled={anyMutPending}
                    onClick={() => void onCancel(primary.id)}
                  >
                    {cancelMut.isPending ? (
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : null}
                    لغو برنامه
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              برنامه‌ای برای این هنرجو ثبت نشده است.
            </p>
          )}
        </CardContent>
      </Card>

      {/* All plans for this client */}
      {clientPlans.length > 0 ? (
        <Card className="border-border/60">
          <CardContent className="space-y-3 p-5">
            <h3 className="text-sm font-semibold">همه برنامه‌ها</h3>
            <ul className="space-y-2">
              {clientPlans.map((plan) => (
                <li
                  key={plan.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{plan.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(plan.createdAt)}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 text-[10px]",
                      STATUS_STYLE[plan.status],
                    )}
                  >
                    {STATUS_FA[plan.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
