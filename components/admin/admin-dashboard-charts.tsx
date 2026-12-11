/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Doughnut, Bar } from "react-chartjs-2";
import type { ChartOptions, TooltipItem } from "chart.js";
import "@/lib/chart-setup";
import type { AdminOverviewSnapshot } from "@/features/admin/overview-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Labels                                                                     */
/* -------------------------------------------------------------------------- */

const ROLE_LABELS: Record<string, string> = {
  USER: "کاربر",
  COACH: "مربی",
  STORE: "فروشنده",
  ADMIN: "ادمین",
  SUPERADMIN: "سوپرادمین",
  AUTHOR: "نویسنده",
  other: "سایر",
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
  other: "سایر",
};

function faNum(n: number) {
  return n.toLocaleString("fa-IR");
}

/* -------------------------------------------------------------------------- */
/* Theme tokens                                                               */
/* -------------------------------------------------------------------------- */

const FALLBACK_TOKENS = {
  primary: "oklch(0.73 0.19 45)", // orange
  foreground: "oklch(0.145 0 0)",
  mutedForeground: "oklch(0.556 0 0)",
  border: "oklch(0.922 0 0)",
  popover: "oklch(1 0 0)",
  popoverForeground: "oklch(0.145 0 0)",
};

type Tokens = typeof FALLBACK_TOKENS;

function readTokens(): Tokens {
  if (typeof window === "undefined") return FALLBACK_TOKENS;
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) =>
    cs.getPropertyValue(name).trim() || fallback;

  return {
    primary: get("--primary", FALLBACK_TOKENS.primary),
    foreground: get("--foreground", FALLBACK_TOKENS.foreground),
    mutedForeground: get("--muted-foreground", FALLBACK_TOKENS.mutedForeground),
    border: get("--border", FALLBACK_TOKENS.border),
    popover: get("--popover", FALLBACK_TOKENS.popover),
    popoverForeground: get(
      "--popover-foreground",
      FALLBACK_TOKENS.popoverForeground,
    ),
  };
}

function useResolvedColors() {
  const [tokens, setTokens] = useState<Tokens>(readTokens);

  useEffect(() => {
    setTokens(readTokens());
    const observer = new MutationObserver(() => setTokens(readTokens()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    return () => observer.disconnect();
  }, []);

  return tokens;
}

function withAlpha(color: string, alpha: number): string {
  return `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`;
}

/* -------------------------------------------------------------------------- */
/* Categorical palette — orange-led                                           */
/* -------------------------------------------------------------------------- */

/**
 * Series palette:
 *  - Orange (primary) stays the hero for the largest / most important slice.
 *  - Companion hues are picked to be distinct from orange but harmonious:
 *    teal, indigo, amber, rose, slate. All expressed with moderate opacity
 *    so they read consistently on light/dark card surfaces.
 */
function buildPalette(primary: string) {
  return {
    orange: withAlpha(primary, 0.92),
    orangeSoft: withAlpha(primary, 0.55),
    teal: "oklch(0.72 0.13 195)", // cool contrast against orange
    indigo: "oklch(0.62 0.15 275)", // deep cool
    amber: "oklch(0.82 0.14 85)", // warm sibling
    rose: "oklch(0.68 0.16 15)", // warm accent
    slate: "oklch(0.65 0.02 250)", // neutral fallback
  };
}

/* -------------------------------------------------------------------------- */
/* Options                                                                    */
/* -------------------------------------------------------------------------- */

function doughnutOptions(t: Tokens): ChartOptions<"doughnut"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "62%",
    plugins: {
      legend: {
        position: "bottom",
        rtl: true,
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          pointStyle: "circle",
          padding: 14,
          font: { size: 11, family: "inherit" },
          color: t.mutedForeground,
        },
      },
      title: { display: false },
      tooltip: {
        rtl: true,
        backgroundColor: t.popover,
        titleColor: t.foreground,
        bodyColor: t.popoverForeground,
        borderColor: t.border,
        borderWidth: 1,
        titleFont: { size: 12, family: "inherit" },
        bodyFont: { size: 12, family: "inherit" },
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          label: (ctx: TooltipItem<"doughnut">) => {
            const value = Number(ctx.raw ?? 0);
            const data = ctx.dataset.data as number[];
            const sum = data.reduce((a, b) => a + Number(b), 0) || 1;
            const pct = Math.round((value / sum) * 100);
            return ` ${ctx.label}: ${faNum(value)} (${faNum(pct)}٪)`;
          },
        },
      },
    },
  };
}

