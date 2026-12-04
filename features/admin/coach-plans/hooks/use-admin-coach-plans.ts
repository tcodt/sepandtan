"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchAdminDietPlans, fetchAdminWorkoutPlans } from "../api";
import type { AdminCoachPlansFilters } from "../types";

export const coachPlanKeys = {
  all: ["admin", "coach-plans"] as const,
  workout: (f: AdminCoachPlansFilters) =>
    [...coachPlanKeys.all, "workout", f] as const,
  diet: (f: AdminCoachPlansFilters) =>
    [...coachPlanKeys.all, "diet", f] as const,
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
