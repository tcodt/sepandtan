"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Users,
  Activity,
  AlertCircle,
  RefreshCw,
  ArrowDownAZ,
  Clock,
  ChevronLeft,
  Dumbbell,
  Scale,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCoachUserPlans } from "@/features/user-plan/hooks";
import type {
  CoachUserPlanListItem,
  UserPlanStatus,
} from "@/features/user-plan/types";
import { useQueries } from "@tanstack/react-query";
import { fetchClientProgressSummary } from "@/features/logs/api";
import type { ClientProgressSummary } from "@/features/logs/types";
import { cn } from "@/lib/utils";

type StatusFilter = "ALL" | UserPlanStatus;

type ClientRow = {
  userId: string;
  name: string;
  avatar: string | null;
  plan: CoachUserPlanListItem;
  planCount: number;
};

function groupClients(plans: CoachUserPlanListItem[]): ClientRow[] {
  const map = new Map<string, CoachUserPlanListItem[]>();
  for (const p of plans) {
    const uid = p.user.id;
    const list = map.get(uid) ?? [];
    list.push(p);
    map.set(uid, list);
  }

  const rank = (s: UserPlanStatus) =>
    s === "ACTIVE" ? 0 : s === "DRAFT" ? 1 : s === "COMPLETED" ? 2 : 3;

  const rows: ClientRow[] = [];
  for (const [userId, list] of map) {
    const sorted = [...list].sort((a, b) => {
      const rs = rank(a.status) - rank(b.status);
      if (rs !== 0) return rs;
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
    const primary = sorted[0]!;
    rows.push({
      userId,
      name: primary.user.name,
      avatar: primary.user.avatar,
      plan: primary,
      planCount: list.length,
    });
  }
  return rows;
}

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

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "ACTIVE", label: "فعال" },
  { id: "DRAFT", label: "پیش‌نویس" },
  { id: "COMPLETED", label: "تمام‌شده" },
  { id: "CANCELLED", label: "لغو شده" },
];

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("") || "ه"
  );
}

