"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { confirmPayment, refundPayment } from "../api";
import type { ConfirmPaymentInput, RefundPaymentInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export function useConfirmPayment() {
  return useMutation({
    mutationFn: (input: ConfirmPaymentInput) => confirmPayment(input),
    onSuccess: () => toast.success("پرداخت تأیید شد"),
    onError: (e) => toast.error(getErrorMessage(e, "تأیید پرداخت ناموفق بود")),
  });
}

export function useRefundPayment() {
  return useMutation({
    mutationFn: (input: RefundPaymentInput) => refundPayment(input),
    onSuccess: () => toast.success("استرداد ثبت شد"),
    onError: (e) => toast.error(getErrorMessage(e, "ثبت استرداد ناموفق بود")),
  });
}
