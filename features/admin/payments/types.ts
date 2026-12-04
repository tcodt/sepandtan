export type ConfirmPaymentInput = {
  paymentId: string;
  gatewayRef: string;
};

export type RefundPaymentInput = {
  paymentId: string;
  /** empty / omit = full refund; string for decimal precision */
  amount?: string | null;
  reason?: string | null;
};
