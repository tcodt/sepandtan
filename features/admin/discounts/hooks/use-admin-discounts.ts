"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createDiscount,
  deleteDiscount,
  fetchAdminDiscounts,
  toggleDiscount,
  updateDiscount,
} from "../api";
import type {
  AdminDiscountsFilters,
  AdminDiscountsResponse,
  UpsertDiscountInput,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const discountKeys = {
  all: ["admin", "discounts"] as const,
  list: (f: AdminDiscountsFilters) => [...discountKeys.all, "list", f] as const,
};

export function useAdminDiscounts(filters: AdminDiscountsFilters = {}) {
  return useQuery({
    queryKey: discountKeys.list(filters),
    queryFn: () => fetchAdminDiscounts(filters),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
}

export function useCreateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertDiscountInput) => createDiscount(input),
    onSuccess: async () => {
      toast.success("کد تخفیف ایجاد شد");
      await qc.invalidateQueries({ queryKey: discountKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ایجاد کد تخفیف ناموفق بود")),
  });
}

export function useUpdateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpsertDiscountInput }) =>
      updateDiscount(id, input),
    onSuccess: async () => {
      toast.success("کد تخفیف ویرایش شد");
      await qc.invalidateQueries({ queryKey: discountKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ویرایش کد تخفیف ناموفق بود")),
  });
}

export function useToggleDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => toggleDiscount(id),
    onSuccess: (_data, id) => {
      toast.success("وضعیت تخفیف تغییر کرد");

      // Optimistic patch — flips isActive instantly in every cached list.
      qc.setQueriesData<AdminDiscountsResponse>(
        { queryKey: discountKeys.all },
        (prev) => {
          if (!prev?.data) return prev;
          return {
            ...prev,
            data: prev.data.map((d) =>
              d.id === id ? { ...d, isActive: !d.isActive } : d,
            ),
          };
        },
      );

      void qc.invalidateQueries({ queryKey: discountKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "تغییر وضعیت ناموفق بود")),
  });
}

export function useDeleteDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDiscount(id),
    onSuccess: async () => {
      toast.success("کد تخفیف حذف شد");
      await qc.invalidateQueries({ queryKey: discountKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف کد تخفیف ناموفق بود")),
  });
}
