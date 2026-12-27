"use client";

/**
 * Admin Payments tools
 * POST /service-order/payment/confirm
 * POST /service-order/refund
 * No list endpoint in swagger — operational forms only
 */

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BadgeCheck,
  CircleHelp,
  CreditCard,
  Loader2,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useConfirmPayment,
  useRefundPayment,
} from "@/features/admin/payments/hooks/use-admin-payments";

const confirmSchema = z.object({
  paymentId: z.string().trim().min(1, "شناسه پرداخت الزامی است"),
  gatewayRef: z.string().trim().min(1, "شماره پیگیری الزامی است"),
});

const refundSchema = z.object({
  paymentId: z.string().trim().min(1, "شناسه پرداخت الزامی است"),
  amount: z.string().optional(),
  reason: z.string().max(500).optional(),
});

type ConfirmValues = z.infer<typeof confirmSchema>;
type RefundValues = z.infer<typeof refundSchema>;

export default function AdminPaymentsPage() {
  const confirmMut = useConfirmPayment();
  const refundMut = useRefundPayment();
  const [confirmDone, setConfirmDone] = useState(false);
  const [refundDone, setRefundDone] = useState(false);

  const confirmIds = {
    paymentId: useId(),
    gatewayRef: useId(),
  };
  const refundIds = {
    paymentId: useId(),
    amount: useId(),
    reason: useId(),
  };

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { paymentId: "", gatewayRef: "" },
  });

  const refundForm = useForm<RefundValues>({
    resolver: zodResolver(refundSchema),
    defaultValues: { paymentId: "", amount: "", reason: "" },
  });

  const onConfirm = confirmForm.handleSubmit(async (values) => {
    setConfirmDone(false);
    try {
      await confirmMut.mutateAsync({
        paymentId: values.paymentId.trim(),
        gatewayRef: values.gatewayRef.trim(),
      });
      confirmForm.reset();
      setConfirmDone(true);
    } catch {
      // toast in hook
    }
  });

  const onRefund = refundForm.handleSubmit(async (values) => {
    setRefundDone(false);
    try {
      await refundMut.mutateAsync({
        paymentId: values.paymentId.trim(),
        amount: values.amount?.trim() || null,
        reason: values.reason?.trim() || null,
      });
      refundForm.reset();
      setRefundDone(true);
    } catch {
      // toast in hook
    }
  });

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <CreditCard className="size-5 text-primary" aria-hidden />
          پرداخت‌ها
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          تأیید دستی پرداخت و ثبت استرداد برای سفارش‌های سرویس
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BadgeCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
              تأیید پرداخت
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(e) => void onConfirm(e)}>
              <div className="space-y-1.5">
                <Label htmlFor={confirmIds.paymentId}>شناسه پرداخت</Label>
                <Input
                  id={confirmIds.paymentId}
                  className="h-11 rounded-xl font-mono text-xs"
                  dir="ltr"
                  {...confirmForm.register("paymentId")}
                  disabled={confirmMut.isPending}
                />
                {confirmForm.formState.errors.paymentId ? (
                  <p className="text-xs text-destructive">
                    {confirmForm.formState.errors.paymentId.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={confirmIds.gatewayRef}>
                  شماره پیگیری درگاه
                </Label>
                <Input
                  id={confirmIds.gatewayRef}
                  className="h-11 rounded-xl font-mono text-xs"
                  dir="ltr"
                  {...confirmForm.register("gatewayRef")}
                  disabled={confirmMut.isPending}
                />
                {confirmForm.formState.errors.gatewayRef ? (
                  <p className="text-xs text-destructive">
                    {confirmForm.formState.errors.gatewayRef.message}
                  </p>
                ) : null}
              </div>
              {confirmDone ? (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  آخرین تأیید با موفقیت ثبت شد.
                </p>
              ) : null}
              <Button
                type="submit"
                className="h-10 w-full sm:w-auto"
                disabled={confirmMut.isPending}
              >
                {confirmMut.isPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : (
                  <BadgeCheck className="me-2 size-4" />
                )}
                تأیید پرداخت
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="size-4 text-destructive" />
              ثبت استرداد
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(e) => void onRefund(e)}>
              <div className="space-y-1.5">
                <Label htmlFor={refundIds.paymentId}>شناسه پرداخت</Label>
                <Input
                  id={refundIds.paymentId}
                  className="h-11 rounded-xl font-mono text-xs"
                  dir="ltr"
                  {...refundForm.register("paymentId")}
                  disabled={refundMut.isPending}
                />
                {refundForm.formState.errors.paymentId ? (
                  <p className="text-xs text-destructive">
                    {refundForm.formState.errors.paymentId.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={refundIds.amount}>
                  مبلغ استرداد{" "}
                  <span className="font-normal text-muted-foreground">
                    (اختیاری)
                  </span>
                </Label>
                <Input
                  id={refundIds.amount}
                  className="h-11 rounded-xl tabular-nums"
                  dir="ltr"
                  inputMode="decimal"
                  placeholder="خالی = کامل"
                  {...refundForm.register("amount")}
                  disabled={refundMut.isPending}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={refundIds.reason}>
                  دلیل{" "}
                  <span className="font-normal text-muted-foreground">
                    (اختیاری)
                  </span>
                </Label>
                <Textarea
                  id={refundIds.reason}
                  rows={3}
                  className="resize-none rounded-xl"
                  placeholder="توضیح کوتاه برای پشتیبانی"
                  {...refundForm.register("reason")}
                  disabled={refundMut.isPending}
                />
              </div>
              {refundDone ? (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  آخرین استرداد ثبت شد.
                </p>
              ) : null}
              <Button
                type="submit"
                variant="destructive"
                className="h-10 w-full sm:w-auto"
                disabled={refundMut.isPending}
              >
                {refundMut.isPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : (
                  <RotateCcw className="me-2 size-4" />
                )}
                ثبت استرداد
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
        <CircleHelp className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        شناسه پرداخت معمولاً در جزئیات تراکنش کیف پول یا سفارش قابل مشاهده است.
      </p>
    </div>
  );
}
