"use client";

import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";

import { fetchPublicSettingsByGroup } from "../api";
import { SETTING_GROUPS } from "../keys";
import { resolveSiteBrand, resolveSiteContact } from "../resolve";
import type { PublicSiteSetting } from "../types";
import { publicSettingKeys } from "./use-public-settings";

const CONTACT_RELATED_GROUPS = [
  SETTING_GROUPS.contact,
  SETTING_GROUPS.social,
  "general",
  SETTING_GROUPS.support,
] as const;

/**
 * Loads contact-related + site groups and resolves typed values.
 * Shared by Footer, Contact page, and any future consumer.
 */
export function useSiteSettings() {
  const groupQueries = useQueries({
    queries: CONTACT_RELATED_GROUPS.map((group) => ({
      queryKey: publicSettingKeys.group(group),
      queryFn: () => fetchPublicSettingsByGroup(group),
      staleTime: 60_000,
    })),
  });

  const siteQ = useQueries({
    queries: [
      {
        queryKey: publicSettingKeys.group(SETTING_GROUPS.site),
        queryFn: () => fetchPublicSettingsByGroup(SETTING_GROUPS.site),
        staleTime: 60_000,
      },
    ],
  })[0];

  const mergedContactLists = useMemo(() => {
    const lists = groupQueries.map((q) => q.data ?? []);
    return {
      contact: lists[0] as PublicSiteSetting[],
      social: lists[1] as PublicSiteSetting[],
      extra: [...(lists[2] ?? []), ...(lists[3] ?? [])] as PublicSiteSetting[],
    };
  }, [groupQueries]);

  const contact = useMemo(
    () =>
      resolveSiteContact(
        mergedContactLists.contact,
        mergedContactLists.social,
        mergedContactLists.extra,
      ),
    [mergedContactLists],
  );

  const brand = useMemo(() => resolveSiteBrand(siteQ?.data), [siteQ?.data]);

  const isLoading =
    groupQueries.some((q) => q.isLoading) || Boolean(siteQ?.isLoading);

  return {
    contact,
    brand,
    isLoading,
  };
}
