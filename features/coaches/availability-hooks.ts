"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import {
  createAvailability,
  deleteAvailability,
  fetchMyAvailability,
  updateAvailability,
  type CreateAvailabilityInput,
  type UpdateAvailabilityInput,
} from "./availability-api";
import { coachKeys } from "./hooks";

export const availabilityKeys = {
  my: () => [...coachKeys.all, "availability", "my"] as const,
};

export function useMyAvailability(enabled = true) {
  return useQuery({
    queryKey: availabilityKeys.my(),
    queryFn: fetchMyAvailability,
    enabled,
    staleTime: 20_000,
  });
}

export function useCreateAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAvailabilityInput) => createAvailability(input),
    onSuccess: async () => {
      toast.success("بازه حضور ثبت شد");
      await qc.invalidateQueries({ queryKey: availabilityKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت بازه حضور ناموفق بود")),
  });
}

export function useUpdateAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateAvailabilityInput;
    }) => updateAvailability(id, input),
    onSuccess: async () => {
      toast.success("بازه حضور به‌روز شد");
      await qc.invalidateQueries({ queryKey: availabilityKeys.my() });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ویرایش بازه حضور ناموفق بود")),
  });
}

export function useDeleteAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAvailability(id),
    onSuccess: async () => {
      toast.success("بازه حضور حذف شد");
      await qc.invalidateQueries({ queryKey: availabilityKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف بازه حضور ناموفق بود")),
  });
}
