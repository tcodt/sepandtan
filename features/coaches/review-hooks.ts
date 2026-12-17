"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/client";
import {
  fetchMyCoachReviews,
  replyToCoachReview,
  type CoachReviewStatusFilter,
} from "./review-api";
import { coachKeys } from "./hooks";

export const reviewKeys = {
  my: (status: string, page: number) =>
    [...coachKeys.all, "review", "my", status, page] as const,
};

export function useMyCoachReviews(opts?: {
  page?: number;
  status?: CoachReviewStatusFilter;
  enabled?: boolean;
}) {
  const page = opts?.page ?? 1;
  const status = opts?.status ?? "ALL";
  return useQuery({
    queryKey: reviewKeys.my(status, page),
    queryFn: () =>
      fetchMyCoachReviews({ page, limit: 20, status, order: "desc" }),
    enabled: opts?.enabled !== false,
    staleTime: 20_000,
  });
}

export function useReplyToCoachReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: string }) =>
      replyToCoachReview(id, answer),
    onSuccess: async () => {
      toast.success("پاسخ ثبت شد");
      await qc.invalidateQueries({
        queryKey: [...coachKeys.all, "review"],
      });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت پاسخ ناموفق بود")),
  });
}
