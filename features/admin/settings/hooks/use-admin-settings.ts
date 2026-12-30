"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  deleteSiteSetting,
  fetchAdminSettingByKey,
  fetchAdminSettings,
  fetchPublicSettingsGroup,
  upsertSiteSetting,
} from "../api";
import type { AdminSettingsFilters, UpsertSiteSettingInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const settingKeys = {
  all: ["admin", "settings"] as const,
  list: (f: AdminSettingsFilters) => [...settingKeys.all, "list", f] as const,
  detail: (key: string) => [...settingKeys.all, "key", key] as const,
  publicGroup: (group: string) => ["public", "settings", group] as const,
};

export function useAdminSettings(filters: AdminSettingsFilters = {}) {
  return useQuery({
    queryKey: settingKeys.list(filters),
    queryFn: () => fetchAdminSettings(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useAdminSetting(key: string | null) {
  return useQuery({
    queryKey: settingKeys.detail(key ?? ""),
    queryFn: () => fetchAdminSettingByKey(key!),
    enabled: Boolean(key?.trim()),
    staleTime: 30_000,
  });
}

export function useUpsertSiteSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertSiteSettingInput) => upsertSiteSetting(input),
    onSuccess: async () => {
      toast.success("تنظیم ذخیره شد");
      await qc.invalidateQueries({ queryKey: settingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ذخیره تنظیم ناموفق بود")),
  });
}

export function useDeleteSiteSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => deleteSiteSetting(key),
    onSuccess: async () => {
      toast.success("تنظیم حذف شد");
      await qc.invalidateQueries({ queryKey: settingKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف تنظیم ناموفق بود")),
  });
}

/** Public group for site consumers (footer, contact, flags) */
export function usePublicSettingsGroup(group: string, enabled = true) {
  return useQuery({
    queryKey: settingKeys.publicGroup(group),
    queryFn: () => fetchPublicSettingsGroup(group),
    enabled: enabled && Boolean(group?.trim()),
    staleTime: 60_000,
  });
}
