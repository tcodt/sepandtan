"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import {
  createCertification,
  deleteCertification,
  fetchMyCertifications,
  updateCertification,
  type CreateCertificationInput,
  type UpdateCertificationInput,
} from "./certification-api";
import { coachKeys } from "./hooks";

export const certificationKeys = {
  my: () => [...coachKeys.all, "certification", "my"] as const,
};

export function useMyCertifications(enabled = true) {
  return useQuery({
    queryKey: certificationKeys.my(),
    queryFn: fetchMyCertifications,
    enabled,
    staleTime: 20_000,
  });
}

export function useCreateCertification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCertificationInput) => createCertification(input),
    onSuccess: async () => {
      toast.success("مدرک ثبت شد");
      await qc.invalidateQueries({ queryKey: certificationKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت مدرک ناموفق بود")),
  });
}

export function useUpdateCertification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCertificationInput;
    }) => updateCertification(id, input),
    onSuccess: async () => {
      toast.success("مدرک به‌روز شد");
      await qc.invalidateQueries({ queryKey: certificationKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش مدرک ناموفق بود")),
  });
}

export function useDeleteCertification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCertification(id),
    onSuccess: async () => {
      toast.success("مدرک حذف شد");
      await qc.invalidateQueries({ queryKey: certificationKeys.my() });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف مدرک ناموفق بود")),
  });
}
