"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { motion } from "framer-motion";
import type { ComponentType } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatsCards } from "@/components/coach/stats-cards";
import { RequestCard } from "@/components/coach/request-card";
import { CoachEmptyState } from "@/components/coach/empty-states";
import { useCoachPlanRequests } from "@/features/coach/plan-requests/hooks/use-coach-plan-requests";
import { fetchMyCoachProfile } from "@/features/coaches/api";
import { cn } from "@/lib/utils";
import { fetchCoachTemplatePlanStats } from "@/features/coach/template-stats";
import { coachKeys } from "@/features/coaches/hooks";
import { coachDomainKeys } from "@/features/coach/query-keys";

export default function CoachDashboardPage() {
  const profileQ = useQuery({
    queryKey: coachKeys.my(),
    queryFn: fetchMyCoachProfile,
    staleTime: 30_000,
    retry: 1,
  });

  const pendingQ = useCoachPlanRequests({
    status: "PENDING",
    page: 1,
    limit: 10,
    order: "desc",
  });

  const activeClientsQ = useCoachPlanRequests({
    status: "PAID",
    page: 1,
    limit: 1,
    order: "desc",
  });

  const deliveredQ = useCoachPlanRequests({
    status: "DELIVERED",
    page: 1,
    limit: 1,
    order: "desc",
  });

  const templatesQ = useQuery({
    queryKey: coachDomainKeys.templatePlans.stats(),
    queryFn: fetchCoachTemplatePlanStats,
    staleTime: 30_000,
    enabled: Boolean(profileQ.data),
  });

  const coachMissing =
    !profileQ.isLoading && (profileQ.isError || profileQ.data == null);

  const pendingItems = pendingQ.data?.data ?? [];
  const pendingTotal = pendingQ.data?.pagination.total ?? pendingItems.length;
  const activeClientsApprox =
    (activeClientsQ.data?.pagination.total ?? 0) +
    (deliveredQ.data?.pagination.total ?? 0);

  const stats = {
    pendingRequests: pendingTotal,
    activeClients: activeClientsApprox,
    draftPlans: templatesQ.data?.draft ?? 0,
    publishedPlans: templatesQ.data?.published ?? 0,
  };

  const loading =
    profileQ.isLoading ||
    (Boolean(profileQ.data) && pendingQ.isLoading && templatesQ.isLoading);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[50vh] items-center justify-center px-4"
      >
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (coachMissing) {
    return (
      <div
        dir="rtl"
        className="mx-auto max-w-lg space-y-4 px-4 py-12 text-center"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted">
          <Sparkles className="size-6 text-muted-foreground" />
        </div>
        <h1 className="text-lg font-bold">پروفایل مربی فعال نیست</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          هنوز به‌عنوان مربی تأیید نشده‌اید یا درخواست مربیگری ثبت نکرده‌اید.
        </p>
        {/* Single official apply path — Phase A3 */}
        <Button asChild className="h-11 rounded-xl">
          <Link href="/role/coach-apply?from=coach">درخواست مربیگری</Link>
        </Button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden
        >
          <div className="absolute -inset-e-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -inset-s-10 bottom-0 size-40 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
        </div>

        <div className="relative flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                پنل مربی
              </h1>
              {profileQ.data?.title ? (
                <Badge variant="secondary" className="text-[10px]">
                  {profileQ.data.title}
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              درخواست‌ها، هنرجویان و برنامه‌های شما
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl">
              <Link href="/coach/plans/new">
                <Plus className="size-4" />
                برنامه جدید
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-xl"
            >
              <Link href="/coach/requests">
                درخواست‌ها
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <StatsCards stats={stats} />

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">درخواست‌های در انتظار</h2>
          <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
            <Link href="/coach/requests">
              همه
              <ArrowLeft className="ms-1 size-3.5" />
            </Link>
          </Button>
        </div>

        {pendingQ.isError ? (
          <Card className="border-destructive/25 bg-destructive/5">
            <CardContent className="py-8 text-center text-sm text-destructive">
              دریافت درخواست‌ها ممکن نشد
            </CardContent>
          </Card>
        ) : pendingItems.length === 0 ? (
          <CoachEmptyState type="requests" />
        ) : (
          <ul className="space-y-2.5">
            {pendingItems.map((req, i) => (
              <motion.li
                key={req.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.2) }}
              >
                <RequestCard
                  request={req}
                  onChanged={() => {
                    void pendingQ.refetch();
                    void activeClientsQ.refetch();
                  }}
                />
              </motion.li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-2 sm:grid-cols-2">
        <QuickLink
          href="/coach/clients"
          icon={Users}
          title="هنرجویان"
          subtitle="مدیریت هنرجوها"
        />
        <QuickLink
          href="/coach/plans"
          icon={FileText}
          title="برنامه‌های من"
          subtitle="تمرین و تغذیه"
        />
      </section>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 transition-colors",
        "hover:border-primary/30 hover:bg-primary/5",
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-[11px] text-muted-foreground">
          {subtitle}
        </span>
      </span>
      <ArrowUpRight className="ms-auto size-4 text-muted-foreground" />
    </Link>
  );
}
