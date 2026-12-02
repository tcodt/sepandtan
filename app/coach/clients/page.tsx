"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Search,
  X,
  Users,
  Activity,
  AlertCircle,
  RefreshCw,
  ArrowDownAZ,
  Clock,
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
  /** بهترین/جدیدترین برنامه برای نمایش */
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
        (p?.sessionsLast7Days ?? 0) === 0
      );
    }).length;
    return { total, activeThisWeek, needsAttention };
  }, [clients, progressByUser]);

  const loading = plansQuery.isLoading;
  const error = plansQuery.isError
    ? plansQuery.error instanceof Error
      ? plansQuery.error.message
      : "خطا در بارگذاری"
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 sm:space-y-6" dir="rtl">
      <header className="flex items-center gap-2 sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold sm:text-2xl">هنرجویان من</h1>
          <p className="hidden text-sm text-muted-foreground sm:block">
            {loading
              ? "در حال بارگذاری…"
              : `${stats.total.toLocaleString("fa-IR")} هنرجو از API واقعی`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void plansQuery.refetch()}
            disabled={plansQuery.isFetching}
          >
            <RefreshCw
              className={cn("size-4", plansQuery.isFetching && "animate-spin")}
            />
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/coach">
              <ArrowRight className="size-4" />
              داشبورد
            </Link>
          </Button>
        </div>
      </header>

      {!loading && !error && clients.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <StatCard icon={Users} label="کل هنرجو" value={stats.total} />
          <StatCard
            icon={Activity}
            label="فعال این هفته"
            value={stats.activeThisWeek}
            tone="success"
          />
          <StatCard
            icon={AlertCircle}
            label="نیاز به پیگیری"
            value={stats.needsAttention}
            tone={stats.needsAttention > 0 ? "warning" : "default"}
          />
        </div>
      )}

      {!loading && !error && clients.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجوی نام هنرجو…"
              className="h-10 pe-9 ps-9"
            />
            {query ? (
              <button
                type="button"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground"
                onClick={() => setQuery("")}
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10"
            onClick={() =>
              setSortKey((k) => (k === "recent" ? "name" : "recent"))
            }
            aria-label="مرتب‌سازی"
          >
            {sortKey === "recent" ? (
              <Clock className="size-4" />
            ) : (
              <ArrowDownAZ className="size-4" />
            )}
          </Button>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          ["ALL", "ACTIVE", "DRAFT", "COMPLETED", "CANCELLED"] as StatusFilter[]
        ).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm",
              statusFilter === s
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {s === "ALL" ? "همه" : STATUS_FA[s]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void plansQuery.refetch()}
            >
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : visible.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            هنرجویی یافت نشد. بعد از پذیرش و ساخت برنامه از درخواست‌ها اینجا
            نمایش داده می‌شوند.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((c) => {
            const progress = progressByUser.get(c.userId);
            const initials = c.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("");
            return (
              <Link key={c.userId} href={`/coach/clients/${c.userId}`}>
                <Card className="h-full transition-colors hover:border-primary/40">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-11">
                        {c.avatar ? (
                          <AvatarImage src={c.avatar} alt={c.name} />
                        ) : null}
                        <AvatarFallback>{initials || "ه"}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{c.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {c.plan.title}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {STATUS_FA[c.plan.status]}
                      </Badge>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        وزن:{" "}
                        {progress?.lastWeight != null
                          ? progress.lastWeight.toLocaleString("fa-IR")
                          : "—"}
                      </span>
                      <span>
                        جلسه ۷روز:{" "}
                        {(progress?.sessionsLast7Days ?? 0).toLocaleString(
                          "fa-IR",
                        )}
                      </span>
                      {c.planCount > 1 ? (
                        <span>
                          {c.planCount.toLocaleString("fa-IR")} برنامه
                        </span>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  tone?: "default" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "text-emerald-600"
      : tone === "warning"
        ? "text-amber-600"
        : "text-primary";
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-muted">
        <Icon className={cn("size-5", toneClass)} />
      </span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold tabular-nums">
          {value.toLocaleString("fa-IR")}
        </p>
      </div>
    </div>
  );
}
