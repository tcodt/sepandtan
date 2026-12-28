"use client";

/**
 * Optional seed of start weight into today's log (GET/POST /log).
 * No in-memory fake db.
 */

import { useEffect, useRef } from "react";
import { useUserStore } from "@/lib/store/user-store";
import { useCreateUserLog, useLogByDate } from "@/features/logs/hooks";
import { useCurrentUserPlan } from "@/features/user-plan/hooks";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useSeedStartWeight(onSeeded?: () => void) {
  const user = useUserStore((s) => s.user);
  const date = todayIso();
  const logQ = useLogByDate(Boolean(user?.id) ? date : null);
  const currentQ = useCurrentUserPlan(Boolean(user?.id));
  const createLog = useCreateUserLog();
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    if (!user?.id) return;
    if (logQ.isLoading || currentQ.isLoading) return;
    if (logQ.data?.weightKg != null) {
      didRun.current = true;
      return;
    }

    const startWeight = user.bodyInfo?.weight;
    if (!startWeight || !Number.isFinite(Number(startWeight))) {
      didRun.current = true;
      return;
    }

    didRun.current = true;

    void createLog
      .mutateAsync({
        date,
        weightKg: Number(startWeight),
        userPlanId: currentQ.data?.id,
        userNote: "وزن شروع",
      })
      .then(() => onSeeded?.())
      .catch(() => {
        // silent — user can log manually
      });
  }, [
    user?.id,
    user?.bodyInfo?.weight,
    logQ.isLoading,
    logQ.data?.weightKg,
    currentQ.isLoading,
    currentQ.data?.id,
    createLog,
    date,
    onSeeded,
  ]);
}
