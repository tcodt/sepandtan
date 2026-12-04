"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  answerStoreReview,
  approveStoreReview,
  deleteStoreReview,
  fetchAdminStoreReviews,
  rejectStoreReview,
} from "../api";
import type { AdminStoreReviewFilters } from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const storeReviewKeys = {
  all: ["admin", "store-reviews"] as const,
  list: (f: AdminStoreReviewFilters) =>
    [...storeReviewKeys.all, "list", f] as const,
};

export function useAdminStoreReviews(filters: AdminStoreReviewFilters = {}) {
  return useQuery({
    queryKey: storeReviewKeys.list(filters),
    queryFn: () => fetchAdminStoreReviews(filters),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
}

function useReviewAction(
  fn: (id: string) => Promise<void>,
  successMsg: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      toast.success(successMsg);
      await qc.invalidateQueries({ queryKey: storeReviewKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "عملیات ناموفق بود")),
  });
}

export function useApproveStoreReview() {
  return useReviewAction(approveStoreReview, "نظر تأیید شد");
}

export function useRejectStoreReview() {
  return useReviewAction(rejectStoreReview, "نظر رد شد");
}

export function useDeleteStoreReview() {
  return useReviewAction(deleteStoreReview, "نظر حذف شد");
}

export function useAnswerStoreReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: string }) =>
      answerStoreReview(id, answer),
    onSuccess: async () => {
      toast.success("پاسخ ثبت شد");
      await qc.invalidateQueries({ queryKey: storeReviewKeys.all });
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت پاسخ ناموفق بود")),
  });
}