export default function CoachClientsPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = useState<"recent" | "name">("recent");

  const filters = useMemo(
    () => ({
      page: 1,
      limit: 100,
      order: "desc" as const,
      status: statusFilter === "ALL" ? undefined : statusFilter,
    }),
    [statusFilter],
  );

  const plansQuery = useCoachUserPlans(filters);
  const clients = useMemo(
    () => groupClients(plansQuery.data?.data ?? []),
    [plansQuery.data?.data],
  );

  const progressQueries = useQueries({
    queries: clients.map((c) => ({
      queryKey: [
        "logs",
        "coach",
        "progress",
        c.userId,
        c.plan.status,
        c.plan.title,
      ] as const,
      queryFn: () =>
        fetchClientProgressSummary(c.userId, c.plan.status, c.plan.title),
      staleTime: 60_000,
    })),
  });

  const progressByUser = useMemo(() => {
    const m = new Map<string, ClientProgressSummary>();
    clients.forEach((c, i) => {
      const data = progressQueries[i]?.data;
      if (data) m.set(c.userId, data);
    });
    return m;
  }, [clients, progressQueries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = clients.filter((c) =>
      q ? c.name.toLowerCase().includes(q) : true,
    );
    list = [...list].sort((a, b) => {
      if (sortKey === "name") return a.name.localeCompare(b.name, "fa");
      return (b.plan.createdAt || "").localeCompare(a.plan.createdAt || "");
    });
    return list;
  }, [clients, query, sortKey]);

  const stats = useMemo(() => {
    const total = clients.length;
    const activeThisWeek = clients.filter((c) => {
      const p = progressByUser.get(c.userId);
      return (p?.sessionsLast7Days ?? 0) > 0;
    }).length;
    const needsAttention = clients.filter((c) => {
      const p = progressByUser.get(c.userId);
      return (
        c.plan.status === "DRAFT" ||
        c.plan.status === "CANCELLED" ||
        (c.plan.status === "ACTIVE" && (p?.sessionsLast7Days ?? 0) === 0)
      );
    }).length;
    return { total, activeThisWeek, needsAttention };
  }, [clients, progressByUser]);

  const loading = plansQuery.isLoading;
  const error = plansQuery.isError
    ? plansQuery.error instanceof Error
      ? plansQuery.error.message
      : "بارگذاری هنرجویان ناموفق بود"
    : null;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-5 px-0 sm:space-y-6"
    >
      {/* Hero */}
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
          <div className="flex items-start gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-inner">
              <Users className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                هنرجویان
              </h1>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                پیشرفت، برنامه و وضعیت هر هنرجو را از اینجا ببین و وارد جزئیات
                شو.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 self-start rounded-xl sm:self-center"
            onClick={() => void plansQuery.refetch()}
            disabled={plansQuery.isFetching}
            aria-label="بروزرسانی"
          >
            <RefreshCw
              className={cn("size-4", plansQuery.isFetching && "animate-spin")}
            />
          </Button>
        </div>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <StatCard
          icon={Users}
          label="کل هنرجویان"
          value={stats.total}
          gradient="from-primary/20 to-primary/5"
          iconClass="text-primary"
        />
        <StatCard
          icon={Activity}
          label="فعال این هفته"
          value={stats.activeThisWeek}
          gradient="from-emerald-500/20 to-emerald-500/5"
          iconClass="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          icon={AlertCircle}
          label="نیاز به توجه"
          value={stats.needsAttention}
          gradient="from-amber-500/20 to-amber-500/5"
          iconClass="text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute inset-e-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی نام هنرجو…"
              className="h-11 rounded-xl pe-10"
              aria-label="جستجو"
            />
            {query ? (
              <button
                type="button"
                className="absolute inset-s-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                onClick={() => setQuery("")}
                aria-label="پاک کردن"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11 shrink-0 gap-1.5 rounded-xl"
            onClick={() =>
              setSortKey((k) => (k === "recent" ? "name" : "recent"))
            }
          >
            {sortKey === "recent" ? (
              <>
                <Clock className="size-4" />
                <span className="text-xs">جدیدترین</span>
              </>
            ) : (
              <>
                <ArrowDownAZ className="size-4" />
                <span className="text-xs">نام</span>
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden">
          {FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={cn(
                  "h-9 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/80 bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertCircle className="size-8 text-destructive/70" />
            <p className="text-sm font-semibold text-destructive">{error}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void plansQuery.refetch()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      ) : visible.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Sparkles className="size-7 text-muted-foreground/60" />
            </span>
            <p className="text-sm font-semibold">هنرجویی یافت نشد</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              {query
                ? "نام دیگری جستجو کن یا فیلتر را عوض کن."
                : "بعد از پذیرش درخواست و ساخت برنامه، هنرجویان اینجا دیده می‌شوند."}
            </p>
            <Button asChild size="sm" className="mt-1 rounded-xl">
              <Link href="/coach/requests">مشاهده درخواست‌ها</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map((c) => {
            const progress = progressByUser.get(c.userId);
            const sessions = progress?.sessionsLast7Days ?? 0;
            const weight = progress?.lastWeight;
            const activityPct = Math.min(100, (sessions / 5) * 100);

            return (
              <li key={c.userId}>
                <Link
                  href={`/coach/clients/${c.userId}`}
                  className="group block h-full"
                >
                  <Card
                    className={cn(
                      "h-full overflow-hidden border-border/70 transition-all",
                      "hover:border-primary/35 hover:shadow-md hover:shadow-primary/5",
                      "active:scale-[0.99]",
                    )}
                  >
                    <div className="h-1 bg-linear-to-l from-primary/80 via-emerald-500/70 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start gap-3">
                        <Avatar className="size-12 border border-border/60 shadow-sm">
                          {c.avatar ? (
                            <AvatarImage src={c.avatar} alt={c.name} />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                            {initialsOf(c.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-bold sm:text-base">
                              {c.name}
                            </p>
                            <ChevronLeft className="mt-0.5 size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:-translate-x-0.5 group-hover:text-primary" />
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {c.plan.title}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                "rounded-full border text-[10px] font-medium",
                                STATUS_STYLE[c.plan.status],
                              )}
                            >
                              {STATUS_FA[c.plan.status]}
                            </Badge>
                            {c.planCount > 1 ? (
                              <span className="text-[10px] text-muted-foreground">
                                {c.planCount.toLocaleString("fa-IR")} برنامه
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Activity bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Dumbbell className="size-3" />
                            جلسه در ۷ روز
                          </span>
                          <span className="tabular-nums font-medium text-foreground">
                            {sessions.toLocaleString("fa-IR")}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              sessions === 0
                                ? "bg-muted-foreground/25"
                                : sessions < 3
                                  ? "bg-amber-500"
                                  : "bg-emerald-500",
                            )}
                            style={{
                              width: `${Math.max(activityPct, sessions > 0 ? 12 : 0)}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-2.5 py-2 text-[11px]">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <Scale className="size-3.5" />
                          آخرین وزن
                        </span>
                        <span className="tabular-nums font-semibold text-foreground">
                          {weight != null
                            ? `${weight.toLocaleString("fa-IR")} کیلو`
                            : "—"}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  gradient,
  iconClass,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  gradient: string;
  iconClass: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-linear-to-br p-3.5 sm:p-4",
        gradient,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/70 shadow-sm backdrop-blur-sm">
          <Icon className={cn("size-5", iconClass)} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground sm:text-xs">
            {label}
          </p>
          <p className="text-xl font-bold tabular-nums tracking-tight sm:text-2xl">
            {value.toLocaleString("fa-IR")}
          </p>
        </div>
      </div>
    </div>
  );
}
