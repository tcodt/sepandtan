"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { deleteAdminMedia, fetchAdminMedia } from "../api";
import type { AdminMediaFilters } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const mediaKeys = {
  all: ["admin", "media"] as const,
  list: (f: AdminMediaFilters) => [...mediaKeys.all, "list", f] as const,
};

export function useAdminMedia(filters: AdminMediaFilters = {}) {
  return useQuery({
    queryKey: mediaKeys.list(filters),
    queryFn: () => fetchAdminMedia(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useDeleteAdminMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (url: string) => deleteAdminMedia(url),
    onSuccess: async () => {
      toast.success("رسانه حذف شد");
      await qc.invalidateQueries({ queryKey: mediaKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف رسانه ناموفق بود")),
  });
}
