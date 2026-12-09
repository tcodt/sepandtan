import type { UserProfile } from "@/lib/types/plan";

/** Canonical paths — single source of truth (no /coach/apply) */
export const COACH_APPLY_PATH = "/role/coach-apply";
export const COACH_PENDING_PATH = "/role-pending?type=coach";
export const COACH_PANEL_PATH = "/coach";

export const STORE_APPLY_PATH = "/role/seller-apply";
export const STORE_PENDING_PATH = "/role-pending?type=seller";
export const STORE_PANEL_PATH = "/seller";

/**
 * مقصد درست برای «درخواست / پنل مربی»
 * Always points at /role/coach-apply for new applications (not /coach/apply).
 */
export function getCoachEntryPath(
  user: UserProfile | null | undefined,
): string {
  if (!user) return "/login";

  if (user.role === "coach") {
    if (user.roleStatus === "approved") return COACH_PANEL_PATH;
    if (user.roleStatus === "pending") return COACH_PENDING_PATH;
    if (user.roleStatus === "rejected") {
      return `${COACH_APPLY_PATH}?from=account`;
    }
    if (user.roleStatus === "suspended") return COACH_PENDING_PATH;
    return COACH_PENDING_PATH;
  }

  // trainee / user — request form
  return `${COACH_APPLY_PATH}?from=account`;
}

export function getStoreEntryPath(
  user: UserProfile | null | undefined,
): string {
  if (!user) return "/login";

  if (user.role === "seller") {
    if (user.roleStatus === "approved") return STORE_PANEL_PATH;
    if (user.roleStatus === "pending") return STORE_PENDING_PATH;
    if (user.roleStatus === "rejected") {
      return `${STORE_APPLY_PATH}?from=account`;
    }
    return STORE_PENDING_PATH;
  }

  return `${STORE_APPLY_PATH}?from=account`;
}

export function hasPendingCoachRequest(
  user: UserProfile | null | undefined,
): boolean {
  return user?.role === "coach" && user.roleStatus === "pending";
}

export function isCoachApplyPath(href: string): boolean {
  return (
    href.startsWith(COACH_APPLY_PATH) || href.includes("/role/coach-apply")
  );
}

export function isCoachPendingPath(href: string): boolean {
  return href.startsWith("/role-pending") && href.includes("type=coach");
}

export function isStoreApplyPath(href: string): boolean {
  return (
    href.startsWith(STORE_APPLY_PATH) || href.includes("/role/seller-apply")
  );
}

export function isStorePendingPath(href: string): boolean {
  return href.startsWith("/role-pending") && href.includes("type=seller");
}
