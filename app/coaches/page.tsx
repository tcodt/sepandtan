"use client";

/**
 * Public coaches catalog + pending plan-request badge
 * Catalog: GET /catalog/coach · Badge: GET /plan-request/my
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, FileText, Users } from "lucide-react";

import { CoachesList } from "@/components/coaches/coaches-list";
import {
  PositionBanners,
  BANNER_SLOTS,
} from "@/components/cms/position-banners";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useMyPlanRequests } from "@/features/plan-request/hooks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function CoachesPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: true,
  });
  const requestsQ = useMyPlanRequests(Boolean(isAuthenticated));

  const pendingCount =
    requestsQ.data?.filter((r) => r.status === "PENDING").length ?? 0;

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

        <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex items-start gap-2 sm:gap-3">
            <Link
              href="/dashboard"
              className="-me-1 shrink-0 rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              aria-label="بازگشت"
            >
              <ChevronRight className="size-5" />
            </Link>

            <div className="min-w-0 flex-1 space-y-2">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
              >
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <Users className="size-3.5" aria-hidden />
                  مربیان سپندتن
                </span>
                <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                  مربی مناسبت را پیدا کن
                </h1>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  پروفایل را ببین، درخواست برنامه بفرست و بعد از پذیرش مربی،
                  پرداخت را انجام بده.
                </p>
              </motion.div>
            </div>

            <Button
              asChild
              variant="outline"
              className="h-10 shrink-0 gap-1.5 rounded-xl"
            >
              <Link href="/coaches/requests">
                <FileText className="size-4" aria-hidden />
                <span className="hidden sm:inline">درخواست‌های من</span>
                {pendingCount > 0 ? (
                  <Badge
                    variant="secondary"
                    className="h-5 bg-primary/10 px-1.5 text-[10px] tabular-nums text-primary"
                  >
                    {pendingCount.toLocaleString("fa-IR")}
                  </Badge>
                ) : null}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <PositionBanners
          positions={BANNER_SLOTS.coaches}
          layout="strip"
          className="px-0!"
        />
        <CoachesList />
      </div>
    </div>
  );
}
