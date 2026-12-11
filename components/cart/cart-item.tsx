"use client";

import Image from "next/image";
import { Minus, Plus, Trash2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CartItem } from "@/features/cart/types";
import { useRemoveCartItem, useUpdateCartItem } from "@/features/cart/hooks";
import { cn } from "@/lib/utils";

export function CartItemRow({ item }: { item: CartItem }) {
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();

  const busy =
    (update.isPending && update.variables?.itemId === item.id) ||
    (remove.isPending && remove.variables === item.id);

  const dec = () => {
    if (item.quantity <= 1) {
      remove.mutate(item.id);
      return;
    }
    update.mutate({
      itemId: item.id,
      payload: { quantity: item.quantity - 1 },
    });
  };

  const inc = () => {
    update.mutate({
      itemId: item.id,
      payload: { quantity: item.quantity + 1 },
    });
  };

  return (
    <div
      className={cn(
        "flex gap-3 rounded-2xl border border-border bg-card p-3 sm:gap-4 sm:p-4",
        busy && "opacity-70",
      )}
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-24">
        {item.product.imageUrl ? (
          <Image
            src={item.product.imageUrl}
            alt={item.product.title}
            fill
            className="object-contain p-1.5"
            sizes="96px"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
            بدون تصویر
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold leading-snug">
            {item.product.title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {item.variant.name}
            {item.variant.colorName ? ` · ${item.variant.colorName}` : ""}
          </p>
          <p className="mt-1 text-sm font-bold tabular-nums">
            {item.totalPrice.toLocaleString("fa-IR")}{" "}
            <span className="text-[11px] font-medium text-muted-foreground">
              تومان
            </span>
          </p>
          {item.totalDiscount > 0 ? (
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
              تخفیف {item.totalDiscount.toLocaleString("fa-IR")} تومان
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-0.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 rounded-lg"
              disabled={busy}
              onClick={dec}
              aria-label="کاهش تعداد"
            >
              {item.quantity <= 1 ? (
                <Trash2 className="size-3.5 text-destructive" />
              ) : (
                <Minus className="size-3.5" />
              )}
            </Button>
            <span className="min-w-8 text-center text-sm font-medium tabular-nums">
              {item.quantity.toLocaleString("fa-IR")}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 rounded-lg"
              disabled={busy}
              onClick={inc}
              aria-label="افزایش تعداد"
            >
              <Plus className="size-3.5" />
            </Button>
          </div>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 text-destructive hover:text-destructive"
            disabled={busy}
            onClick={() => remove.mutate(item.id)}
            aria-label="حذف از سبد"
          >
            {remove.isPending && remove.variables === item.id ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
