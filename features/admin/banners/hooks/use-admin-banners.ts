"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createBanner,
  deleteBanner,
  fetchAdminBanners,
  fetchBannersByPosition,
  trackBannerClick,
  updateBanner,
} from "../api";
import type {
  AdminBannersFilters,
  BannerPosition,
  UpsertBannerInput,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const bannerKeys = {
  all: ["admin", "banners"] as const,
  list: (f: AdminBannersFilters) => [...bannerKeys.all, "list", f] as const,
  publicPosition: (position: BannerPosition) =>
    ["public", "banners", position] as const,
};

export function useAdminBanners(filters: AdminBannersFilters = {}) {
  return useQuery({
    queryKey: bannerKeys.list(filters),
    queryFn: () => fetchAdminBanners(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useCreateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertBannerInput) => createBanner(input),
    onSuccess: async () => {
      toast.success("بنر ایجاد شد");
      await qc.invalidateQueries({ queryKey: bannerKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ایجاد بنر ناموفق بود")),
  });
}

export function useUpdateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpsertBannerInput }) =>
      updateBanner(id, input),
    onSuccess: async () => {
      toast.success("بنر به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: bannerKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش بنر ناموفق بود")),
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBanner(id),
    onSuccess: async () => {
      toast.success("بنر حذف شد");
      await qc.invalidateQueries({ queryKey: bannerKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف بنر ناموفق بود")),
  });
}

/** Public active banners for a position (HOME, PRODUCT, …) */
export function useBannersByPosition(position: BannerPosition, enabled = true) {
  return useQuery({
    queryKey: bannerKeys.publicPosition(position),
    queryFn: () => fetchBannersByPosition(position),
    enabled: enabled && Boolean(position),
    staleTime: 60_000,
  });
}

export function useTrackBannerClick() {
  return useMutation({
    mutationFn: (id: string) => trackBannerClick(id),
  });
}
