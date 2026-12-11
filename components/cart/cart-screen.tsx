"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Loader2,
  ShoppingBag,
  Trash2,
  Package,
  AlertTriangle,
  Store,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCart, useClearCart } from "@/features/cart/hooks";
import type { StoreCartGroup } from "@/features/cart/types"; // adjust path
import { CartItemRow } from "./cart-item";
import { CartSummary } from "./cart-summary";

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

/* -------------------------------------------------------------------------- */
/* Per-store subtotal helpers                                                 */
/* -------------------------------------------------------------------------- */

function storeSubtotal(store: StoreCartGroup) {
  return store.items.reduce((sum, item) => sum + item.totalPrice, 0);
}

function storeItemCount(store: StoreCartGroup) {
  return store.items.reduce((sum, item) => sum + item.quantity, 0);
}

function storeDiscount(store: StoreCartGroup) {
  return store.items.reduce((sum, item) => sum + (item.totalDiscount ?? 0), 0);
}

/* -------------------------------------------------------------------------- */
/* Loading skeleton                                                           */
/* -------------------------------------------------------------------------- */

function CartSkeleton() {
  return (
    <div dir="rtl" className="min-h-dvh bg-muted/40 pb-28 sm:pb-10">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4 sm:h-16 sm:px-6">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
        <div className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <div className="space-y-2.5">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-36 w-full rounded-xl" />
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Store header row                                                           */
/* -------------------------------------------------------------------------- */

function StoreGroupHeader({ store }: { store: StoreCartGroup }) {
  const subtotal = storeSubtotal(store);
  const count = storeItemCount(store);
  const discount = storeDiscount(store);

  return (
    <div className="flex items-center justify-between gap-2 px-0.5">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Store className="size-3.5" aria-hidden />
        </span>
        <Link
          href={`/store/${store.storeSlug}`}
          className="group flex min-w-0 items-center gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <h2 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
            {store.storeName}
          </h2>
          <ExternalLink className="size-3 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
        </Link>
      </div>
      <div className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums text-muted-foreground">
        <span>{fa(count)} قلم</span>
        {discount > 0 ? (
          <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
            {fa(discount)} تخفیف
          </span>
        ) : null}
        <span className="font-medium text-foreground">
          {fa(subtotal)} تومان
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

export function CartScreen() {
  const { data: cart, isLoading, isError, isFetching, refetch } = useCart();
  const clearCart = useClearCart();
  const [confirmClear, setConfirmClear] = useState(false);

  if (isLoading) return <CartSkeleton />;

  if (isError) {
    return (
      <div
        dir="rtl"
        className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10">
          <AlertTriangle className="size-7 text-destructive" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            دریافت سبد ناموفق بود
          </p>
          <p className="text-xs text-muted-foreground">
            اتصال خود را بررسی کنید و دوباره تلاش کنید.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            تلاش مجدد
          </Button>
          <Button asChild variant="ghost">
            <Link href="/store">بازگشت به فروشگاه</Link>
          </Button>
        </div>
      </div>
    );
  }

  const stores = cart?.stores ?? [];
  const isEmpty = !cart || cart.totalItems === 0 || stores.length === 0;
  const totalDiscount = stores.reduce((sum, s) => sum + storeDiscount(s), 0);

  return (
    <div dir="rtl" className="min-h-dvh bg-muted/40 pb-28 sm:pb-10">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-1">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 rounded-xl"
            >
              <Link href="/store" aria-label="بازگشت به فروشگاه">
                <ArrowRight className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-lg">
                سبد خرید
              </h1>
              {!isEmpty ? (
                <p
                  className="text-[11px] tabular-nums text-muted-foreground"
                  aria-live="polite"
                >
                  {fa(cart.totalItems)} کالا
                  {cart.totalPrice > 0
                    ? ` · ${fa(cart.totalPrice)} تومان`
                    : null}
                </p>
              ) : null}
            </div>
          </div>

          {!isEmpty ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-1.5 rounded-lg px-2 text-destructive hover:bg-destructive/10 hover:text-destructive sm:px-3"
              disabled={clearCart.isPending}
              onClick={() => setConfirmClear(true)}
              aria-label="خالی کردن سبد خرید"
            >
              {clearCart.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              <span className="hidden sm:inline">خالی کردن</span>
            </Button>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
        {isEmpty ? (
          <div className="space-y-5">
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-4 py-14 text-center">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <ShoppingBag className="size-8" aria-hidden />
                </span>
                <div className="space-y-1">
                  <p className="text-base font-semibold">سبد خرید خالی است</p>
                  <p className="mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground">
                    محصولات مورد علاقه‌ات را از فروشگاه اضافه کن تا اینجا ببینی.
                  </p>
                </div>
                <Button asChild className="h-11 min-w-40">
                  <Link href="/store">
                    <Package className="me-2 size-4" />
                    مشاهده فروشگاه
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    پیشنهاد ویژه برای شروع
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    پرفروش‌ترین‌های این هفته را ببین و اولین سفارشت را ثبت کن.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/store?sort=popular">
                    مشاهده پیشنهادها
                    <ArrowRight className="ms-1.5 size-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {stores.map((store) => (
              <section key={store.storeId} className="space-y-2.5">
                <StoreGroupHeader store={store} />

                <Card className="overflow-hidden border-border/70">
                  <ul className="divide-y divide-border/60">
                    {store.items.map((item) => (
                      <li key={item.id} className="animate-in fade-in-0">
                        <CartItemRow item={item} />
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            ))}

            {totalDiscount > 0 ? (
              <div className="flex items-center justify-end gap-1.5 px-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                <span className="tabular-nums">
                  مجموع تخفیف: {fa(totalDiscount)} تومان
                </span>
              </div>
            ) : null}

            <Separator className="my-1 opacity-60" />

            <CartSummary
              totalItems={cart.totalItems}
              totalPrice={cart.totalPrice}
              isFetching={isFetching}
            />
          </>
        )}
      </main>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10">
              <ShieldAlert className="size-5 text-destructive" />
            </div>
            <AlertDialogTitle>خالی کردن سبد خرید؟</AlertDialogTitle>
            <AlertDialogDescription>
              {cart?.totalItems
                ? `همهٔ ${fa(cart.totalItems)} قلم از سبد حذف می‌شوند. این کار قابل بازگشت نیست.`
                : "همهٔ اقلام از سبد حذف می‌شوند. این کار قابل بازگشت نیست."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={clearCart.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={clearCart.isPending}
              onClick={(e) => {
                e.preventDefault();
                clearCart.mutate(undefined, {
                  onSettled: () => setConfirmClear(false),
                });
              }}
            >
              {clearCart.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              خالی کردن سبد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}