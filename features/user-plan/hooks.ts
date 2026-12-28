"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api/client";
import {
  activateUserPlanAsCoach,
  cancelUserPlanAsCoach,
  updateUserPlanDatesAsCoach,
  createDraftFromRequest,
  fetchCoachUserPlanDetail,
  fetchCoachUserPlans,
  fetchCurrentUserPlan,
  fetchMyUserPlans,
  fetchUserPlanDiet,
  fetchUserPlanWorkout,
} from "./api";
import type {
  ActivateUserPlanInput,
  UpdateUserPlanDatesInput,
  CoachUserPlanFilters,
} from "./types";

export const userPlanKeys = {
  all: ["user-plan"] as const,
  current: () => [...userPlanKeys.all, "current"] as const,
  my: () => [...userPlanKeys.all, "my"] as const,
  workout: (planId: string) =>
    [...userPlanKeys.all, "workout", planId] as const,
  diet: (planId: string) => [...userPlanKeys.all, "diet", planId] as const,
  coachList: (f: CoachUserPlanFilters) =>
    [...userPlanKeys.all, "coach-list", f] as const,
  coachDetail: (id: string) =>
    [...userPlanKeys.all, "coach-detail", id] as const,
};

export function useCurrentUserPlan(enabled = true) {
  return useQuery({
    queryKey: userPlanKeys.current(),
    queryFn: fetchCurrentUserPlan,
    enabled,
    staleTime: 15_000,
  });
}

export function useMyUserPlans(enabled = true) {
  return useQuery({
    queryKey: userPlanKeys.my(),
    queryFn: fetchMyUserPlans,
    enabled,
    staleTime: 30_000,
  });
}

export function useUserPlanWorkout(
  planId: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: userPlanKeys.workout(planId ?? ""),
    queryFn: () => fetchUserPlanWorkout(planId!),
    enabled: Boolean(planId) && enabled,
    staleTime: 30_000,
  });
}

export function useUserPlanDiet(
  planId: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: userPlanKeys.diet(planId ?? ""),
    queryFn: () => fetchUserPlanDiet(planId!),
    enabled: Boolean(planId) && enabled,
    staleTime: 30_000,
  });
}

/** GET /user-plan/coach */
export function useCoachUserPlans(filters: CoachUserPlanFilters = {}) {
  return useQuery({
    queryKey: userPlanKeys.coachList(filters),
    queryFn: () => fetchCoachUserPlans(filters),
    placeholderData: (p) => p,
    staleTime: 20_000,
  });
}

/** GET /user-plan/coach/{id} */
export function useCoachUserPlanDetail(id: string | null, enabled = true) {
  return useQuery({
    queryKey: userPlanKeys.coachDetail(id ?? ""),
    queryFn: () => fetchCoachUserPlanDetail(id!),
    enabled: Boolean(id) && enabled,
    staleTime: 15_000,
  });
}

export function useActivateUserPlanAsCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: ActivateUserPlanInput;
    }) => activateUserPlanAsCoach(id, input),
    onSuccess: async () => {
      toast.success("برنامه فعال شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "فعال‌سازی برنامه ناموفق بود")),
  });
}

export function useCancelUserPlanAsCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelUserPlanAsCoach(id),
    onSuccess: async () => {
      toast.success("برنامه لغو شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "لغو برنامه ناموفق بود")),
  });
}

export function useUpdateUserPlanDatesAsCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateUserPlanDatesInput;
    }) => updateUserPlanDatesAsCoach(id, input),
    onSuccess: async () => {
      toast.success("تاریخ برنامه به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "تغییر تاریخ برنامه ناموفق بود")),
  });
}

export function useCreateDraftFromRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => createDraftFromRequest(requestId),
    onSuccess: async () => {
      toast.success("پیش‌نویس برنامه ساخته شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ساخت پیش‌نویس ناموفق بود")),
  });
}
