"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { requestCoachRole, requestStoreRole } from "../api";
import type { CreateCoachPayload, CreateStorePayload } from "../types";
import { getErrorMessage } from "@/lib/api/client";
import { useUserStore } from "@/lib/store/user-store";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";
import { PROFILE_QUERY_KEY } from "@/features/auth/hooks/use-auth";

export function useRequestCoachRole() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const setAuthFromBackend = useUserStore((s) => s.setAuthFromBackend);

  return useMutation({
    mutationFn: async (payload: CreateCoachPayload) => {
      const userId = user?.id;
      if (!userId) throw new Error("وارد حساب نشده‌اید");
      return requestCoachRole(userId, payload);
    },
    onSuccess: async () => {
      clearRoleFlowIntent();
      const current = useUserStore.getState().user;
      if (current) {
        setAuthFromBackend({
          ...current,
          role: "coach",
          roles: ["coach"],
          roleStatus: "pending",
        });
      }
      toast.success("درخواست مربیگری ثبت شد و در صف بررسی است");
      await queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
      router.replace("/role-pending?type=coach");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "ثبت درخواست مربیگری ناموفق بود"));
    },
  });
}

export function useRequestStoreRole() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const setAuthFromBackend = useUserStore((s) => s.setAuthFromBackend);

  return useMutation({
    mutationFn: async (payload: CreateStorePayload) => {
      const userId = user?.id;
      if (!userId) throw new Error("وارد حساب نشده‌اید");
      return requestStoreRole(userId, payload);
    },
    onSuccess: async () => {
      clearRoleFlowIntent();
      const current = useUserStore.getState().user;
      if (current) {
        setAuthFromBackend({
          ...current,
          role: "seller",
          roles: ["seller"],
          roleStatus: "pending",
        });
      }
      toast.success("درخواست فروشندگی ثبت شد");
      await queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
      router.replace("/role-pending?type=seller");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "ثبت درخواست فروشندگی ناموفق بود"));
    },
  });
}
