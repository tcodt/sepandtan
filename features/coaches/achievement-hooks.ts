"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createAchievement,
  deleteAchievement,
  fetchMyAchievements,
  updateAchievement,
  type CreateAchievementInput,
  type UpdateAchievementInput,
} from "./achievement-api";
import { getErrorMessage } from "@/lib/api/client";

export const achievementKeys = {
  all: ["coach", "achievement"] as const,
  my: () => [...achievementKeys.all, "my"] as const,
};

export function useMyAchievements(enabled = true) {
  return useQuery({
    queryKey: achievementKeys.my(),
    queryFn: fetchMyAchievements,
    enabled,
    staleTime: 20_000,
  });
}

export function useCreateAchievement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAchievementInput) => createAchievement(input),
    onSuccess: async () => {
      toast.success("دستاورد ثبت شد");
      await qc.invalidateQueries({ queryKey: achievementKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت دستاورد ناموفق بود")),
  });
}

export function useUpdateAchievement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateAchievementInput;
    }) => updateAchievement(id, input),
    onSuccess: async () => {
      toast.success("دستاورد به‌روز شد");
      await qc.invalidateQueries({ queryKey: achievementKeys.my() });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ویرایش دستاورد ناموفق بود")),
  });
}

export function useDeleteAchievement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAchievement(id),
    onSuccess: async () => {
      toast.success("دستاورد حذف شد");
      await qc.invalidateQueries({ queryKey: achievementKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف دستاورد ناموفق بود")),
  });
}
