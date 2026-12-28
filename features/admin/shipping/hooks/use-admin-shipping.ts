"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createShippingMethod,
  createShippingRate,
  createStoreShippingMethod,
  deleteShippingMethod,
  deleteShippingRate,
  deleteStoreShippingMethod,
  fetchRatesForStoreMethod,
  fetchShippingMethods,
  fetchStoreShippingMethods,
  updateShippingMethod,
  updateShippingRate,
  updateStoreShippingMethod,
} from "../api";
import type {
  UpsertShippingMethodInput,
  UpsertShippingRateInput,
  UpsertStoreShippingInput,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const shippingKeys = {
  all: ["admin", "shipping"] as const,
  methods: () => [...shippingKeys.all, "methods"] as const,
  storeMethods: () => [...shippingKeys.all, "store-methods"] as const,
  rates: (storeMethodId: string) =>
    [...shippingKeys.all, "rates", storeMethodId] as const,
};

/* ---- system methods ---- */

export function useAdminShippingMethods() {
  return useQuery({
    queryKey: shippingKeys.methods(),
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

/* ---- store methods ---- */

export function useAdminStoreShippingMethods() {
  return useQuery({
    queryKey: shippingKeys.storeMethods(),
    queryFn: fetchStoreShippingMethods,
    staleTime: 30_000,
  });
}

export function useCreateStoreShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertStoreShippingInput) =>
      createStoreShippingMethod(input),
    onSuccess: async () => {
      toast.success("روش فروشنده ثبت شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ثبت روش فروشنده ناموفق بود")),
  });
}

export function useUpdateStoreShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpsertStoreShippingInput;
    }) => updateStoreShippingMethod(id, input),
    onSuccess: async () => {
      toast.success("روش فروشنده به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ویرایش روش فروشنده ناموفق بود")),
  });
}

export function useDeleteStoreShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteStoreShippingMethod(id),
    onSuccess: async () => {
      toast.success("روش فروشنده حذف شد");
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "حذف روش فروشنده ناموفق بود")),
  });
}

/* ---- rates ---- */

export function useAdminShippingRates(storeMethodId: string | null) {
  return useQuery({
    queryKey: shippingKeys.rates(storeMethodId ?? ""),
    queryFn: () => fetchRatesForStoreMethod(storeMethodId!),
    enabled: Boolean(storeMethodId),
    staleTime: 20_000,
  });
}

export function useCreateShippingRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertShippingRateInput) => createShippingRate(input),
    onSuccess: async (_d, vars) => {
      toast.success("نرخ استان ثبت شد");
      if (vars.storeShippingMethodId) {
        await qc.invalidateQueries({
          queryKey: shippingKeys.rates(vars.storeShippingMethodId),
        });
      }
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت نرخ ناموفق بود")),
  });
}

export function useUpdateShippingRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpsertShippingRateInput;
    }) => updateShippingRate(id, input),
    onSuccess: async (_d, vars) => {
      toast.success("نرخ به‌روزرسانی شد");
      if (vars.input.storeShippingMethodId) {
        await qc.invalidateQueries({
          queryKey: shippingKeys.rates(vars.input.storeShippingMethodId),
        });
      }
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش نرخ ناموفق بود")),
  });
}

export function useDeleteShippingRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
    }: {
      id: string;
      storeShippingMethodId?: string | null;
    }) => deleteShippingRate(id),
    onSuccess: async (_d, vars) => {
      toast.success("نرخ حذف شد");
      if (vars.storeShippingMethodId) {
        await qc.invalidateQueries({
          queryKey: shippingKeys.rates(vars.storeShippingMethodId),
        });
      }
      await qc.invalidateQueries({ queryKey: shippingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف نرخ ناموفق بود")),
  });
}
