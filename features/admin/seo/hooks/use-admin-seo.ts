"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createSeo,
  deleteSeo,
  fetchAdminSeo,
  fetchSeoByPath,
  updateSeo,
} from "../api";
import type { AdminSeoFilters, UpsertSeoInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const seoKeys = {
  all: ["admin", "seo"] as const,
  list: (f: AdminSeoFilters) => [...seoKeys.all, "list", f] as const,
  byPath: (path: string) => ["public", "seo", "path", path] as const,
  footer: ["public", "seo", "footer"] as const,
};

export function useAdminSeo(filters: AdminSeoFilters = {}) {
  return useQuery({
    queryKey: seoKeys.list(filters),
    queryFn: () => fetchAdminSeo(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useCreateSeo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertSeoInput) => createSeo(input),
    onSuccess: async () => {
      toast.success("صفحه SEO ایجاد شد");
      await qc.invalidateQueries({ queryKey: seoKeys.all });
      await qc.invalidateQueries({ queryKey: seoKeys.footer });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ایجاد SEO ناموفق بود")),
  });
}

export function useUpdateSeo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpsertSeoInput }) =>
      updateSeo(id, input),
    onSuccess: async () => {
      toast.success("SEO به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: seoKeys.all });
      await qc.invalidateQueries({ queryKey: seoKeys.footer });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش SEO ناموفق بود")),
  });
}

export function useDeleteSeo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSeo(id),
    onSuccess: async () => {
      toast.success("SEO حذف شد");
      await qc.invalidateQueries({ queryKey: seoKeys.all });
      await qc.invalidateQueries({ queryKey: seoKeys.footer });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف SEO ناموفق بود")),
  });
}

/** Public page meta / content by path */
export function useSeoByPath(pagePath: string, enabled = true) {
  return useQuery({
    queryKey: seoKeys.byPath(pagePath),
    queryFn: () => fetchSeoByPath(pagePath),
    enabled: enabled && Boolean(pagePath?.trim()),
    staleTime: 60_000,
  });
}

/** Footer links: published + showInFooter, sorted */
export function useFooterSeoLinks(enabled = true) {
  return useQuery({
    queryKey: seoKeys.footer,
    queryFn: async () => {
      const res = await fetchAdminSeo({
        showInFooter: true,
        isPublished: true,
        limit: 50,
        order: "asc",
      });
      return [...res.data].sort((a, b) => a.sortOrder - b.sortOrder);
    },
    enabled,
    staleTime: 60_000,
  });
}
