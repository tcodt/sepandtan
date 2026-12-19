"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchCatalogAchievements } from "@/features/coaches/achievement-api";
import { coachKeys } from "@/features/coaches/hooks";

export const publicAchievementKeys = {
  byCoach: (coachId: string) =>
    [...coachKeys.all, "catalog-achievement", coachId] as const,
};

/** GET /catalog/achievement/{coachId} */
export function useCatalogAchievements(coachId: string | null | undefined) {
  return useQuery({
    queryKey: publicAchievementKeys.byCoach(coachId ?? ""),
    queryFn: () => fetchCatalogAchievements(coachId!),
    enabled: Boolean(coachId),
    staleTime: 60_000,
  });
}
