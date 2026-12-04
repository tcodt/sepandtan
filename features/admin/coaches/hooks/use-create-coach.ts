"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { createCoachByAdmin } from "@/features/coaches/apply-api";
import type { AdminCreateCoachInput } from "@/features/coaches/create-coach-types";
import { adminCoachesKeys } from "@/features/admin/coaches/hooks/use-admin-coaches";
import { getErrorMessage } from "@/lib/api/client";

export function useCreateCoachByAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminCreateCoachInput) => createCoachByAdmin(input),
    onSuccess: async () => {
      toast.success("مربی ایجاد شد");
      await queryClient.invalidateQueries({ queryKey: adminCoachesKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "ایجاد مربی ناموفق بود"));
    },
  });
}
