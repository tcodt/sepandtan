"use client";

/**
 * User billing data from real APIs:
 * - GET /wallet/my + GET /wallet/my/transactions/{walletId}
 * Maps wallet txs to the Payment shape used by billing UI.
 */

import { useMemo } from "react";
import type { Payment, PaymentStatus, PaymentType } from "@/lib/types/access";
import {
  useMyWallet,
  useMyWalletTransactions,
  useCreateMyWallet,
} from "@/features/admin/wallet/hooks";
import type { WalletTransaction } from "@/features/admin/wallet/types";
import { getErrorMessage } from "@/lib/api/client";

function mapStatus(raw: string): PaymentStatus {
  const s = raw.toUpperCase();
  if (["COMPLETED", "SUCCESS", "PAID", "DONE"].includes(s)) return "paid";
  if (["FAILED", "REJECTED", "CANCELLED"].includes(s)) return "failed";
  if (["REFUNDED", "REFUND"].includes(s)) return "refunded";
  return "pending";
}

function mapType(raw: string): PaymentType {
  const s = raw.toUpperCase();
  if (s.includes("RENEW")) return "renewal";
  if (s.includes("SUBSCRIPTION") || s.includes("SUBSCRIBE"))
    return "subscription";
  return "plan_access";
}

function mapTx(tx: WalletTransaction, userId: string): Payment {
  return {
    id: tx.id,
    userId,
    type: mapType(tx.type),
    amount: Math.abs(tx.amount),
    status: mapStatus(tx.status),
    description: tx.description?.trim() || tx.type || "تراکنش کیف پول",
    createdAt: tx.createdAt,
    paidAt: mapStatus(tx.status) === "paid" ? tx.createdAt : null,
  };
}

export function usePayments() {
  const walletQ = useMyWallet(true);
  const walletId = walletQ.data?.id;
  const txsQ = useMyWalletTransactions(walletId, {
    page: 1,
    limit: 50,
    order: "desc",
  });
  const createWallet = useCreateMyWallet();

  const userId = walletQ.data?.userId ?? "";

  const payments = useMemo(() => {
    const items = txsQ.data?.items ?? [];
    return items.map((tx) => mapTx(tx, userId));
  }, [txsQ.data?.items, userId]);

  const summary = useMemo(() => {
    const paid = payments.filter((p) => p.status === "paid");
    const totalPaid = paid.reduce((sum, p) => sum + p.amount, 0);
    return {
      totalPaid,
      paymentCount: paid.length,
      lastPayment: paid[0] ?? null,
      balance: walletQ.data?.balance ?? 0,
      pendingBalance: walletQ.data?.pendingBalance ?? 0,
    };
  }, [payments, walletQ.data]);

  const isLoading = walletQ.isLoading || (Boolean(walletId) && txsQ.isLoading);
  const error = walletQ.error
    ? getErrorMessage(walletQ.error, "بارگذاری کیف پول ناموفق بود")
    : txsQ.error
      ? getErrorMessage(txsQ.error, "بارگذاری تراکنش‌ها ناموفق بود")
      : null;

  const refetch = async () => {
    await walletQ.refetch();
    if (walletId) await txsQ.refetch();
  };

  return {
    payments,
    summary,
    isLoading,
    error,
    refetch,
    isEmpty: !isLoading && payments.length === 0,
    wallet: walletQ.data ?? null,
    walletMissing: !walletQ.isLoading && !walletQ.data && !walletQ.error,
    createWallet,
  };
}
