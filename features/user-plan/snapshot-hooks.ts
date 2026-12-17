"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import type { PlanKind } from "@/features/coach/plans/types";
import {
  applyTemplateSnapshotToUserPlan,
  putUserPlanDietSnapshot,
  putUserPlanWorkoutSnapshot,
} from "./snapshot-api";
import type { DietSnapshotInput, WorkoutSnapshotInput } from "./snapshot-types";
import { userPlanKeys } from "./hooks";

export function useApplyTemplateSnapshot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      userPlanId: string;
      templateId: string;
      kind: PlanKind;
    }) => applyTemplateSnapshotToUserPlan(input),
    onSuccess: async (res) => {
      const label = res.kind === "workout" ? "ورزشی" : "غذایی";
      toast.success(
        `اسنپ‌شات ${label} اعمال شد (${res.phaseCount.toLocaleString("fa-IR")} فاز)`,
      );
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "اعمال قالب روی برنامه هنرجو ناموفق بود")),
  });
}

export function usePutWorkoutSnapshot(userPlanId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workout: WorkoutSnapshotInput) =>
      putUserPlanWorkoutSnapshot(userPlanId, workout),
    onSuccess: async () => {
      toast.success("اسنپ‌شات ورزشی ذخیره شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ذخیره اسنپ‌شات ورزشی ناموفق بود")),
  });
}

export function usePutDietSnapshot(userPlanId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (diet: DietSnapshotInput) =>
      putUserPlanDietSnapshot(userPlanId, diet),
    onSuccess: async () => {
      toast.success("اسنپ‌شات غذایی ذخیره شد");
      await qc.invalidateQueries({ queryKey: userPlanKeys.all });
    },
    onError: (e) =>
      toast.error(getErrorMessage(e, "ذخیره اسنپ‌شات غذایی ناموفق بود")),
  });
}