function barOptions(t: Tokens): ChartOptions<"bar"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        rtl: true,
        backgroundColor: t.popover,
        titleColor: t.foreground,
        bodyColor: t.popoverForeground,
        borderColor: t.border,
        borderWidth: 1,
        titleFont: { size: 12, family: "inherit" },
        bodyFont: { size: 12, family: "inherit" },
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          label: (ctx: TooltipItem<"bar">) => ` ${faNum(Number(ctx.raw ?? 0))}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 11, family: "inherit" },
          color: t.mutedForeground,
        },
        border: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
          font: { size: 11, family: "inherit" },
          color: t.mutedForeground,
          callback: (v) => faNum(Number(v)),
        },
        grid: { color: withAlpha(t.border, 0.5) },
        border: { display: false },
      },
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                      */
/* -------------------------------------------------------------------------- */

function ChartShell({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden border-border", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold tracking-tight">
          {title}
        </CardTitle>
        {subtitle ? (
          <p className="line-clamp-1 text-[11px] text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="h-64 p-4 pt-0 sm:h-72">{children}</CardContent>
    </Card>
  );
}

function EmptyChart({
  message = "داده‌ای برای نمایش نیست",
}: {
  message?: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 text-xs text-muted-foreground">
      <span className="tabular-nums opacity-60">—</span>
      <span>{message}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

type Props = { data: AdminOverviewSnapshot };

export function AdminDashboardCharts({ data }: Props) {
  const t = useResolvedColors();
  const palette = useMemo(() => buildPalette(t.primary), [t.primary]);

  const roleEntries = useMemo(
    () => Object.entries(data.roleBreakdown).filter(([, v]) => v > 0),
    [data.roleBreakdown],
  );
  const statusEntries = useMemo(
    () => Object.entries(data.statusBreakdown).filter(([, v]) => v > 0),
    [data.statusBreakdown],
  );

  // Roles: USER is the dominant / main role -> orange hero.
  // Others take the companion hues in the order they appear.
  const roleChart = useMemo(() => {
    const hues = [
      palette.orange, // main actor
      palette.indigo, // coach
      palette.teal, // store
      palette.amber, // admin-ish
      palette.rose,
      palette.slate,
      withAlpha(t.primary, 0.35),
    ];
    return {
      labels: roleEntries.map(([k]) => ROLE_LABELS[k] ?? k),
      datasets: [
        {
          data: roleEntries.map(([, v]) => v),
          backgroundColor: hues.slice(0, roleEntries.length),
          borderColor: t.popover,
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  }, [roleEntries, palette, t.popover, t.primary]);

  // Statuses: ACTIVE is the "healthy" state -> teal (reads as success),
  // SUSPENDED -> amber, DELETED -> slate. Orange is reserved for KPIs
  // so it doesn't compete here.
  const statusChart = useMemo(() => {
    const hues = [palette.teal, palette.amber, palette.slate, palette.rose];
    return {
      labels: statusEntries.map(([k]) => STATUS_LABELS[k] ?? k),
      datasets: [
        {
          data: statusEntries.map(([, v]) => v),
          backgroundColor: hues.slice(0, statusEntries.length),
          borderColor: t.popover,
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  }, [statusEntries, palette, t.popover]);

  // Product bar: keep the "pending -> approved -> featured" progression but
  // don't make it monochrome. Pending = amber (needs action), approved = teal
  // (healthy), featured = orange (hero/promoted) — orange carries the
  // "featured/important" semantic here.
  const productBar = useMemo(
    () => ({
      labels: ["در انتظار", "تأییدشده", "ویژه"],
      datasets: [
        {
          label: "محصولات",
          data: [
            data.products.PENDING,
            data.products.APPROVED,
            data.products.featured,
          ],
          backgroundColor: [palette.amber, palette.teal, palette.orange],
          borderRadius: 10,
          maxBarThickness: 56,
          borderSkipped: false as const,
        },
      ],
    }),
    [data.products, palette],
  );

  // Support bar: 4 distinct series -> 4 distinct hues, orange reserved for the
  // most actionable item ("open reports" / alerts).
  const supportBar = useMemo(
    () => ({
      labels: ["تیکت کل", "تیکت باز", "گزارش کل", "گزارش باز"],
      datasets: [
        {
          label: "پشتیبانی",
          data: [
            data.tickets.total,
            data.tickets.pending + data.tickets.open,
            data.reports.total,
            data.reports.pending,
          ],
          backgroundColor: [
            palette.indigo, // tickets total
            palette.teal, // tickets open
            palette.amber, // reports total
            palette.orange, // reports open (urgent)
          ],
          borderRadius: 10,
          maxBarThickness: 56,
          borderSkipped: false as const,
        },
      ],
    }),
    [data.tickets, data.reports, palette],
  );

  const roleTotal = roleEntries.reduce((s, [, v]) => s + v, 0);
  const statusTotal = statusEntries.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartShell
        title="توزیع نقش کاربران"
        subtitle={
          roleTotal > 0
            ? `بر اساس ${faNum(roleTotal)} کاربر در نمونهٔ لیست`
            : undefined
        }
      >
        {roleEntries.length === 0 ? (
          <EmptyChart />
        ) : (
          <Doughnut data={roleChart} options={doughnutOptions(t)} />
        )}
      </ChartShell>

      <ChartShell
        title="وضعیت حساب‌ها"
        subtitle={
          statusTotal > 0
            ? `بر اساس ${faNum(statusTotal)} کاربر در نمونهٔ لیست`
            : undefined
        }
      >
        {statusEntries.length === 0 ? (
          <EmptyChart />
        ) : (
          <Doughnut data={statusChart} options={doughnutOptions(t)} />
        )}
      </ChartShell>

      <ChartShell
        title="محصولات فروشگاه"
        subtitle={`در انتظار ${faNum(data.products.PENDING)} · تأیید ${faNum(data.products.APPROVED)} · ویژه ${faNum(data.products.featured)}`}
      >
        <Bar data={productBar} options={barOptions(t)} />
      </ChartShell>

      <ChartShell
        title="پشتیبانی و گزارش‌ها"
        subtitle={`تیکت ${faNum(data.tickets.total)} · گزارش ${faNum(data.reports.total)}`}
      >
        <Bar data={supportBar} options={barOptions(t)} />
      </ChartShell>
    </div>
  );
}
