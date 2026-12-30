"use client";

import { useQuery } from "@tanstack/react-query";

import {
  fetchPublicSettingByKey,
  fetchPublicSettingsByGroup,
} from "@/features/cms/settings/api";

export const publicSettingKeys = {
  all: ["cms", "setting"] as const,
  group: (group: string) => [...publicSettingKeys.all, "group", group] as const,
  key: (key: string) => [...publicSettingKeys.all, "key", key] as const,
};

export function usePublicSettingsGroup(group: string, enabled = true) {
  return useQuery({
    queryKey: publicSettingKeys.group(group),
    queryFn: () => fetchPublicSettingsByGroup(group),
    enabled: enabled && Boolean(group.trim()),
    staleTime: 5 * 60_000,
  });
}

export function usePublicSettingKey(key: string, enabled = true) {
  return useQuery({
    queryKey: publicSettingKeys.key(key),
    queryFn: () => fetchPublicSettingByKey(key),
    enabled: enabled && Boolean(key.trim()),
    staleTime: 5 * 60_000,
  });
}
