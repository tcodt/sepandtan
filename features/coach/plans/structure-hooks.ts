"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import type { PlanKind } from "./types";
import {
  addDietMeal,
  addDietMealItem,
  addWorkoutExercise,
  createDietDay,
  createDietPhase,
  createWorkoutDay,
  createWorkoutPhase,
  deleteDietDay,
  deleteDietMeal,
  deleteDietMealItem,
  copyDietDay,
  updateDietMealItem,
  updateDietMeal,
  deleteDietPhase,
  deleteWorkoutDay,
  deleteWorkoutExercise,
  deleteWorkoutPhase,
  searchCatalogExercises,
  searchCatalogFoods,
  listCatalogExercises,
  listCatalogFoods,
  listCategorySelector,
  structureQueryKey,
  updateWorkoutDay,
  loadWorkoutPhasesWithDays,
  loadDietPhasesWithDays,
} from "./structure-api";
import type {
  CreateDietDayInput,
  CreateDietMealInput,
  CreateDietMealItemInput,
  CopyDietDayInput,
  UpdateDietMealItemInput,
  UpdateDietMealInput,
  CreatePhaseInput,
  CreateWorkoutDayInput,
  CreateWorkoutExerciseInput,
} from "./structure-types";
import { coachTemplatePlanKeys } from "./hooks";
import { fetchMyTemplatePlanById } from "./api";

export function usePlanDetail(planId: string, kind: PlanKind, enabled = true) {
  return useQuery({
    queryKey: structureQueryKey(kind, planId),
    queryFn: async () => {
      const plan = await fetchMyTemplatePlanById(planId, kind);
      const phases =
        kind === "workout"
          ? await loadWorkoutPhasesWithDays(plan.raw)
          : await loadDietPhasesWithDays(plan.raw);
      return { ...plan, phases };
    },
    enabled: Boolean(planId) && enabled,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

function invalidatePlan(
  qc: ReturnType<typeof useQueryClient>,
  kind: PlanKind,
  planId: string,
) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: structureQueryKey(kind, planId) }),
    qc.refetchQueries({ queryKey: structureQueryKey(kind, planId) }),
    qc.invalidateQueries({ queryKey: coachTemplatePlanKeys.all }),
  ]);
}

/* ----------------------------- workout ----------------------------- */

export function useCreateWorkoutPhase(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePhaseInput) => createWorkoutPhase(planId, input),
    onSuccess: () => {
      toast.success("فاز اضافه شد");
    },
    onError: (e) => toast.error(getErrorMessage(e, "ساخت فاز ناموفق بود")),
    onSettled: async () => {
      await invalidatePlan(qc, "workout", planId);
    },
  });
}

export function useDeleteWorkoutPhase(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (phaseId: string) => deleteWorkoutPhase(phaseId),
    onSuccess: async () => {
      toast.success("فاز حذف شد");
      await invalidatePlan(qc, "workout", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف فاز ناموفق بود")),
  });
}

export function useCreateWorkoutDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkoutDayInput) =>
      createWorkoutDay(planId, input),
    onSuccess: () => {
      toast.success("روز اضافه شد");
    },
    onError: (e) => toast.error(getErrorMessage(e, "ساخت روز ناموفق بود")),
    onSettled: async () => {
      await invalidatePlan(qc, "workout", planId);
    },
  });
}

export function useUpdateWorkoutDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      dayId,
      input,
    }: {
      dayId: string;
      input: Partial<CreateWorkoutDayInput> & { isRestDay?: boolean };
    }) => updateWorkoutDay(dayId, input),
    onSuccess: () => {
      toast.success("روز به‌روز شد");
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش روز ناموفق بود")),
    onSettled: async () => {
      await invalidatePlan(qc, "workout", planId);
    },
  });
}

export function useDeleteWorkoutDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dayId: string) => deleteWorkoutDay(dayId),
    onSuccess: async () => {
      toast.success("روز حذف شد");
      await invalidatePlan(qc, "workout", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف روز ناموفق بود")),
  });
}

export function useAddWorkoutExercise(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      dayId,
      input,
    }: {
      dayId: string;
      input: CreateWorkoutExerciseInput;
    }) => addWorkoutExercise(dayId, input),
    onSuccess: () => {
      toast.success("حرکت اضافه شد");
    },
    onError: (e) => toast.error(getErrorMessage(e, "افزودن حرکت ناموفق بود")),
    onSettled: async () => {
      await invalidatePlan(qc, "workout", planId);
    },
  });
}

