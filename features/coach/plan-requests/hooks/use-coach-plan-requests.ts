"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  acceptCoachPlanRequest,
  fetchCoachPlanRequestById,
  fetchCoachPlanRequests,
  rejectCoachPlanRequest,
} from "../api";
import type { CoachPlanRequestFilters, RejectPlanRequestInput } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const coachPlanRequestKeys = {
  all: ["coach", "plan-requests"] as const,
  list: (f: CoachPlanRequestFilters) =>
    [...coachPlanRequestKeys.all, "list", f] as const,
  detail: (id: string) => [...coachPlanRequestKeys.all, "detail", id] as const,
};

export function useCoachPlanRequests(filters: CoachPlanRequestFilters = {}) {
  return useQuery({
    queryKey: coachPlanRequestKeys.list(filters),
    queryFn: () => fetchCoachPlanRequests(filters),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
}

export function useCoachPlanRequest(id: string | null | undefined) {
  return useQuery({
    queryKey: coachPlanRequestKeys.detail(id ?? ""),
    queryFn: () => fetchCoachPlanRequestById(id!),
    enabled: Boolean(id?.trim()),
    staleTime: 10_000,
  });
}

export function useAcceptCoachPlanRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => acceptCoachPlanRequest(id),
    onSuccess: async (data) => {
      toast.success("درخواست پذیرفته شد");
      await qc.invalidateQueries({ queryKey: coachPlanRequestKeys.all });
      if (data?.id) {
        qc.setQueryData(coachPlanRequestKeys.detail(data.id), data);
      }
    },
    onError: (e) => toast.error(getErrorMessage(e, "پذیرش درخواست ناموفق بود")),
  });
}

export function useRejectCoachPlanRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: RejectPlanRequestInput;
    }) => rejectCoachPlanRequest(id, input),
    onSuccess: async (data) => {
      toast.success("درخواست رد شد");
      await qc.invalidateQueries({ queryKey: coachPlanRequestKeys.all });
      if (data?.id) {
        qc.setQueryData(coachPlanRequestKeys.detail(data.id), data);
      }
    },
    onError: (e) => toast.error(getErrorMessage(e, "رد درخواست ناموفق بود")),
  });
}
