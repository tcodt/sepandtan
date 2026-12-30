"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchFooterSeoLinks, fetchSeoByPath } from "@/features/cms/seo/api";
import { FOOTER_CANDIDATE_PATHS } from "@/features/cms/seo/types";

export const publicSeoKeys = {
  all: ["cms", "seo"] as const,
  byPath: (pagePath: string) =>
    [...publicSeoKeys.all, "by-path", pagePath] as const,
  footer: (paths: readonly string[]) =>
    [...publicSeoKeys.all, "footer", ...paths] as const,
};

export function useSeoByPath(pagePath: string, enabled = true) {
  const path = pagePath.trim() || "/";
  return useQuery({
    queryKey: publicSeoKeys.byPath(path),
    queryFn: () => fetchSeoByPath(path),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useFooterSeoLinks(
  paths: readonly string[] = FOOTER_CANDIDATE_PATHS,
) {
  return useQuery({
    queryKey: publicSeoKeys.footer(paths),
    queryFn: () => fetchFooterSeoLinks(paths),
    staleTime: 5 * 60_000,
  });
}
