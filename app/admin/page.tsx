"use client";

import Link from "next/link";
import {
  Users,
  UserCheck,
  Store,
  ArrowLeft,
  LayoutDashboard,
  TrendingUp,
  Package,
  Ticket,
  Flag,
  RefreshCw,
  AlertTriangle,
  Tags,
  Loader2,
  Wallet,
  CreditCard,
  ClipboardList,
  MessageSquare,
  Shield,
  Award,
  MapPinned,
  ShoppingBag,
  Bell,
  ChevronLeft,
} from "lucide-react";

import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";

import "swiper/css";
import "swiper/css/free-mode";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAdminOverview } from "@/features/admin/overview-hooks";
import { AdminDashboardCharts } from "@/components/admin/admin-dashboard-charts";

type Tone = "sky" | "emerald" | "violet" | "amber" | "rose";

type AdminSection = {
  href: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  ring: string;
  badge?: string | number | null;
  urgent?: boolean;
};

type AttentionItem = {
  href: string;
  label: string;
  count: number;
  tone: Tone;
  icon: React.ComponentType<{ className?: string }>;
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const TONE_BG: Record<Tone, string> = {
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  href,
  loading,
  highlight,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: Tone;
  href?: string;
  loading?: boolean;
  highlight?: boolean;
}) {
  const body = (
    <Card
      className={cn(
        "h-full border-border transition-all duration-200",
        href &&
          "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md",
        highlight && "border-amber-500/40 bg-amber-500/5",
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
            {loading ? "…" : value}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {hint}
          </p>
        </div>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            TONE_BG[tone],
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      </CardContent>
    </Card>
  );

  if (!href) return body;
  return (
    <Link
      href={href}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {body}
    </Link>
  );
}

function SectionCard({ section }: { section: AdminSection }) {
  const Icon = section.icon;
  return (
    <Link
      href={section.href}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <Card
        className={cn(
          "flex h-full flex-col border-border transition-all duration-200",
          "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-black/5",
          "ring-1 ring-transparent",
          section.ring,
        )}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold text-foreground">
                {section.title}
              </CardTitle>
              {section.badge != null &&
              section.badge !== "" &&
              section.badge !== 0 ? (
                <Badge
                  variant={section.urgent ? "destructive" : "secondary"}
                  className="tabular-nums text-[10px]"
                >
                  {typeof section.badge === "number"
                    ? fa(section.badge)
                    : section.badge}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {section.description}
            </p>
          </div>
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              section.accent,
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
        </CardHeader>
        <CardContent className="mt-auto pt-0">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary opacity-80 transition group-hover:opacity-100">
            ورود
            <ArrowLeft className="size-3.5" aria-hidden />
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

function AttentionPanel({ items }: { items: AttentionItem[] }) {
  const actionable = items.filter((i) => i.count > 0);
  if (actionable.length === 0) {
    return (
      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardContent className="flex items-center gap-3 p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Shield className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              صف بررسی خالی است
            </p>
            <p className="text-xs text-muted-foreground">
              مورد فوری برای تأیید در حال حاضر وجود ندارد.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-amber-500/25 bg-amber-500/5">
      <CardHeader className="flex flex-row items-center gap-2 pb-2">
        <Bell className="size-4 text-amber-600 dark:text-amber-400" />
        <CardTitle className="text-sm font-semibold">نیاز به توجه</CardTitle>
        <Badge variant="outline" className="ms-auto tabular-nums text-[10px]">
          {fa(actionable.reduce((s, i) => s + i.count, 0))} مورد
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {actionable.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/80 px-3 py-2.5 transition hover:border-primary/30 hover:bg-card"
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg",
                  TONE_BG[item.tone],
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{item.label}</p>
                <p className="text-[11px] tabular-nums text-muted-foreground">
                  {fa(item.count)} مورد
                </p>
              </div>
              <ChevronLeft className="size-4 text-muted-foreground" />
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminOverview();

  const pendingCoaches = data?.pendingCoaches ?? 0;
  const pendingStores = data?.pendingStores ?? 0;
  const pendingProducts = data?.products.PENDING ?? 0;
  const openTickets = (data?.tickets.pending ?? 0) + (data?.tickets.open ?? 0);
  const pendingReports = data?.reports.pending ?? 0;

  const attention: AttentionItem[] = [
    {
      href: "/admin/coaches",
      label: "درخواست مربی",
      count: pendingCoaches,
      tone: "emerald",
      icon: UserCheck,
    },
    {
      href: "/admin/stores",
      label: "درخواست فروشگاه",
      count: pendingStores,
      tone: "violet",
      icon: Store,
    },
    {
      href: "/admin/products",
      label: "محصول در انتظار",
      count: pendingProducts,
      tone: "amber",
      icon: Package,
    },
    {
      href: "/admin/tickets",
      label: "تیکت باز",
      count: openTickets,
      tone: "sky",
      icon: Ticket,
    },
    {
      href: "/admin/reports",
      label: "گزارش در انتظار",
      count: pendingReports,
      tone: "rose",
      icon: Flag,
    },
  ];

  const kpis = [
    {
      label: "کاربران",
      value: fa(data?.usersTotal ?? 0),
      hint: "کل ثبت‌نام‌ها",
      icon: Users,
      tone: "sky" as Tone,
      href: "/admin/users",
    },
    {
      label: "مربی در انتظار",
      value: fa(pendingCoaches),
      hint: "نیاز به بررسی",
      icon: UserCheck,
      tone: "emerald" as Tone,
      href: "/admin/coaches",
      highlight: pendingCoaches > 0,
    },
    {
      label: "فروشنده در انتظار",
      value: fa(pendingStores),
      hint: "نیاز به بررسی",
      icon: Store,
      tone: "violet" as Tone,
      href: "/admin/stores",
      highlight: pendingStores > 0,
    },
    {
      label: "محصول در انتظار",
      value: fa(pendingProducts),
      hint: `کل: ${fa(data?.products.total ?? 0)}`,
      icon: Package,
      tone: "amber" as Tone,
      href: "/admin/products",
      highlight: pendingProducts > 0,
    },
    {
      label: "تیکت‌ها",
      value: fa(data?.tickets.total ?? 0),
      hint: `باز: ${fa(openTickets)}`,
      icon: Ticket,
      tone: "sky" as Tone,
      href: "/admin/tickets",
      highlight: openTickets > 0,
    },
    {
      label: "گزارش‌ها",
      value: fa(data?.reports.total ?? 0),
      hint: `در انتظار: ${fa(pendingReports)}`,
      icon: Flag,
      tone: "rose" as Tone,
      href: "/admin/reports",
      highlight: pendingReports > 0,
    },
  ];

  const sections: AdminSection[] = [
    {
      href: "/admin/users",
      title: "کاربران",
      description: "نقش، وضعیت و مدیریت حساب",
      icon: Users,
      accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      ring: "group-hover:ring-sky-500/30",
      badge: data?.usersTotal ?? null,
    },
    {
      href: "/admin/coaches",
      title: "مربیان",
      description: "تأیید یا رد درخواست مربیگری",
      icon: UserCheck,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      ring: "group-hover:ring-emerald-500/30",
      badge: pendingCoaches || null,
      urgent: pendingCoaches > 0,
    },
    {
      href: "/admin/stores",
      title: "فروشندگان",
      description: "بررسی درخواست‌های فروشگاهی",
      icon: Store,
      accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      ring: "group-hover:ring-violet-500/30",
      badge: pendingStores || null,
      urgent: pendingStores > 0,
    },
    {
      href: "/admin/products",
      title: "محصولات",
      description: "تأیید، ویژه و مدیریت کاتالوگ",
      icon: Package,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      ring: "group-hover:ring-amber-500/30",
      badge: pendingProducts || null,
      urgent: pendingProducts > 0,
    },
    {
      href: "/admin/orders",
      title: "سفارش‌ها",
      description: "سفارش و تسویه فروشگاه",
      icon: ShoppingBag,
      accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      ring: "group-hover:ring-sky-500/30",
    },
    {
      href: "/admin/wallet",
      title: "کیف پول",
      description: "تراکنش‌ها و برداشت‌ها",
      icon: Wallet,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      ring: "group-hover:ring-emerald-500/30",
    },
    {
      href: "/admin/subscriptions",
      title: "اشتراک‌ها",
      description: "وضعیت اشتراک کاربران",
      icon: CreditCard,
      accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      ring: "group-hover:ring-violet-500/30",
    },
    {
      href: "/admin/plan-requests",
      title: "درخواست برنامه",
      description: "چرخه درخواست کاربر و مربی",
      icon: ClipboardList,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      ring: "group-hover:ring-amber-500/30",
    },
    {
      href: "/admin/tickets",
      title: "تیکت‌ها",
      description: "پشتیبانی کاربران",
      icon: Ticket,
      accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      ring: "group-hover:ring-sky-500/30",
      badge: openTickets || null,
      urgent: openTickets > 0,
    },
    {
      href: "/admin/reviews",
      title: "نظرات",
      description: "نظرات محصول و مربی",
      icon: MessageSquare,
      accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      ring: "group-hover:ring-rose-500/30",
    },
    {
      href: "/admin/reports",
      title: "گزارش‌ها",
      description: "گزارش تخلف سفارش/فروشنده",
      icon: Flag,
      accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      ring: "group-hover:ring-rose-500/30",
      badge: pendingReports || null,
      urgent: pendingReports > 0,
    },
    {
      href: "/admin/categories",
      title: "دسته‌بندی‌ها",
      description: "درخت دسته فروشگاه",
      icon: Tags,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      ring: "group-hover:ring-amber-500/30",
    },
    {
      href: "/admin/certifications",
      title: "گواهی‌ها",
      description: "تأیید مدارک مربیان",
      icon: Shield,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      ring: "group-hover:ring-emerald-500/30",
    },
    {
      href: "/admin/achievements",
      title: "دستاوردها",
      description: "تأیید افتخارات مربی",
      icon: Award,
      accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      ring: "group-hover:ring-violet-500/30",
    },
    {
      href: "/admin/province",
      title: "استان و شهر",
      description: "جغرافیای آدرس‌ها",
      icon: MapPinned,
      accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      ring: "group-hover:ring-sky-500/30",
    },
    {
      href: "/admin/subscription-plans",
      title: "پلن‌های اشتراک",
      description: "تعریف پلن کاربر/مربی/فروشنده",
      icon: CreditCard,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      ring: "group-hover:ring-amber-500/30",
    },
  ];

  const fetchedLabel = data?.fetchedAt
    ? new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(data.fetchedAt))
    : null;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <LayoutDashboard className="size-5 text-primary" aria-hidden />
            داشبورد ادمین
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            نمای کلی پلتفرم، صف تأییدها و دسترسی سریع به بخش‌ها
            {fetchedLabel ? (
              <span className="ms-1 text-[11px] opacity-80">
                · به‌روز {fetchedLabel}
              </span>
            ) : null}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 self-start"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          {isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          به‌روزرسانی
        </Button>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت آمار داشبورد ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <>
          {/* Attention */}
          {!isLoading && data ? (
            <section aria-label="نیاز به توجه">
              <AttentionPanel items={attention} />
            </section>
          ) : null}

          {/* KPIs — mobile swiper */}
          <section aria-label="شاخص‌های کلیدی" className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">شاخص‌های کلیدی</h2>
            </div>

            {/* Mobile / tablet: full-bleed swiper with edge peek */}
            <div className="relative lg:hidden">
              <Swiper
                modules={[FreeMode]}
                freeMode
                spaceBetween={12}
                slidesPerView={1.15}
                breakpoints={{
                  380: { slidesPerView: 1.4 },
                  480: { slidesPerView: 1.8 },
                  640: { slidesPerView: 2.4 },
                }}
                className={cn(
                  // full-bleed: cancel page padding on mobile (px-4) and sm (px-6)
                  "-mx-4 px-4 sm:-mx-6 sm:px-6",
                  "[&_.swiper-slide]:h-auto",
                )}
              >
                {kpis.map((kpi) => (
                  <SwiperSlide key={kpi.label} className="h-auto! py-2">
                    <div className="min-h-26">
                      <StatCard {...kpi} loading={isLoading} />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>

              {/* Edge fade to hint scrollability — pointer-events-none so it doesn't block taps */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-linear-to-l from-background to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-linear-to-r from-background to-transparent" />
            </div>

            {/* Desktop grid unchanged */}
            <div className="hidden gap-3 lg:grid lg:grid-cols-3 xl:grid-cols-6">
              {kpis.map((kpi) => (
                <StatCard key={kpi.label} {...kpi} loading={isLoading} />
              ))}
            </div>
          </section>

          {/* Charts */}
          <section aria-label="نمودارها" className="min-w-0 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">تحلیل سریع</h2>
            </div>
            {isLoading || !data ? (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-card">
                <Loader2 className="size-8 animate-spin text-primary" />
              </div>
            ) : (
              <AdminDashboardCharts data={data} />
            )}
            {data?.partialErrors?.length ? (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                برخی آمارها ناقص بارگذاری شدند: {data.partialErrors.join(" · ")}
              </p>
            ) : null}
          </section>

          {/* Sections grid */}
          <section aria-label="بخش‌های مدیریت" className="min-w-0 space-y-3">
            <div className="flex items-center gap-2">
              <LayoutDashboard className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">بخش‌های مدیریت</h2>
            </div>

            {/* Mobile / tablet: full-bleed swiper with edge peek */}
            <div className="relative -mx-4 px-4 py-2 sm:-mx-6 sm:px-6 lg:hidden">
              <Swiper
                modules={[FreeMode]}
                freeMode
                spaceBetween={12}
                slidesPerView={1.15}
                breakpoints={{
                  380: { slidesPerView: 1.4 },
                  480: { slidesPerView: 1.8 },
                  640: { slidesPerView: 2.4 },
                }}
                className="[&_.swiper-slide]:h-auto"
              >
                {sections.map((section) => (
                  <SwiperSlide key={section.href} className="h-auto! py-2">
                    <div className="min-h-42">
                      <SectionCard section={section} />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>

              {/* Edge fade to hint scrollability */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-linear-to-l from-background to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-linear-to-r from-background to-transparent" />
            </div>

            {/* Desktop grid unchanged */}
            <div className="hidden gap-4 lg:grid lg:grid-cols-3 xl:grid-cols-4">
              {sections.map((section) => (
                <SectionCard key={section.href} section={section} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
