"use client";

/**
 * Live plan card preview — visual language aligned with public CoachCard
 * (cover, hover lift, badges, price). Used on coach plan edit page.
 */

import { useState } from "react";
import {
  BadgeCheck,
  CameraOff,
  CheckCircle2,
  Clock,
  Dumbbell,
  Star,
  Utensils,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PlanKind } from "@/features/coach/plans/types";

export type PlanPreviewData = {
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  price: number;
  discountPrice?: number | null;
  kind: PlanKind;
  isPublished: boolean;
  durationWeeks?: number | null;
  avgRating?: number | null;
  countRating?: number | null;
};

function formatPrice(n: number) {
  if (!n || n <= 0) return "رایگان";
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m % 1 === 0 ? m.toLocaleString("fa-IR") : m.toFixed(1).replace(".", "٫")} میلیون`;
  }
  return `${n.toLocaleString("fa-IR")} تومان`;
}

type Props = {
  plan: PlanPreviewData;
  className?: string;
  /** Live preview label strip */
  showPreviewBadge?: boolean;
};

export function PlanPreviewCard({
  plan,
  className,
  showPreviewBadge = true,
}: Props) {
  const [imageError, setImageError] = useState(false);
  const KindIcon = plan.kind === "workout" ? Dumbbell : Utensils;
  const cover = plan.coverUrl?.trim() || null;
  const hasDiscount =
    plan.discountPrice != null &&
    plan.discountPrice > 0 &&
    plan.discountPrice < plan.price;

  return (
    <Card
      className={cn(
        "overflow-hidden border-border/50 bg-card/80 backdrop-blur-md",
        "transition-all duration-300",
        "hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5",
        className,
      )}
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-muted sm:aspect-5/4">
        {cover && !imageError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="size-full object-cover transition-transform duration-700 hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-linear-to-br from-primary/15 to-emerald-500/10 text-muted-foreground">
            {cover ? (
              <CameraOff className="size-8 opacity-40" />
            ) : (
              <KindIcon className="size-10 opacity-40" />
            )}
            <span className="text-[11px]">
              {cover ? "بارگذاری تصویر ممکن نشد" : "بدون کاور"}
            </span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
          {showPreviewBadge ? (
            <Badge className="rounded-full border-0 bg-background/85 text-[10px] text-foreground shadow-sm backdrop-blur">
              پیش‌نمایش عمومی
            </Badge>
          ) : (
            <span />
          )}
          <Badge
            variant="outline"
            className={cn(
              "rounded-full border-0 bg-background/85 text-[10px] shadow-sm backdrop-blur",
              plan.isPublished
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-amber-700 dark:text-amber-300",
            )}
          >
            {plan.isPublished ? (
              <CheckCircle2 className="me-1 size-3" />
            ) : (
              <Clock className="me-1 size-3" />
            )}
            {plan.isPublished ? "منتشرشده" : "پیش‌نویس"}
          </Badge>
        </div>
      </div>

      <CardContent className="space-y-2.5 p-3.5 sm:p-4">
        <div className="space-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-sm font-bold leading-snug sm:text-base">
              {plan.title.trim() || "عنوان برنامه"}
            </h3>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl",
                plan.kind === "workout"
                  ? "bg-primary/12 text-primary"
                  : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
              )}
            >
              <KindIcon className="size-4" />
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>
              {plan.kind === "workout" ? "برنامه تمرین" : "برنامه تغذیه"}
            </span>
            {plan.durationWeeks != null && plan.durationWeeks > 0 ? (
              <>
                <span>·</span>
                <span>{plan.durationWeeks.toLocaleString("fa-IR")} هفته</span>
              </>
            ) : null}
            {plan.avgRating != null &&
            plan.countRating != null &&
            plan.countRating > 0 ? (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="size-3 fill-amber-400 text-amber-400" />
                  {plan.avgRating.toLocaleString("fa-IR", {
                    maximumFractionDigits: 1,
                  })}
                </span>
              </>
            ) : null}
          </div>
        </div>

        {plan.description?.trim() ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {plan.description}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/70">بدون توضیح</p>
        )}

        <div className="flex flex-wrap gap-1">
          <Badge
            variant="secondary"
            className="rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-normal"
          >
            {plan.kind === "workout" ? "تمرین" : "تغذیه"}
          </Badge>
          {plan.isPublished ? (
            <Badge
              variant="secondary"
              className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-normal text-emerald-800 dark:text-emerald-300"
            >
              <BadgeCheck className="me-0.5 size-3" />
              قابل خرید
            </Badge>
          ) : null}
        </div>

        <div className="flex items-end justify-between border-t border-border/50 pt-2">
          <div>
            <p className="text-[10px] text-muted-foreground">
              {hasDiscount ? "با تخفیف" : "قیمت"}
            </p>
            <div className="flex items-baseline gap-1.5">
              <p className="text-sm font-bold tabular-nums">
                {formatPrice(hasDiscount ? plan.discountPrice! : plan.price)}
              </p>
              {hasDiscount ? (
                <p className="text-[11px] text-muted-foreground line-through tabular-nums">
                  {formatPrice(plan.price)}
                </p>
              ) : null}
            </div>
          </div>
          <span className="text-[11px] font-medium text-primary">
            پیش‌نمایش کارت
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