export function useDeleteWorkoutExercise(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => deleteWorkoutExercise(itemId),
    onSuccess: async () => {
      toast.success("حرکت حذف شد");
      await invalidatePlan(qc, "workout", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف حرکت ناموفق بود")),
  });
}

/* ----------------------------- diet ----------------------------- */

export function useCreateDietPhase(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePhaseInput) => createDietPhase(planId, input),
    onSuccess: async () => {
      toast.success("فاز غذایی اضافه شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ساخت فاز غذایی ناموفق بود")),
  });
}

export function useDeleteDietPhase(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (phaseId: string) => deleteDietPhase(phaseId),
    onSuccess: async () => {
      toast.success("فاز حذف شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف فاز ناموفق بود")),
  });
}

export function useCreateDietDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDietDayInput) => createDietDay(planId, input),
    onSuccess: async () => {
      toast.success("روز غذایی اضافه شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "ساخت روز ناموفق بود")),
  });
}

export function useDeleteDietDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dayId: string) => deleteDietDay(dayId),
    onSuccess: async () => {
      toast.success("روز حذف شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف روز ناموفق بود")),
  });
}

export function useAddDietMeal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      dayId,
      input,
    }: {
      dayId: string;
      input: CreateDietMealInput;
    }) => addDietMeal(dayId, input),
    onSuccess: async () => {
      toast.success("وعده اضافه شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "افزودن وعده ناموفق بود")),
  });
}

export function useDeleteDietMeal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mealId: string) => deleteDietMeal(mealId),
    onSuccess: async () => {
      toast.success("وعده حذف شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف وعده ناموفق بود")),
  });
}

export function useAddDietMealItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      mealId,
      input,
    }: {
      mealId: string;
      input: CreateDietMealItemInput;
    }) => addDietMealItem(mealId, input),
    onSuccess: async () => {
      toast.success("ماده غذایی اضافه شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "افزودن ماده غذایی ناموفق بود")),
  });
}

export function useDeleteDietMealItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => deleteDietMealItem(itemId),
    onSuccess: async () => {
      toast.success("آیتم حذف شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "حذف آیتم ناموفق بود")),
  });
}

/* ----------------------------- catalog ----------------------------- */

export function useUpdateDietMeal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      mealId,
      input,
    }: {
      mealId: string;
      input: UpdateDietMealInput;
    }) => updateDietMeal(mealId, input),
    onSuccess: async () => {
      toast.success("وعده به‌روزرسانی شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش وعده ناموفق بود")),
  });
}

export function useUpdateDietMealItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      input,
    }: {
      itemId: string;
      input: UpdateDietMealItemInput;
    }) => updateDietMealItem(itemId, input),
    onSuccess: async () => {
      toast.success("آیتم وعده به‌روزرسانی شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "ویرایش آیتم ناموفق بود")),
  });
}

export function useCopyDietDay(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      dayId,
      input,
    }: {
      dayId: string;
      input: CopyDietDayInput;
    }) => copyDietDay(dayId, input),
    onSuccess: async () => {
      toast.success("روز کپی شد");
      await invalidatePlan(qc, "diet", planId);
    },
    onError: (e) => toast.error(getErrorMessage(e, "کپی روز ناموفق بود")),
  });
}

export function useCatalogExerciseSearch(title: string, enabled: boolean) {
  return useQuery({
    queryKey: ["catalog", "exercise", "selector", title] as const,
    queryFn: () => searchCatalogExercises(title || undefined),
    enabled,
    staleTime: 30_000,
  });
}

export function useCatalogFoodSearch(name: string, enabled: boolean) {
  return useQuery({
    queryKey: ["catalog", "food", "selector", name] as const,
    queryFn: () => searchCatalogFoods(name || undefined),
    enabled,
    staleTime: 30_000,
  });
}

export function useCatalogExerciseBrowse(enabled = true) {
  return useQuery({
    queryKey: ["catalog", "exercise", "browse"] as const,
    queryFn: () => listCatalogExercises({ limit: 48 }),
    enabled,
    staleTime: 60_000,
  });
}

export function useCatalogFoodBrowse(enabled = true) {
  return useQuery({
    queryKey: ["catalog", "food", "browse"] as const,
    queryFn: () => listCatalogFoods({ limit: 48 }),
    enabled,
    staleTime: 60_000,
  });
}

export function useCategorySelector(enabled = true) {
  return useQuery({
    queryKey: ["categories", "selector"] as const,
    queryFn: () => listCategorySelector(),
    enabled,
    staleTime: 120_000,
  });
}
