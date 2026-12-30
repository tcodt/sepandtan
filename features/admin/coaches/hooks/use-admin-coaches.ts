"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  deleteCoachByAdmin,
  fetchAdminCoaches,
  updateCoachByAdmin,
} from "../api";
import type {
  AdminCoachesFilters,
  UpdateCoachByAdminPayload,
  UpdateCoachByAdminResult,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";
import { adminUsersKeys } from "@/features/admin/users/hooks/use-admin-users";
import { rememberAdminRoleLock } from "@/lib/role-lock";

export const adminCoachesKeys = {
  all: ["admin", "coaches"] as const,
  list: (filters: AdminCoachesFilters) =>
    [...adminCoachesKeys.all, "list", filters] as const,
};

export function useAdminCoaches(filters: AdminCoachesFilters) {
  return useQuery({
    queryKey: adminCoachesKeys.list(filters),
    queryFn: () => fetchAdminCoaches(filters),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });
}

export function useUpdateCoachByAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      coachId,
      payload,
      userId,
    }: {
      coachId: string;
      payload: UpdateCoachByAdminPayload;
      userId?: string | null;
    }): Promise<UpdateCoachByAdminResult> =>
      updateCoachByAdmin(coachId, payload, { userId }),

    onSuccess: async (data: UpdateCoachByAdminResult, vars) => {
      const status = vars.payload.status;
      const userId = vars.userId?.trim() || data.userId;
      const roleSynced = data.roleSynced === true;
      const roleError = data.roleError;
      const reason = vars.payload.rejectionReason?.trim();

      if (status === "APPROVED") {
        if (userId) rememberAdminRoleLock(userId, "coach");
        if (roleSynced) {
          toast.success(
            "مربی تأیید شد. از کاربر بخواهید یک‌بار خارج شود و دوباره وارد شود تا توکن نقش COACH بگیرد.",
          );
        } else {
          toast.success("وضعیت مربی به تأیید شده تغییر کرد");
          if (roleError) toast.warning(roleError);
        }
      } else if (status === "REJECTED") {
        if (userId) rememberAdminRoleLock(userId, "coach");
        toast.success(
          reason
            ? "درخواست رد شد. دلیل برای کاربر ثبت شد"
            : "درخواست مربی رد شد",
        );
        if (reason) {
          toast.message("دلیل رد", { description: reason });
        }
        if (!roleSynced && roleError) toast.warning(roleError);
      } else if (status === "SUSPENDED") {
        toast.success("مربی معلق شد");
      } else if (status === "DELETED") {
        toast.success("مربی حذف شد");
      } else {
        toast.success("وضعیت مربی به‌روزرسانی شد");
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminCoachesKeys.all }),
        queryClient.invalidateQueries({ queryKey: adminUsersKeys.all }),
      ]);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "به‌روزرسانی وضعیت مربی ناموفق بود"));
    },
  });
}

export function useDeleteCoachByAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (coachId: string) => deleteCoachByAdmin(coachId),
    onSuccess: async () => {
      toast.success("مربی حذف شد");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminCoachesKeys.all }),
        queryClient.invalidateQueries({ queryKey: adminUsersKeys.all }),
      ]);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "حذف مربی ناموفق بود"));
    },
  });
}
