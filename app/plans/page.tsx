"use client";

/**
 * User training plans — real /user-plan only (no lib/api/plans db)
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, LayoutGrid } from "lucide-react";

import { PlansScreen } from "@/components/plans/plans-screen";
import {
  PositionBanners,
  BANNER_SLOTS,
} from "@/components/cms/position-banners";
import { useRequireAuth } from "@/hooks/use-require-auth";

export default function PlansPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: true,
    blockCoach: true,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-20 top-0 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex items-start gap-2">
            <Link
              href="/dashboard"
              className="-me-1 mt-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              aria-label="بازگشت"
            >
              <ChevronRight className="size-5" />
            </Link>
            <motion.div
              className="min-w-0 flex-1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <LayoutGrid className="size-3.5" aria-hidden />
                برنامه‌های تمرینی
              </span>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                برنامه‌های من
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                برنامه فعال و تاریخچه برنامه‌های تمرین و تغذیه از مربی یا سیستم
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <PositionBanners
          positions={BANNER_SLOTS.plans}
          layout="strip"
          className="px-0!"
        />
        <PlansScreen />
      </div>
    </div>
  );
}
