import { apiClient } from "@/lib/api/client";
import type { ConfirmPaymentInput, RefundPaymentInput } from "./types";

/** POST /service-order/payment/confirm */
export async function confirmPayment(
  input: ConfirmPaymentInput,
): Promise<void> {
  const paymentId = input.paymentId.trim();
  const gatewayRef = input.gatewayRef.trim();
  if (!paymentId) throw new Error("شناسه پرداخت الزامی است");
  if (!gatewayRef) throw new Error("شماره پیگیری الزامی است");

  await apiClient.post("/service-order/payment/confirm", {
    paymentId,
    gatewayRef,
  });
}

/** POST /service-order/refund */
export async function refundPayment(input: RefundPaymentInput): Promise<void> {
  const paymentId = input.paymentId.trim();
  if (!paymentId) throw new Error("شناسه پرداخت الزامی است");

  const body: Record<string, string> = { paymentId };
  const amount = input.amount?.trim();
  if (amount) body.amount = amount;
  const reason = input.reason?.trim();
  if (reason) body.reason = reason;

  await apiClient.post("/service-order/refund", body);
}
