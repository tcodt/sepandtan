"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  totalItems: number;
  totalPrice: number;
  isFetching?: boolean;
  className?: string;
};

export function CartSummary({
  totalItems,
  totalPrice,
  isFetching,
  className,
}: Props) {
  return (
    <div
      className={cn(
        "sticky bottom-4 z-10 space-y-4 rounded-2xl border border-border bg-card/95 p-4 shadow-lg shadow-black/5 backdrop-blur-md sm:bottom-6 sm:p-5",
        className,
      )}
    >
      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">تعداد اقلام</span>
          <span className="font-medium tabular-nums">
            {totalItems.toLocaleString("fa-IR")}
            {isFetching ? (
              <Loader2 className="ms-1 inline size-3 animate-spin opacity-60" />
            ) : null}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-border/60 pt-2">
          <span className="text-muted-foreground">جمع کل</span>
          <span className="text-lg font-bold tabular-nums tracking-tight">
            {totalPrice.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-medium text-muted-foreground">
              تومان
            </span>
          </span>
        </div>
      </div>

      <Button asChild className="h-11 w-full text-base font-semibold">
        <Link href="/store/checkout">ادامه و ثبت سفارش</Link>
      </Button>

      <p className="text-center text-[11px] text-muted-foreground">
        هزینه ارسال در مرحلهٔ بعد بر اساس آدرس محاسبه می‌شود
      </p>
    </div>
  );
}
