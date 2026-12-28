"use client";

/**
 * User plan requests list
 * GET /plan-request/my · PATCH cancel · DELETE my/{id}
 * ACCEPTED → quote + pay via service-order/plan/*
 */

import { useMemo, useState } from "react";
import {
  Loader2,
  Inbox,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Trash2,
  RefreshCw,
  Wallet,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/empty-state";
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
import {
  useMyPlanRequests,
  useCancelPlanRequest,
  useDeleteMyPlanRequest,
} from "@/features/plan-request/hooks";
import type {
  PlanRequest,
  PlanRequestStatus,
} from "@/features/plan-request/types";
import { useQuotePlan, usePayPlan } from "@/features/service-order/hooks";
import { getErrorMessage } from "@/lib/api/client";
import { formatPriceFa } from "@/lib/price";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  PlanRequestStatus,
  { label: string; icon: typeof Clock; className: string }
> = {
  PENDING: {
    label: "در انتظار",
    icon: Clock,
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  ACCEPTED: {
    label: "پذیرفته‌شده",
    icon: CheckCircle2,
    className: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  PAID: {
    label: "پرداخت‌شده",
    icon: CheckCircle2,
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  DELIVERED: {
    label: "تحویل‌شده",
    icon: CheckCircle2,
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  REJECTED: {
    label: "رد شده",
    icon: XCircle,
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  CANCELLED: {
    label: "لغو شده",
    icon: Ban,
    className: "border-border bg-muted text-muted-foreground",
  },
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function MyRequestsList() {
  const listQ = useMyPlanRequests(true);
  const cancelMut = useCancelPlanRequest();
  const deleteMut = useDeleteMyPlanRequest();
  const quoteMut = useQuotePlan();
  const payMut = usePayPlan();

  const [cancelTarget, setCancelTarget] = useState<PlanRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlanRequest | null>(null);
  const [payTarget, setPayTarget] = useState<PlanRequest | null>(null);
  const [quoteAmount, setQuoteAmount] = useState<number | null>(null);

  const items = useMemo(() => listQ.data ?? [], [listQ.data]);

  const busy =
    cancelMut.isPending ||
    deleteMut.isPending ||
    quoteMut.isPending ||
    payMut.isPending;

  const openPay = async (req: PlanRequest) => {
    setPayTarget(req);
    setQuoteAmount(null);
    try {
      const quote = await quoteMut.mutateAsync({ planRequestId: req.id });
      setQuoteAmount(quote.finalAmount);
    } catch (e) {
      setPayTarget(null);
      toast.error(getErrorMessage(e, "محاسبه مبلغ ناموفق بود"));
    }
  };

  const confirmPay = async (method: "ZARINPAL" | "WALLET") => {
    if (!payTarget) return;
    try {
      const payment = await payMut.mutateAsync({
        planRequestId: payTarget.id,
        method,
      });
      if (payment.paymentUrl) {
        window.location.assign(payment.paymentUrl);
        return;
      }
      toast.success("پرداخت ثبت شد");
      setPayTarget(null);
      setQuoteAmount(null);
      await listQ.refetch();
    } catch (e) {
      toast.error(getErrorMessage(e, "پرداخت ناموفق بود"));
    }
  };

  if (listQ.isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      </div>
    );
  }

  if (listQ.isError) {
    return (
      <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center">
        <p className="text-sm text-destructive">
          {getErrorMessage(listQ.error, "بارگذاری درخواست‌ها ناموفق بود")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={() => void listQ.refetch()}
        >
          <RefreshCw className="me-2 size-4" />
          تلاش مجدد
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="size-6" />}
        title="درخواستی ثبت نشده"
        description="از صفحه مربیان، مربی مورد نظر را انتخاب و درخواست برنامه بفرست."
        actionLabel="مشاهده مربیان"
        actionHref="/coaches"
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {items.length.toLocaleString("fa-IR")} درخواست
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 rounded-lg"
          disabled={listQ.isFetching}
          onClick={() => void listQ.refetch()}
        >
          <RefreshCw
            className={cn("size-3.5", listQ.isFetching && "animate-spin")}
          />
          <span className="ms-1.5">بروزرسانی</span>
        </Button>
      </div>

      <ul className="space-y-3">
        {items.map((req) => {
          const meta = STATUS_META[req.status] ?? STATUS_META.PENDING;
          const Icon = meta.icon;
          return (
            <li key={req.id}>
              <Card className="border-border/70">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <p className="font-medium leading-snug">
                        {req.coachName?.trim() || "مربی"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-6 gap-1 text-[10px] font-medium",
                            meta.className,
                          )}
                        >
                          <Icon className="size-3" aria-hidden />
                          {meta.label}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDate(req.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {req.note ? (
                    <p className="rounded-xl bg-muted/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                      {req.note}
                    </p>
                  ) : null}

                  {req.status === "REJECTED" && req.rejectionReason ? (
                    <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive">
                      دلیل رد: {req.rejectionReason}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {req.status === "PENDING" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 rounded-xl"
                        disabled={busy}
                        onClick={() => setCancelTarget(req)}
                      >
                        لغو درخواست
                      </Button>
                    ) : null}

                    {req.status === "ACCEPTED" ? (
                      <Button
                        type="button"
                        size="sm"
                        className="h-9 rounded-xl font-semibold"
                        disabled={busy}
                        onClick={() => void openPay(req)}
                      >
                        {quoteMut.isPending && payTarget?.id === req.id ? (
                          <Loader2 className="me-1.5 size-3.5 animate-spin" />
                        ) : (
                          <CreditCard className="me-1.5 size-3.5" />
                        )}
                        پرداخت برنامه
                      </Button>
                    ) : null}

                    {req.status === "PENDING" ||
                    req.status === "CANCELLED" ||
                    req.status === "REJECTED" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-9 rounded-xl text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => setDeleteTarget(req)}
                      >
                        <Trash2 className="me-1.5 size-3.5" />
                        حذف
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => {
          if (!o && !cancelMut.isPending) setCancelTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>لغو درخواست؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right leading-relaxed">
              این درخواست لغو می‌شود و مربی دیگر آن را نمی‌بیند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
            <AlertDialogCancel disabled={cancelMut.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelMut.isPending || !cancelTarget}
              onClick={(e) => {
                e.preventDefault();
                if (!cancelTarget) return;
                cancelMut.mutate(cancelTarget.id, {
                  onSettled: () => setCancelTarget(null),
                });
              }}
            >
              {cancelMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              لغو درخواست
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>حذف درخواست؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right leading-relaxed">
              این مورد از فهرست درخواست‌های شما حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
            <AlertDialogCancel disabled={deleteMut.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={deleteMut.isPending || !deleteTarget}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                deleteMut.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
                });
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(payTarget)}
        onOpenChange={(o) => {
          if (!o && !payMut.isPending && !quoteMut.isPending) {
            setPayTarget(null);
            setQuoteAmount(null);
          }
        }}
      >
        <AlertDialogContent dir="rtl" className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>پرداخت برنامه مربی</AlertDialogTitle>
            <AlertDialogDescription className="text-right leading-relaxed">
              {quoteMut.isPending
                ? "در حال محاسبه مبلغ…"
                : quoteAmount != null
                  ? `مبلغ قابل پرداخت: ${formatPriceFa(quoteAmount)} تومان`
                  : "مبلغ آماده پرداخت است."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              className="h-11 w-full rounded-xl font-semibold"
              disabled={
                payMut.isPending || quoteMut.isPending || quoteAmount == null
              }
              onClick={() => void confirmPay("ZARINPAL")}
            >
              {payMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <CreditCard className="me-2 size-4" />
              )}
              پرداخت آنلاین
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full rounded-xl"
              disabled={
                payMut.isPending || quoteMut.isPending || quoteAmount == null
              }
              onClick={() => void confirmPay("WALLET")}
            >
              <Wallet className="me-2 size-4" />
              پرداخت از کیف پول
            </Button>
            <AlertDialogCancel
              className="h-11 w-full rounded-xl"
              disabled={payMut.isPending}
            >
              انصراف
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
