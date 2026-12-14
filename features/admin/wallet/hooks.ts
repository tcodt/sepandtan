"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createMyWallet,
  fetchMyWallet,
  fetchMyWalletTransactions,
  requestWithdraw,
} from "./api";
import type { WalletTxFilters } from "./types";
import { getErrorMessage } from "@/lib/api/client";

export const walletKeys = {
  all: ["wallet"] as const,
  me: () => [...walletKeys.all, "me"] as const,
  txs: (walletId: string, filters: WalletTxFilters) =>
    [...walletKeys.all, "txs", walletId, filters] as const,
};

export function useMyWallet(enabled = true) {
  return useQuery({
    queryKey: walletKeys.me(),
    queryFn: fetchMyWallet,
    enabled,
    staleTime: 15_000,
  });
}

export function useCreateMyWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMyWallet,
    onSuccess: async () => {
      toast.success("کیف پول فعال شد");
      await qc.invalidateQueries({ queryKey: walletKeys.me() });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "فعال‌سازی کیف پول ناموفق بود")),
  });
}

export function useMyWalletTransactions(
  walletId: string | undefined,
  filters: WalletTxFilters = {},
) {
  return useQuery({
    queryKey: walletKeys.txs(walletId ?? "", filters),
    queryFn: () => fetchMyWalletTransactions(walletId!, filters),
    enabled: Boolean(walletId),
    placeholderData: (p) => p,
  });
}

export function useRequestWithdraw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) => requestWithdraw(amount),
    onSuccess: async () => {
      toast.success("درخواست برداشت ثبت شد");
      await qc.invalidateQueries({ queryKey: walletKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت برداشت ناموفق بود")),
  });
}
