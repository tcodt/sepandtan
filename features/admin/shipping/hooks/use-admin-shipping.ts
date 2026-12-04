"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createShippingMethod,
  deleteShippingMethod,
  fetchShippingMethods,
  updateShippingMethod,
} from "../api";
import type { UpsertShippingMethodInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const shippingKeys = {
  all: ["admin", "shipping"] as const,
  list: () => [...shippingKeys.all, "list"] as const,
};

export function useAdminShippingMethods() {
  return useQuery({
    queryKey: shippingKeys.list(),
    queryFn: fetchShippingMethods,
    staleTime: 30_000,
  });
}

export function useCreateShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertShippingMethodInput) =>
      createShippingMethod(input),
    onSuccess: async () => {
      toast.success("روش ارسال ایجاد شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ایجاد روش ارسال ناموفق بود")),
  });
}

export function useUpdateShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpsertShippingMethodInput;
    }) => updateShippingMethod(id, input),
    onSuccess: async () => {
      toast.success("روش ارسال ویرایش شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ویرایش روش ارسال ناموفق بود")),
  });
}

export function useDeleteShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteShippingMethod(id),
    onSuccess: async () => {
      toast.success("روش ارسال حذف شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف روش ارسال ناموفق بود")),
  });
}
