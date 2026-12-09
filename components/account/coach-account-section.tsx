"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Inbox,
  FileText,
  Instagram,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useUserStore } from "@/lib/store/user-store";
import { fetchMyCoachProfile } from "@/features/coaches/api";
import { fetchCoachPlanRequests } from "@/features/coach/plan-requests/api";
import { fetchMyTemplatePlans } from "@/features/coach/plans/api";
import { apiClient } from "@/lib/api/client";
import type { UserRole } from "@/lib/types/plan";

/** Frontend UserRole is lowercase; backend may send COACH — normalize both. */
function normalizeRole(role: string | null | undefined): string {
  return (role ?? "").trim().toLowerCase();
}

function userHasCoachRole(
  role: UserRole | undefined,
  roles?: UserRole[] | string[] | null,
): boolean {
  if (normalizeRole(role) === "coach") return true;
  if (!Array.isArray(roles)) return false;
  return roles.some((r) => normalizeRole(String(r)) === "coach");
}

function extractUserPlanCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data == null || typeof data !== "object") return 0;
  const root = data as Record<string, unknown>;
  for (const key of [
    "userPlans",
    "plans",
    "data",
    "items",
    "results",
    "list",
  ]) {
    if (Array.isArray(root[key])) return (root[key] as unknown[]).length;
  }
  const pag = (root.pagination ?? root.meta) as
    | Record<string, unknown>
    | undefined;
  if (pag && typeof pag.total === "number") return pag.total;
  return 0;
}

async function fetchActiveClientsCount(): Promise<number> {
  try {
    const { data } = await apiClient.get("/user-plan/coach", {
      params: { page: 1, limit: 1 },
    });
    return extractUserPlanCount(data);
  } catch {
    return 0;
  }
}

export function CoachAccountSection() {
  const user = useUserStore((s) => s.user);
  const isCoachRole = userHasCoachRole(user?.role, user?.roles);

  const profileQ = useQuery({
    queryKey: ["coach", "my-profile", "account"],
    queryFn: fetchMyCoachProfile,
    enabled: Boolean(user?.id) && isCoachRole,
    staleTime: 30_000,
    retry: 1,
  });

  const statsQ = useQuery({
    queryKey: ["coach", "account-stats"],
    queryFn: async () => {
      const [pendingRes, plansRes, clientsCount] = await Promise.allSettled([
        fetchCoachPlanRequests({ status: "PENDING", page: 1, limit: 1 }),
        fetchMyTemplatePlans({ kind: "all", limit: 50 }),
        fetchActiveClientsCount(),
      ]);

      const pending =
        pendingRes.status === "fulfilled"
          ? (pendingRes.value.pagination.total ?? pendingRes.value.data.length)
          : 0;
      const plans = plansRes.status === "fulfilled" ? plansRes.value.length : 0;
      const clients =
        clientsCount.status === "fulfilled" ? clientsCount.value : 0;

      return {
        activeClients: clients.toLocaleString("fa-IR"),
        requests: pending.toLocaleString("fa-IR"),
        plans: plans.toLocaleString("fa-IR"),
      };
    },
    enabled: Boolean(profileQ.data),
    staleTime: 20_000,
  });

  const profile = profileQ.data;
  const stats = statsQ.data ?? {
    activeClients: "—",
    requests: "—",
    plans: "—",
  };

  if (!isCoachRole) {
    return (
      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold">مربیگری در سپندتن</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              اگر مربی حرفه‌ای هستید، درخواست دهید تا پس از تأیید به پنل مربی
              دسترسی پیدا کنید.
            </p>
          </div>
          <Button asChild size="sm" className="h-9 shrink-0">
            <Link href="/coach/apply">درخواست مربیگری</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (profileQ.isLoading) {
    return (
      <Card className="border-border/70">
        <CardContent className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span className="text-xs">در حال بارگذاری پروفایل مربی…</span>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card className="border-amber-500/25 bg-amber-500/5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold">پروفایل مربی یافت نشد</p>
            <p className="text-xs text-muted-foreground">
              نقش شما مربی است ولی پروفایل از سرور دریافت نشد. درخواست را بررسی
              کنید یا با پشتیبانی تماس بگیرید.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline" className="h-9">
              <Link href="/coach/apply">درخواست مربیگری</Link>
            </Button>
            <Button asChild size="sm" className="h-9">
              <Link href="/coach">پنل مربی</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div dir="rtl" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">پنل مربیگری</h2>
          <Badge
            variant="outline"
            className="border-emerald-500/25 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
          >
            فعال
          </Badge>
        </div>
        <Button asChild size="sm" variant="outline" className="h-8 gap-1.5">
          <Link href="/coach">
            <LayoutDashboard className="size-3.5" />
            ورود به داشبورد
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatTile
          href="/coach/clients"
          icon={Users}
          label="شاگردان"
          value={stats.activeClients}
        />
        <StatTile
          href="/coach/requests?status=PENDING"
          icon={Inbox}
          label="درخواست‌ها"
          value={stats.requests}
        />
        <StatTile
          href="/coach/plans"
          icon={FileText}
          label="برنامه‌ها"
          value={stats.plans}
        />
      </div>

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {profile.title || "مربی"}
              </p>
              {profile.headline ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {profile.headline}
                </p>
              ) : null}
            </div>
            {profile.slug ? (
              <Badge
                variant="secondary"
                className="font-mono text-[10px]"
                dir="ltr"
              >
                /{profile.slug}
              </Badge>
            ) : null}
          </div>

          {profile.bio ? (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">بیو</p>
              <p className="text-sm leading-relaxed text-foreground">
                {profile.bio}
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              پذیرش شاگرد:{" "}
              <span className="font-medium text-foreground">
                {profile.isAcceptingClients ? "باز" : "بسته"}
              </span>
            </span>
            <span>
              سقف:{" "}
              <span className="font-medium text-foreground">
                {profile.maxClients.toLocaleString("fa-IR")}
              </span>
            </span>
          </div>

          {profile.instagram ? (
            <a
              href={`https://instagram.com/${profile.instagram.replace("@", "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary"
            >
              <Instagram className="size-3.5" />
              {profile.instagram}
              <ExternalLink className="size-3" />
            </a>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function StatTile({
  href,
  icon: Icon,
  label,
  value,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-border/70 bg-card p-3 transition-colors hover:border-primary/30 hover:bg-primary/5"
    >
      <div className="mb-1 flex items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5" />
        <span className="text-[10px]">{label}</span>
      </div>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
    </Link>
  );
}
