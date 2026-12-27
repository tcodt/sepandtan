"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  deleteAdminCoachPlan,
  fetchAdminDietPlanById,
  fetchAdminDietPlans,
  fetchAdminWorkoutPlanById,
  fetchAdminWorkoutPlans,
  publishAdminCoachPlan,
} from "../api";
import type { AdminCoachPlansFilters } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const coachPlanKeys = {
  all: ["admin", "coach-plans"] as const,
  workout: (f: AdminCoachPlansFilters) =>
    [...coachPlanKeys.all, "workout", f] as const,
  diet: (f: AdminCoachPlansFilters) =>
    [...coachPlanKeys.all, "diet", f] as const,
  detail: (kind: "workout" | "diet", id: string) =>
    [...coachPlanKeys.all, "detail", kind, id] as const,
};

export function useAdminWorkoutPlans(filters: AdminCoachPlansFilters = {}) {
  return useQuery({
    queryKey: coachPlanKeys.workout(filters),
    queryFn: () => fetchAdminWorkoutPlans(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useAdminDietPlans(filters: AdminCoachPlansFilters = {}) {
  return useQuery({
    queryKey: coachPlanKeys.diet(filters),
    queryFn: () => fetchAdminDietPlans(filters),
    placeholderData: (prev) => prev,
    staleTime: 20_000,
  });
}

export function useAdminCoachPlanDetail(
  id: string | null,
  kind: "workout" | "diet",
  enabled: boolean,
) {
  return useQuery({
    queryKey: coachPlanKeys.detail(kind, id ?? ""),
    queryFn: () =>
      kind === "workout"
        ? fetchAdminWorkoutPlanById(id!)
        : fetchAdminDietPlanById(id!),
    enabled: Boolean(enabled && id),
    staleTime: 15_000,
  });
}

export function usePublishAdminCoachPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      kind,
      nextPublished,
    }: {
      id: string;
      kind: "workout" | "diet";
      /** optional explicit target; omit to let server toggle */
      nextPublished?: boolean;
    }) => publishAdminCoachPlan(id, kind, nextPublished),
    onSuccess: async () => {
      toast.success("وضعیت انتشار به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: coachPlanKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "تغییر انتشار ناموفق بود"));
    },
  });
}

export function useDeleteAdminCoachPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: "workout" | "diet" }) =>
      deleteAdminCoachPlan(id, kind),
    onSuccess: async () => {
      toast.success("برنامه حذف شد");
      await qc.invalidateQueries({ queryKey: coachPlanKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "حذف برنامه ناموفق بود"));
    },
  });
}
