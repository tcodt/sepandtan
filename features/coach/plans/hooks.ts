"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createDietPlan,
  createWorkoutPlan,
  deleteTemplatePlan,
  fetchMyTemplatePlans,
  togglePublishTemplatePlan,
} from "./api";
import type {
  CoachTemplatePlansFilters,
  CreateDietPlanInput,
  CreateWorkoutPlanInput,
  PlanKind,
} from "./types";
import { getErrorMessage } from "@/lib/api/client";

export const coachTemplatePlanKeys = {
  all: ["coach", "template-plans"] as const,
  list: (f: CoachTemplatePlansFilters) =>
    [...coachTemplatePlanKeys.all, "list", f] as const,
};

export function useMyTemplatePlans(filters: CoachTemplatePlansFilters = {}) {
  return useQuery({
    queryKey: coachTemplatePlanKeys.list(filters),
    queryFn: () => fetchMyTemplatePlans(filters),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
}

export function useCreateWorkoutPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkoutPlanInput) => createWorkoutPlan(input),
    onSuccess: async () => {
      toast.success("برنامه تمرینی ساخته شد");
      await qc.invalidateQueries({ queryKey: coachTemplatePlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ساخت برنامه تمرینی ناموفق بود")),
  });
}

export function useCreateDietPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDietPlanInput) => createDietPlan(input),
    onSuccess: async () => {
      toast.success("برنامه غذایی ساخته شد");
      await qc.invalidateQueries({ queryKey: coachTemplatePlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ساخت برنامه غذایی ناموفق بود")),
  });
}

export function useDeleteTemplatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: PlanKind }) =>
      deleteTemplatePlan(id, kind),
    onSuccess: async () => {
      toast.success("برنامه حذف شد");
      await qc.invalidateQueries({ queryKey: coachTemplatePlanKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف برنامه ناموفق بود")),
  });
}

export function useTogglePublishTemplatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: PlanKind }) =>
      togglePublishTemplatePlan(id, kind),
    onSuccess: async () => {
      toast.success("وضعیت انتشار به‌روز شد");
      await qc.invalidateQueries({ queryKey: coachTemplatePlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "تغییر وضعیت انتشار ناموفق بود")),
  });
}
