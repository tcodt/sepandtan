"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  deleteReport,
  fetchAdminReports,
  fetchReportById,
  fetchReportStats,
  updateReportStatus,
} from "../api";
import type { AdminReportsFilters, ReportStatus } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const reportKeys = {
  all: ["admin", "reports"] as const,
  list: (f: AdminReportsFilters) => [...reportKeys.all, "list", f] as const,
  stats: () => [...reportKeys.all, "stats"] as const,
  detail: (id: string) => [...reportKeys.all, "detail", id] as const,
};

export function useAdminReports(filters: AdminReportsFilters) {
  return useQuery({
    queryKey: reportKeys.list(filters),
    queryFn: () => fetchAdminReports(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useReportStats() {
  return useQuery({
    queryKey: reportKeys.stats(),
    queryFn: fetchReportStats,
    staleTime: 30_000,
  });
}

export function useReportDetail(id: string | null) {
  return useQuery({
    queryKey: reportKeys.detail(id ?? ""),
    queryFn: () => fetchReportById(id!),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useUpdateReportStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReportStatus }) =>
      updateReportStatus(id, { status }),
    onSuccess: async () => {
      toast.success("وضعیت گزارش به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "تغییر وضعیت ناموفق بود")),
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReport(id),
    onSuccess: async () => {
      toast.success("گزارش حذف شد");
      await qc.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف ناموفق بود")),
  });
}
