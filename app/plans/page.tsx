"use client";

/**
 * User training plans — real /user-plan only (no lib/api/plans db)
 */

import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";

import { PlansScreen } from "@/components/plans/plans-screen";
import { useRequireAuth } from "@/hooks/use-require-auth";

export default function PlansPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: true,
    blockCoach: true,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex items-start gap-2">
          <Link
            href="/account"
            className="-me-2 mt-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
            aria-label="بازگشت"
          >
            <ChevronRight className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <LayoutGrid className="size-4" aria-hidden />
              </span>
              <h1 className="text-xl font-bold sm:text-2xl">برنامه‌های من</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              برنامه فعال و تاریخچه برنامه‌های تمرینی و تغذیه
            </p>
          </div>
        </header>

        <PlansScreen />
      </div>
    </div>
  );
}
