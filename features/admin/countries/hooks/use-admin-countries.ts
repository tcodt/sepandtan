"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createCountry,
  deleteCountry,
  fetchAdminCountries,
  updateCountry,
} from "../api";
import type { AdminCountriesFilters, UpsertCountryInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const countryKeys = {
  all: ["admin", "countries"] as const,
  list: (f: AdminCountriesFilters) => [...countryKeys.all, "list", f] as const,
};

export function useAdminCountries(filters: AdminCountriesFilters = {}) {
  return useQuery({
    queryKey: countryKeys.list(filters),
    queryFn: () => fetchAdminCountries(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useCreateCountry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertCountryInput) => createCountry(input),
    onSuccess: async () => {
      toast.success("کشور اضافه شد");
      await qc.invalidateQueries({ queryKey: countryKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "افزودن کشور ناموفق بود")),
  });
}

export function useUpdateCountry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpsertCountryInput }) =>
      updateCountry(id, input),
    onSuccess: async () => {
      toast.success("کشور به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: countryKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش کشور ناموفق بود")),
  });
}

export function useDeleteCountry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCountry(id),
    onSuccess: async () => {
      toast.success("کشور حذف شد");
      await qc.invalidateQueries({ queryKey: countryKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف کشور ناموفق بود")),
  });
}
