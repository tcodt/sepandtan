import type { UserProfile } from "@/lib/types/plan";

/**
 * مقصد درست برای «درخواست / پنل مربی»
 */
export function getCoachEntryPath(
  user: UserProfile | null | undefined,
): string {
  if (!user) return "/login";

  if (user.role === "coach") {
    if (user.roleStatus === "approved") return "/coach";
    if (user.roleStatus === "pending") return "/role-pending?type=coach";
    if (user.roleStatus === "rejected") return "/role/coach-apply?from=account";
    if (user.roleStatus === "suspended") return "/role-pending?type=coach";
    // fallback
    return "/role-pending?type=coach";
  }

  // USER — هنوز درخواست نداده
  return "/role/coach-apply?from=account";
}

export function getStoreEntryPath(
  user: UserProfile | null | undefined,
): string {
  if (!user) return "/login";

  if (user.role === "seller") {
    if (user.roleStatus === "approved") return "/seller";
    if (user.roleStatus === "pending") return "/role-pending?type=seller";
    if (user.roleStatus === "rejected")
      return "/role/seller-apply?from=account";
    return "/role-pending?type=seller";
  }

  return "/role/seller-apply?from=account";
}

export function hasPendingCoachRequest(
  user: UserProfile | null | undefined,
): boolean {
  return user?.role === "coach" && user.roleStatus === "pending";
}
