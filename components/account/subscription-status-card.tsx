"use client";

/**
 * Billing subscription status — driven by GET /subscription/my
 */

import Link from "next/link";
import { Crown, CalendarClock, Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMyActiveSubscription } from "@/features/subscription/hooks";
import type { BackendSubscriptionStatus } from "@/features/subscription/types";
import { cn } from "@/lib/utils";

const STATUS_FA: Record<BackendSubscriptionStatus, string> = {
  PENDING: "در انتظار پرداخت",
  ACTIVE: "فعال",
  EXPIRED: "منقضی",
  CANCELLED: "لغو شده",
  TRIALING: "دوره آزمایشی",
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

export function SubscriptionStatusCard() {
  const subQ = useMyActiveSubscription(true);
  const sub = subQ.data ?? null;
  const plan = sub?.plan ?? null;
  const isLive = sub?.status === "ACTIVE" || sub?.status === "TRIALING";

  return (
    <Card
      className={cn(
        "overflow-hidden border-border bg-card/80 backdrop-blur-sm transition-shadow dark:bg-card/60",
        isLive &&
          "ring-1 ring-primary/25 hover:shadow-md hover:shadow-primary/5",
      )}
    >
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-muted-foreground">وضعیت اشتراک</p>
            <div className="flex items-center gap-2">
              <Crown
                className={cn(
                  "size-5 shrink-0",
                  isLive ? "text-primary" : "text-muted-foreground",
                )}
                aria-hidden
              />
              <h2 className="truncate text-lg font-bold text-foreground">
                {plan?.title ?? (subQ.isLoading ? "…" : "بدون اشتراک")}
              </h2>
            </div>
          </div>
          {subQ.isLoading ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : sub ? (
            <Badge
              variant="outline"
              className={cn(
                "h-6 shrink-0 text-[10px]",
                isLive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                  : "border-border bg-muted text-muted-foreground",
              )}
            >
              {STATUS_FA[sub.status]}
            </Badge>
          ) : null}
        </div>

        {sub?.endsAt ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5 shrink-0" aria-hidden />
            <span>تا {formatDate(sub.endsAt)}</span>
          </div>
        ) : null}

        <Button asChild variant="outline" className="h-10 w-full rounded-xl">
          <Link href="/checkout">
            {isLive ? "مدیریت / تغییر اشتراک" : "خرید اشتراک"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
