"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";

import { getMyProfile } from "@/lib/api/auth";
import { mapProfileResponseToUser } from "@/lib/api/mappers/user";
import { useUserStore } from "@/lib/store/user-store";
import type { UserProfile } from "@/lib/types/plan";

export type RoleSyncState = "pending" | "approved" | "rejected" | "suspended";

function resolveSyncState(
  user: UserProfile,
  pendingType: "coach" | "seller" | null,
): RoleSyncState {
  if (user.roleStatus === "pending") return "pending";
  if (user.roleStatus === "rejected") return "rejected";
  if (user.roleStatus === "suspended") return "suspended";

  // نقش حرفه‌ای تأییدشده
  if (user.role === "coach" || user.role === "seller") {
    return "approved";
  }

  // هنوز USER است ولی روی صفحه pending هستیم / apply زده
  if (user.role === "trainee" && pendingType) {
    return "pending";
  }

  // بدون درخواست حرفه‌ای — state بی‌معنا؛ pending نمایش نده
  return "pending";
}

function resolveRedirect(
  user: UserProfile,
  state: RoleSyncState,
): string | null {
  if (state !== "approved") return null;

  if (user.role === "coach") return "/coach";
  if (user.role === "seller") return "/seller";
  if (user.role === "admin") return "/admin";

  // trainee را از role-pending به onboarding هل نده
  return null;
}

function isSameAuthUser(a: UserProfile | null, b: UserProfile): boolean {
  if (!a) return false;
  return (
    a.id === b.id &&
    a.role === b.role &&
    a.roleStatus === b.roleStatus &&
    a.onboardingCompleted === b.onboardingCompleted &&
    a.onboardingStatus === b.onboardingStatus
  );
}

/**
 * بک‌اند تا approve هنوز USER می‌دهد.
 * local pending (بعد از apply) را حفظ کن.
 */
function mergeWithLocalPending(
  mapped: UserProfile,
  local: UserProfile | null,
): UserProfile {
  if (mapped.role === "coach" || mapped.role === "seller") {
    return {
      ...mapped,
      roleStatus:
        mapped.roleStatus === "pending" ||
        mapped.roleStatus === "rejected" ||
        mapped.roleStatus === "suspended"
          ? mapped.roleStatus
          : "approved",
    };
  }

  if (
    local &&
    local.roleStatus === "pending" &&
    (local.role === "coach" || local.role === "seller") &&
    mapped.role === "trainee"
  ) {
    return {
      ...mapped,
      role: local.role,
      roles: [local.role],
      roleStatus: "pending",
    };
  }

  return mapped;
}

export function useRoleStatusSync(enabled: boolean) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");
  const pendingType =
    typeParam === "seller" || typeParam === "store"
      ? ("seller" as const)
      : typeParam === "coach"
        ? ("coach" as const)
        : null;

  const setAuthFromBackend = useUserStore((s) => s.setAuthFromBackend);
  const didRedirectRef = useRef(false);
  const lastSyncedKeyRef = useRef<string>("");

  const query = useQuery({
    queryKey: ["role-status-sync"],
    queryFn: getMyProfile,
    enabled,
    refetchInterval: 8_000,
    refetchOnWindowFocus: true,
    staleTime: 0,
    retry: 1,
  });

  useEffect(() => {
    if (!query.data) return;

    const mapped = mapProfileResponseToUser(query.data);
    const local = useUserStore.getState().user;
    const merged = mergeWithLocalPending(mapped, local);

    const syncKey = `${merged.id}|${merged.role}|${merged.roleStatus}|${merged.onboardingStatus}`;
    if (lastSyncedKeyRef.current === syncKey) return;

    const current = useUserStore.getState().user;
    if (!isSameAuthUser(current, merged)) {
      setAuthFromBackend(merged);
    }
    lastSyncedKeyRef.current = syncKey;

    const state = resolveSyncState(merged, pendingType);

    // فقط وقتی واقعاً coach/seller تأیید شده
    if (
      state === "approved" &&
      (merged.role === "coach" || merged.role === "seller") &&
      !didRedirectRef.current
    ) {
      const href = resolveRedirect(merged, state);
      if (href) {
        didRedirectRef.current = true;
        const t = window.setTimeout(() => {
          router.replace(href);
        }, 1800);
        return () => window.clearTimeout(t);
      }
    }
  }, [query.data, setAuthFromBackend, router, pendingType]);

  const storeUser = useUserStore((s) => s.user);
  const syncState: RoleSyncState = storeUser
    ? resolveSyncState(storeUser, pendingType)
    : "pending";

  return {
    isChecking: query.isFetching,
    syncState,
    user: storeUser,
    refetch: query.refetch,
  };
}
