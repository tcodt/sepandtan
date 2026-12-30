"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import {
  fetchBannersByPositions,
  trackBannerClick,
} from "@/features/cms/banner/api";
import type { BannerPosition } from "@/features/cms/banner/types";

export const publicBannerKeys = {
  all: ["cms", "banner"] as const,
  byPositions: (positions: BannerPosition[]) =>
    [...publicBannerKeys.all, "position", ...positions.slice().sort()] as const,
};

export function usePublicBanners(positions: BannerPosition[]) {
  const stable = positions.slice().sort();
  return useQuery({
    queryKey: publicBannerKeys.byPositions(stable),
    queryFn: () => fetchBannersByPositions(stable),
    enabled: stable.length > 0,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useTrackBannerClick() {
  return useMutation({
    mutationFn: (id: string) => trackBannerClick(id),
  });
}
