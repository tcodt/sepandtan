"use client";

/**
 * Account subscription block — GET /subscription/my
 */

import Link from "next/link";
import { Crown, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

export function AccountSubscriptionSection() {
  const subQ = useMyActiveSubscription(true);
  const sub = subQ.data ?? null;
  const plan = sub?.plan ?? null;
  const isLive = sub?.status === "ACTIVE" || sub?.status === "TRIALING";

  return (
    <Card className="border-border/50 bg-linear-to-br from-primary/5 via-background/30 to-transparent backdrop-blur-sm">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Crown className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold">اشتراک شما</p>
              <p className="text-xs text-muted-foreground">
                وضعیت پلن و امکانات فعال
              </p>
            </div>
          </div>
          {subQ.isLoading ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : sub ? (
            <Badge
              variant="outline"
              className={cn(
                "h-6 text-[10px]",
                isLive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                  : "border-border bg-muted text-muted-foreground",
              )}
            >
              {STATUS_FA[sub.status]}
            </Badge>
          ) : (
            <Badge variant="outline" className="h-6 text-[10px]">
              بدون اشتراک
            </Badge>
          )}
        </div>

        {subQ.isLoading ? null : sub && plan ? (
          <div className="space-y-2 rounded-xl border border-border/60 bg-card/60 p-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">پلن</span>
              <span className="font-medium">{plan.title}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">مبلغ</span>
              <span className="font-medium tabular-nums text-primary">
                {formatPriceFa(plan.price)} تومان
              </span>
            </div>
            {plan.features?.length ? (
              <ul className="space-y-1 pt-1">
                {plan.features.slice(0, 4).map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-1.5 text-xs text-muted-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            هنوز اشتراک فعالی ندارید. با ارتقا به امکانات بیشتری دسترسی پیدا
            می‌کنید.
          </p>
        )}

        <Button asChild className="h-10 w-full rounded-xl font-semibold">
          <Link href="/checkout">
            {isLive ? "مدیریت / تغییر اشتراک" : "مشاهده و خرید اشتراک"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
