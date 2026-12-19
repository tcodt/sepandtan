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
  my: (status: string, page: number, coachId: string) =>
    [...coachKeys.all, "review", "my", status, page, coachId] as const,
};

export function useMyCoachReviews(opts?: {
  page?: number;
  status?: CoachReviewStatusFilter;
  coachId?: string | null;
  enabled?: boolean;
}) {
  const page = opts?.page ?? 1;
  const status = opts?.status ?? "ALL";
  const coachId = opts?.coachId ?? "";

  return useQuery({
    queryKey: reviewKeys.my(status, page, coachId),
    queryFn: () =>
      fetchMyCoachReviews({
        page,
        limit: 20,
        status,
        order: "desc",
        coachId: coachId || null,
      }),
    enabled: opts?.enabled !== false,
    staleTime: 20_000,
    // 404 handled inside fetch → empty list; do not surface as hard error
    retry: (count, err) => {
      const statusCode =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (statusCode === 404) return false;
      return count < 1;
    },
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
