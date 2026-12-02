"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { fetchAdminCertifications, verifyCertification } from "../api";
import type { AdminCertificationsFilters } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const certificationKeys = {
  all: ["admin", "certifications"] as const,
  list: (f: AdminCertificationsFilters) =>
    [...certificationKeys.all, "list", f] as const,
};

export function useAdminCertifications(
  filters: AdminCertificationsFilters = {},
) {
  return useQuery({
    queryKey: certificationKeys.list(filters),
    queryFn: () => fetchAdminCertifications(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useVerifyCertification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isVerified }: { id: string; isVerified: boolean }) =>
      verifyCertification(id, isVerified),
    onSuccess: async (_data, vars) => {
      toast.success(vars.isVerified ? "مدرک تأیید شد" : "تأیید مدرک لغو شد");
      await qc.invalidateQueries({ queryKey: certificationKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "عملیات تأیید مدرک ناموفق بود"));
    },
  });
}
