"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import {
  fetchMySpecialties,
  searchSpecialtySelector,
  updateMySpecialtyIds,
} from "./specialty-api";
import { coachKeys } from "./hooks";

export const specialtyKeys = {
  my: () => [...coachKeys.all, "specialty", "my"] as const,
  selector: (q: string) =>
    [...coachKeys.all, "specialty", "selector", q] as const,
  catalog: () => [...coachKeys.all, "specialty", "catalog"] as const,
};

export function useMySpecialties(enabled = true) {
  return useQuery({
    queryKey: specialtyKeys.my(),
    queryFn: fetchMySpecialties,
    enabled,
    staleTime: 20_000,
  });
}

/** Always-available specialty list for the picker (empty title = all). */
export function useSpecialtyCatalog(enabled = true) {
  return useQuery({
    queryKey: specialtyKeys.catalog(),
    queryFn: () => searchSpecialtySelector(undefined),
    enabled,
    staleTime: 60_000,
  });
}

export function useSpecialtySelector(title: string, enabled: boolean) {
  return useQuery({
    queryKey: specialtyKeys.selector(title),
    queryFn: () => searchSpecialtySelector(title || undefined),
    enabled,
    staleTime: 30_000,
  });
}

export function useUpdateMySpecialties() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => updateMySpecialtyIds(ids),
    onSuccess: async () => {
      toast.success("تخصص‌ها به‌روز شد");
      await qc.invalidateQueries({ queryKey: specialtyKeys.my() });
      await qc.invalidateQueries({ queryKey: coachKeys.my() });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "به‌روزرسانی تخصص‌ها ناموفق بود")),
  });
}
