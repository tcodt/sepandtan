"use client";

import { useMemo, useState, type ComponentType } from "react";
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
  Users,
  Sparkles,
  Layers,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplySnapshotSheet } from "@/components/coach/apply-snapshot-sheet";
import { PersianDateTimePicker } from "@/components/common/persian-date-time-picker";
import { Label } from "@/components/ui/label";
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import {
  useCoachUserPlans,
  useActivateUserPlanAsCoach,
  useCancelUserPlanAsCoach,
  useUpdateUserPlanDatesAsCoach,
} from "@/features/user-plan/hooks";
import type {
  CoachUserPlanListItem,
  UserPlanStatus,
} from "@/features/user-plan/types";
import { useClientProgressSummary } from "@/features/logs/hooks";
import { cn } from "@/lib/utils";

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

function initialsOf(name: string | null | undefined) {
  if (!name) return "ه";
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("") || "ه"
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  loading,
  iconWrap,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  loading?: boolean;
  iconWrap: string;
}) {
  return (
    <Card className="overflow-hidden border-border/70">
      <CardContent className="flex flex-col items-center gap-2 p-4 text-center sm:p-5">
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-xl",
            iconWrap,
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="text-2xl font-bold tabular-nums tracking-tight">
            {value}
          </p>
        )}
        <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
      </CardContent>
    </Card>
  );
}

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = String(params.clientId ?? "");

  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [snapshotPlanId, setSnapshotPlanId] = useState<string | null>(null);
  const [datesOpen, setDatesOpen] = useState(false);
  const [datesPlanId, setDatesPlanId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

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
  const datesMut = useUpdateUserPlanDatesAsCoach();
  const anyMutPending =
    activateMut.isPending || cancelMut.isPending || datesMut.isPending;

  const openDates = (plan: CoachUserPlanListItem) => {
    setDatesPlanId(plan.id);
    // API expects YYYY-MM-DD; picker may return datetime — keep date part
    const toDay = (v: string | null | undefined) => {
      if (!v) return "";
      const d = v.slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : v;
    };
    setEditStart(toDay(plan.startDate));
    setEditEnd(toDay(plan.endDate));
    setDatesOpen(true);
  };

  const saveDates = async () => {
    if (!datesPlanId) return;
    const toDateOnly = (v: string) => {
      const s = v.trim();
      if (!s) return undefined;
      // local datetime → date
      if (s.includes("T")) return s.slice(0, 10);
      if (s.includes(" ")) return s.slice(0, 10);
      return s.slice(0, 10);
    };
    await datesMut.mutateAsync({
      id: datesPlanId,
      input: {
        startDate: toDateOnly(editStart),
        endDate: toDateOnly(editEnd),
      },
    });
    setDatesOpen(false);
    setDatesPlanId(null);
  };

  const loading = plansQuery.isLoading;
  const notFound =
    !loading && !plansQuery.isError && clientId && clientPlans.length === 0;

  const progress = progressQuery.data ?? null;
  const initials = initialsOf(profile?.name);

  const openSnapshot = (planId: string) => {
    setSnapshotPlanId(planId);
    setSnapshotOpen(true);
  };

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

  if (loading) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Skeleton className="h-8 w-40 rounded-xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (plansQuery.isError) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="size-4" />
          بازگشت به هنرجویان
        </Button>
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertTriangle className="size-8 text-destructive/70" aria-hidden />
            <p className="text-sm font-semibold text-destructive">
              بارگذاری اطلاعات ناموفق بود
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {plansQuery.error instanceof Error
                ? plansQuery.error.message
                : "خطای شبکه یا سرور"}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void plansQuery.refetch()}
            >
              <RefreshCw className="me-1.5 size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="size-4" />
          بازگشت به هنرجویان
        </Button>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Sparkles
                className="size-7 text-muted-foreground/60"
                aria-hidden
              />
            </span>
            <p className="text-sm font-semibold">
              هنرجو یا برنامه مرتبط پیدا نشد
            </p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              فقط هنرجویانی که حداقل یک برنامه از سمت شما دارند اینجا دیده
              می‌شوند. از مسیر درخواست‌ها برنامه بسازید.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="rounded-xl"
              >
                <Link href="/coach/clients">لیست هنرجویان</Link>
              </Button>
              <Button asChild size="sm" className="rounded-xl">
                <Link href="/coach/requests">درخواست‌ها</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const sessions = progress?.sessionsLast7Days ?? 0;
  const activityPct = Math.min(100, (sessions / 5) * 100);

  return (
    <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl text-muted-foreground"
          onClick={() => router.push("/coach/clients")}
        >
          <ArrowRight className="size-4" />
          بازگشت به هنرجویان
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-9 rounded-xl"
          disabled={plansQuery.isFetching}
          onClick={() => {
            void plansQuery.refetch();
            void progressQuery.refetch();
          }}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", plansQuery.isFetching && "animate-spin")}
          />
        </Button>
      </div>

      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden
        >
          <div className="absolute -inset-e-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -inset-s-10 bottom-0 size-40 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
        </div>

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <Avatar className="size-16 border border-border/60 shadow-sm sm:size-18">
              {profile.avatar ? (
                <AvatarImage src={profile.avatar} alt={profile.name} />
              ) : null}
              <AvatarFallback className="bg-primary/15 text-lg font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                {profile.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {primary?.createdAt ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden />
                    از {formatDate(primary.startDate ?? primary.createdAt)}
                  </span>
                ) : null}
                <Badge variant="secondary" className="h-5 text-[10px]">
                  {clientPlans.length.toLocaleString("fa-IR")} برنامه
                </Badge>
              </div>
            </div>
          </div>
          <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
            <Users className="size-6" aria-hidden />
          </span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <StatTile
          icon={Scale}
          label="آخرین وزن (کیلو)"
          value={
            progress?.lastWeight != null
              ? progress.lastWeight.toLocaleString("fa-IR")
              : "—"
          }
          loading={progressQuery.isLoading}
          iconWrap="bg-primary/10 text-primary"
        />
        <StatTile
          icon={Activity}
          label="روز لاگ‌شده (هفته)"
          value={sessions.toLocaleString("fa-IR")}
          loading={progressQuery.isLoading}
          iconWrap="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <Card className="border-border/70">
        <CardContent className="space-y-2.5 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
              فعالیت ۷ روز اخیر
            </span>
            <span className="tabular-nums text-muted-foreground">
              {sessions.toLocaleString("fa-IR")} / ۵ روز هدف
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-linear-to-l from-primary to-emerald-500 transition-all"
              style={{ width: `${activityPct}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <h2 className="text-sm font-semibold sm:text-base">برنامه اصلی</h2>
          </div>

          {primary ? (
            <div className="space-y-3 rounded-2xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <p className="font-medium leading-snug">{primary.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px] font-medium",
                        STATUS_STYLE[primary.status],
                      )}
                    >
                      {STATUS_FA[primary.status]}
                    </Badge>
                    {primary.type ? (
                      <Badge variant="secondary" className="h-5 text-[10px]">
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
                {primary.status === "DRAFT" || primary.status === "ACTIVE" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-10 rounded-xl font-semibold gap-1.5"
                    disabled={anyMutPending}
                    onClick={() => openSnapshot(primary.id)}
                  >
                    <Layers className="size-4" aria-hidden />
                    اعمال قالب تمرین / تغذیه
                  </Button>
                ) : null}

                {primary.status === "DRAFT" ? (
                  <Button
                    className="h-10 rounded-xl font-semibold"
                    disabled={anyMutPending}
                    onClick={() => void onActivate(primary.id)}
                  >
                    {activateMut.isPending ? (
                      <Loader2
                        className="me-2 size-4 animate-spin"
                        aria-hidden
                      />
                    ) : null}
                    فعال‌سازی برنامه
                  </Button>
                ) : null}

                {primary.status === "DRAFT" || primary.status === "ACTIVE" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl font-semibold gap-1.5"
                    disabled={anyMutPending}
                    onClick={() => openDates(primary)}
                  >
                    <Calendar className="size-4" aria-hidden />
                    تغییر تاریخ
                  </Button>
                ) : null}

                {primary.status === "DRAFT" || primary.status === "ACTIVE" ? (
                  <Button
                    variant="outline"
                    className="h-10 rounded-xl text-destructive hover:text-destructive sm:col-span-2"
                    disabled={anyMutPending}
                    onClick={() => void onCancel(primary.id)}
                  >
                    {cancelMut.isPending ? (
                      <Loader2
                        className="me-2 size-4 animate-spin"
                        aria-hidden
                      />
                    ) : null}
                    لغو برنامه
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              برنامه اصلی مشخص نیست.
            </p>
          )}
        </CardContent>
      </Card>

      {clientPlans.length > 1 ? (
        <Card className="border-border/70">
          <CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="text-sm font-semibold">همه برنامه‌ها</h2>
            <ul className="space-y-2">
              {clientPlans.map((plan) => (
                <li
                  key={plan.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">{plan.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(plan.startDate)} → {formatDate(plan.endDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px] font-medium",
                        STATUS_STYLE[plan.status],
                      )}
                    >
                      {STATUS_FA[plan.status]}
                    </Badge>
                    {plan.status === "DRAFT" || plan.status === "ACTIVE" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-xl text-xs"
                        onClick={() => openSnapshot(plan.id)}
                      >
                        اعمال قالب
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <AdminResponsiveSheet
        open={datesOpen}
        onOpenChange={(open) => {
          if (!open && !datesMut.isPending) {
            setDatesOpen(false);
            setDatesPlanId(null);
          }
        }}
        title="تغییر تاریخ برنامه"
        description="تاریخ شروع و پایان برنامه شاگرد"
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={datesMut.isPending}
              onClick={() => {
                setDatesOpen(false);
                setDatesPlanId(null);
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="h-11 w-full sm:w-auto"
              disabled={
                datesMut.isPending || (!editStart.trim() && !editEnd.trim())
              }
              onClick={() => void saveDates()}
            >
              {datesMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ذخیره تاریخ
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>تاریخ شروع</Label>
            <PersianDateTimePicker value={editStart} onChange={setEditStart} />
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ پایان</Label>
            <PersianDateTimePicker value={editEnd} onChange={setEditEnd} />
          </div>
        </div>
      </AdminResponsiveSheet>

      <ApplySnapshotSheet
        open={snapshotOpen && Boolean(snapshotPlanId)}
        onClose={() => {
          setSnapshotOpen(false);
          setSnapshotPlanId(null);
        }}
        userPlanId={snapshotPlanId ?? ""}
        preferredKind="all"
        onSuccess={() => {
          void plansQuery.refetch();
        }}
      />
    </div>
  );
}
