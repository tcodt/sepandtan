"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { fetchAdminAchievements, verifyAchievement } from "../api";
import type {
  AdminAchievement,
  AdminAchievementsFilters,
  AdminAchievementsResponse,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const achievementKeys = {
  all: ["admin", "achievements"] as const,
  list: (f: AdminAchievementsFilters) =>
    [...achievementKeys.all, "list", f] as const,
};

export function useAdminAchievements(filters: AdminAchievementsFilters = {}) {
  return useQuery({
    queryKey: achievementKeys.list(filters),
    queryFn: () => fetchAdminAchievements(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useVerifyAchievement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isVerified }: { id: string; isVerified: boolean }) =>
      verifyAchievement(id, isVerified),
    onSuccess: (_data, vars) => {
      toast.success(
        vars.isVerified ? "دستاورد تأیید شد" : "تأیید دستاورد لغو شد",
      );

      // Optimistic patch — update every cached list in place so the row
      // flips state instantly, before the refetch completes.
      qc.setQueriesData<AdminAchievementsResponse>(
        { queryKey: achievementKeys.all },
        (prev) => {
          if (!prev?.data) return prev;
          return {
            ...prev,
            data: prev.data.map(
              (item): AdminAchievement =>
                item.id === vars.id
                  ? { ...item, isVerified: vars.isVerified }
                  : item,
            ),
          };
        },
      );

      void qc.invalidateQueries({ queryKey: achievementKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "عملیات تأیید دستاورد ناموفق بود"));
    },
  });
}
