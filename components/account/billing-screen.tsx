"use client";

import Link from "next/link";
import { ArrowRight, CreditCard, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import { usePayments } from "@/hooks/use-payments";

import { SubscriptionStatusCard } from "./subscription-status-card";
import { PaymentSummaryCard } from "./payment-summary-card";
import { PaymentHistoryList } from "./payment-history-list";
import { BillingEmptyState } from "./billing-empty-state";
import { HistorySkeleton, SummarySkeleton } from "./billing-skeleton";

export function BillingScreen() {
  const user = useUserStore((s) => s.user);
  const { payments, summary, isLoading, error, refetch, isEmpty } =
    usePayments();

  return (
    <div dir="rtl" className="min-h-dvh bg-muted/40">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 rounded-xl sm:size-11"
            >
              <Link href="/account" aria-label="بازگشت به حساب کاربری">
                <ArrowRight className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 truncate text-base font-semibold sm:text-lg">
                <CreditCard className="hidden size-4 text-primary sm:block" />
                مالی و اشتراک
              </h1>
              <p className="truncate text-[11px] text-muted-foreground">
                وضعیت اشتراک و تاریخچه پرداخت
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => void refetch()}
            disabled={isLoading}
            aria-label="بروزرسانی اطلاعات"
            className="size-10 shrink-0 rounded-xl sm:size-11"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </Button>
        </div>
      </header>

      <main
        aria-busy={isLoading}
        className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          <div className="space-y-4 sm:space-y-5 lg:col-span-1">
            <SubscriptionStatusCard
              tier={user?.subscriptionStatus}
              expiresAt={user?.subscriptionExpiresAt}
            />

            {isLoading ? <SummarySkeleton /> : null}

            {!isLoading && error ? (
              <div
                role="alert"
                className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-center"
              >
                <p className="text-sm text-destructive">{error}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refetch()}
                  className="rounded-xl"
                >
                  تلاش مجدد
                </Button>
              </div>
            ) : null}

            {!isLoading && !error && summary && summary.paymentCount > 0 ? (
              <PaymentSummaryCard
                totalPaid={summary.totalPaid}
                paymentCount={summary.paymentCount}
              />
            ) : null}

            <div className="rounded-2xl border border-border/70 bg-card/60 p-4 text-xs leading-relaxed text-muted-foreground">
              برای تغییر یا تمدید اشتراک می‌توانی از صفحهٔ پلن‌ها اقدام کنی.
              <Button asChild variant="link" className="h-auto p-0 text-xs">
                <Link href="/#plans"> مشاهده پلن‌ها</Link>
              </Button>
            </div>
          </div>

          <div className="space-y-4 sm:space-y-5 lg:col-span-2">
            {isLoading ? <HistorySkeleton /> : null}

            {!isLoading && !error && isEmpty ? <BillingEmptyState /> : null}

            {!isLoading && !error && !isEmpty ? (
              <PaymentHistoryList payments={payments} />
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
