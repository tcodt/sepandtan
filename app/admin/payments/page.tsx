"use client";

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

/* -------------------------------------------------------------------------- */
/* Schemas                                                                    */
/* -------------------------------------------------------------------------- */

const confirmSchema = z.object({
  paymentId: z.string().trim().min(1, "شناسه پرداخت الزامی است"),
  gatewayRef: z.string().trim().min(1, "شماره پیگیری الزامی است"),
});

const refundSchema = z.object({
  paymentId: z.string().trim().min(1, "شناسه پرداخت الزامی است"),
  amount: z.string().trim().optional(),
  reason: z.string().trim().max(500, "حداکثر ۵۰۰ کاراکتر").optional(),
});

type ConfirmValues = z.infer<typeof confirmSchema>;
type RefundValues = z.infer<typeof refundSchema>;

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminPaymentsPage() {
  const confirmMut = useConfirmPayment();
  const refundMut = useRefundPayment();

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { paymentId: "", gatewayRef: "" },
  });

  const refundForm = useForm<RefundValues>({
    resolver: zodResolver(refundSchema),
    defaultValues: { paymentId: "", amount: "", reason: "" },
  });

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

  const onConfirm = confirmForm.handleSubmit(async (values) => {
    setConfirmDone(false);
    await confirmMut.mutateAsync({
      paymentId: values.paymentId.trim(),
      gatewayRef: values.gatewayRef.trim(),
    });
    confirmForm.reset({ paymentId: "", gatewayRef: "" });
    setConfirmDone(true);
  });

  const onRefund = refundForm.handleSubmit(async (values) => {
    setRefundDone(false);
    await refundMut.mutateAsync({
      paymentId: values.paymentId.trim(),
      amount: values.amount?.trim() || null,
      reason: values.reason?.trim() || null,
    });
    refundForm.reset({ paymentId: "", amount: "", reason: "" });
    setRefundDone(true);
  });

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CreditCard className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            عملیات پرداخت
          </h1>
          <p className="max-w-lg text-xs leading-relaxed text-muted-foreground sm:text-sm">
            تأیید دستی پرداخت‌های گیرکرده و ثبت استرداد. این بخش برای موارد
            اضطراری و هماهنگی با درگاه است.
          </p>
        </div>
      </header>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-3 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          قبل از تأیید یا استرداد، شناسه پرداخت را از کیف پول یا سفارش کاربر
          بررسی کنید. عملیات برگشت‌پذیر نیست.
        </p>
      </div>

      <div className="grid gap-4 sm:gap-5">
        {/* Confirm */}
        <Card className="border-border/70">
          <CardHeader className="space-y-1 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BadgeCheck
                className="size-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden
              />
              تأیید پرداخت
            </CardTitle>
            <p className="text-xs leading-relaxed text-muted-foreground">
              وقتی پرداخت در درگاه موفق بوده ولی وضعیت در سیستم هنوز معلق است.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={onConfirm} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={confirmIds.paymentId}>شناسه پرداخت</Label>
                  <Input
                    id={confirmIds.paymentId}
                    className="h-11 font-mono text-sm"
                    dir="ltr"
                    placeholder="payment id"
                    autoComplete="off"
                    {...confirmForm.register("paymentId")}
                  />
                  {confirmForm.formState.errors.paymentId ? (
                    <p className="text-xs text-destructive" role="alert">
                      {confirmForm.formState.errors.paymentId.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={confirmIds.gatewayRef}>
                    شماره پیگیری درگاه
                  </Label>
                  <Input
                    id={confirmIds.gatewayRef}
                    className="h-11 font-mono text-sm"
                    dir="ltr"
                    placeholder="authority / ref id"
                    autoComplete="off"
                    {...confirmForm.register("gatewayRef")}
                  />
                  {confirmForm.formState.errors.gatewayRef ? (
                    <p className="text-xs text-destructive" role="alert">
                      {confirmForm.formState.errors.gatewayRef.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {confirmDone ? (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  آخرین تأیید با موفقیت انجام شد.
                </p>
              ) : null}

              <Button
                type="submit"
                className="h-10 w-full sm:w-auto"
                disabled={confirmMut.isPending}
              >
                {confirmMut.isPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
                ) : (
                  <BadgeCheck className="me-2 size-4" aria-hidden />
                )}
                تأیید پرداخت
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Refund */}
        <Card className="border-border/70">
          <CardHeader className="space-y-1 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <RotateCcw
                className="size-4 text-rose-600 dark:text-rose-400"
                aria-hidden
              />
              ثبت استرداد
            </CardTitle>
            <p className="text-xs leading-relaxed text-muted-foreground">
              مبلغ را خالی بگذارید تا استرداد کامل انجام شود. برای استرداد جزئی،
              مبلغ را به تومان وارد کنید.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={onRefund} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor={refundIds.paymentId}>شناسه پرداخت</Label>
                <Input
                  id={refundIds.paymentId}
                  className="h-11 font-mono text-sm"
                  dir="ltr"
                  placeholder="payment id"
                  autoComplete="off"
                  {...refundForm.register("paymentId")}
                />
                {refundForm.formState.errors.paymentId ? (
                  <p className="text-xs text-destructive" role="alert">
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
                  className="h-11 tabular-nums"
                  dir="ltr"
                  inputMode="decimal"
                  placeholder="خالی = کامل"
                  {...refundForm.register("amount")}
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
                  className="resize-none"
                  placeholder="توضیح کوتاه برای پشتیبانی…"
                  {...refundForm.register("reason")}
                />
                {refundForm.formState.errors.reason ? (
                  <p className="text-xs text-destructive" role="alert">
                    {refundForm.formState.errors.reason.message}
                  </p>
                ) : null}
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
                  <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
                ) : (
                  <RotateCcw className="me-2 size-4" aria-hidden />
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
