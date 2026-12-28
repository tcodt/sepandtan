"use client";

/**
 * Public coaches catalog + pending plan-request badge
 * Catalog: GET /catalog/coach · Badge: GET /plan-request/my
 */

import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";

import { CoachesList } from "@/components/coaches/coaches-list";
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
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-muted">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <header className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/dashboard"
            className="-me-2 shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-card/80 hover:text-foreground"
            aria-label="بازگشت"
          >
            <ChevronRight className="size-5 sm:size-6" />
          </Link>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-foreground sm:text-2xl lg:text-3xl">
              مربیان سپندتن
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              مربی مناسب را پیدا کن و درخواست برنامه بفرست
            </p>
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
        </header>

        <CoachesList />
      </div>
    </div>
  );
}
