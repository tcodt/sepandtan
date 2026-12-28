"use client";

/**
 * Current subscription card — GET /subscription/my (real API)
 * Used under components/plans and components/dashboard
 */

import Link from "next/link";
import { Crown, Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMyActiveSubscription } from "@/features/subscription/hooks";
import type { BackendSubscriptionStatus } from "@/features/subscription/types";
import { formatPriceFa } from "@/lib/price";
import { cn } from "@/lib/utils";

const STATUS_FA: Record<BackendSubscriptionStatus, string> = {
  PENDING: "در انتظار پرداخت",
  ACTIVE: "فعال",
  EXPIRED: "منقضی",
  CANCELLED: "لغو شده",
  TRIALING: "دوره آزمایشی",
};

const STATUS_STYLE: Record<BackendSubscriptionStatus, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  ACTIVE:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  EXPIRED: "border-border bg-muted text-muted-foreground",
  CANCELLED: "border-border bg-muted text-muted-foreground",
  TRIALING: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

export function ActivePlanCard() {
  const subQ = useMyActiveSubscription(true);
  const sub = subQ.data ?? null;
  const plan = sub?.plan ?? null;
  const loading = subQ.isLoading;

  const isActive = sub?.status === "ACTIVE" || sub?.status === "TRIALING";

  return (
    <Card className="border-border/70 bg-card/80 backdrop-blur-sm dark:bg-card/60">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10">
            <Crown className="size-4 text-primary" aria-hidden />
          </div>
          <CardTitle className="text-base">اشتراک فعلی</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
          </div>
        ) : !sub ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              اشتراک فعالی ندارید. برای امکانات بیشتر یک پلن انتخاب کنید.
            </p>
            <Button asChild className="h-10 w-full rounded-xl font-semibold">
              <Link href="/checkout">مشاهده اشتراک‌ها</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">وضعیت</span>
              <Badge
                variant="outline"
                className={cn(
                  "h-6 text-[10px] font-medium",
                  STATUS_STYLE[sub.status],
                )}
              >
                {STATUS_FA[sub.status]}
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">پلن</span>
              <span className="text-start font-medium text-foreground">
                {plan?.title ?? "—"}
              </span>
            </div>

            {plan ? (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">قیمت</span>
                <span className="font-medium tabular-nums text-primary">
                  {formatPriceFa(plan.price)} تومان
                </span>
              </div>
            ) : null}

            {(sub.startsAt || sub.endsAt) && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">بازه</span>
                <span className="text-start text-xs text-muted-foreground">
                  {formatDate(sub.startsAt) ?? "—"}
                  {sub.endsAt ? ` تا ${formatDate(sub.endsAt)}` : ""}
                </span>
              </div>
            )}

            <Button
              asChild
              variant="outline"
              size="sm"
              className="mt-1 h-10 w-full rounded-xl"
            >
              <Link
                href={
                  plan?.id
                    ? `/checkout?plan=${encodeURIComponent(plan.id)}`
                    : "/checkout"
                }
              >
                {isActive ? "مدیریت / تغییر پلن" : "ارتقای اشتراک"}
              </Link>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
