import type { UserProfile } from "@/lib/types/plan";

/** مسیرهایی که فقط برای USER معنا دارند */
const TRAINEE_FITNESS_PREFIXES = ["/onboarding", "/dashboard"] as const;

/** مسیرهای درخواست حرفه‌ای */
const ROLE_FLOW_PREFIXES = [
  "/role-selection",
  "/role/coach-apply",
  "/role/seller-apply",
  "/role-pending",
] as const;

function pathStartsWithAny(path: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (p) => path === p || path.startsWith(`${p}/`) || path.startsWith(p),
  );
}

export function needsOnboarding(user: UserProfile | null | undefined): boolean {
  if (!user) return false;
  if (user.role !== "trainee") return false;
  if (
    user.professionalRoleLock === "seller" ||
    user.professionalRoleLock === "coach"
  ) {
    return false;
  }
  return !(user.onboardingCompleted || user.onboardingStatus === "completed");
}

export function getHomePathForRole(role: UserProfile["role"]): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "coach":
      return "/coach";
    case "seller":
      return "/seller";
    default:
      return "/dashboard";
  }
}

/** بعد از ثبت‌نام → Dashboard */
export function getPostRegisterRedirect(user: UserProfile): string {
  if (user.accountStatus === "SUSPENDED") return "/login?reason=suspended";
  if (user.accountStatus === "DELETED") return "/login?reason=deleted";
  if (user.role === "admin") return "/admin";
  if (user.role === "coach") {
    return user.roleStatus === "approved"
      ? "/coach"
      : "/role-pending?type=coach";
  }
  if (user.role === "seller") {
    return user.roleStatus === "approved"
      ? "/seller"
      : "/role-pending?type=seller";
  }
  return "/dashboard";
}

/**
 * بعد از login — intent را برای هل دادن به apply استفاده نکن
 */
export function getCanonicalPathForUser(user: UserProfile): string {
  if (user.accountStatus === "SUSPENDED") return "/login?reason=suspended";
  if (user.accountStatus === "DELETED") return "/login?reason=deleted";

  if (user.role === "admin") return "/admin";

  if (user.role === "coach") {
    if (user.roleStatus && user.roleStatus !== "approved") {
      return "/role-pending?type=coach";
    }
    return "/coach";
  }

  if (user.role === "seller") {
    if (user.roleStatus && user.roleStatus !== "approved") {
      return "/role-pending?type=seller";
    }
    return "/seller";
  }

  return "/dashboard";
}

export function getPostAuthRedirect(user: UserProfile): string {
  return getCanonicalPathForUser(user);
}

/**
 * null = روی همین path بمان
 * عمداً intent را برای onboarding/dashboard/account اعمال نمی‌کنیم
 */
export function getRoleMismatchRedirect(
  user: UserProfile,
  pathname: string,
): string | null {
  const path = pathname.split("?")[0] || pathname;

  if (user.accountStatus === "SUSPENDED" || user.accountStatus === "DELETED") {
    return getCanonicalPathForUser(user);
  }

  const onTraineeFitness = pathStartsWithAny(path, TRAINEE_FITNESS_PREFIXES);
  const onRoleFlow = pathStartsWithAny(path, ROLE_FLOW_PREFIXES);

  // Seller approved → leave account / pending / fitness for panel
  if (user.role === "seller" && user.roleStatus === "approved") {
    if (
      onTraineeFitness ||
      onRoleFlow ||
      path.startsWith("/coach") ||
      path.startsWith("/account") ||
      path.startsWith("/settings")
    ) {
      return "/seller";
    }
  }

  // Seller pending
  if (
    user.role === "seller" &&
    user.roleStatus &&
    user.roleStatus !== "approved"
  ) {
    if (
      onTraineeFitness ||
      path.startsWith("/seller") ||
      path === "/role-selection" ||
      path.startsWith("/role/coach-apply") ||
      path.startsWith("/role/seller-apply")
    ) {
      return "/role-pending?type=seller";
    }
  }

  // Coach approved → leave account / pending / fitness for panel
  if (user.role === "coach" && user.roleStatus === "approved") {
    if (
      onTraineeFitness ||
      onRoleFlow ||
      path.startsWith("/seller") ||
      path.startsWith("/account") ||
      path.startsWith("/settings")
    ) {
      return "/coach";
    }
  }

  // Coach pending
  if (
    user.role === "coach" &&
    user.roleStatus &&
    user.roleStatus !== "approved"
  ) {
    if (
      onTraineeFitness ||
      path.startsWith("/coach") ||
      path === "/role-selection" ||
      path.startsWith("/role/coach-apply") ||
      path.startsWith("/role/seller-apply")
    ) {
      return "/role-pending?type=coach";
    }
  }

  // Admin
  if (user.role === "admin") {
    if (path.startsWith("/onboarding") || path.startsWith("/role-selection")) {
      return "/admin";
    }
  }

  // پنل بدون نقش
  if (
    path.startsWith("/seller") &&
    user.role !== "seller" &&
    user.role !== "admin"
  ) {
    return "/login?reason=seller_revoked";
  }

  if (
    path.startsWith("/coach") &&
    user.role !== "coach" &&
    user.role !== "admin"
  ) {
    return "/login?reason=coach_revoked";
  }

  // قفل حرفه‌ای → onboarding نه
  if (
    user.role === "trainee" &&
    user.professionalRoleLock === "seller" &&
    path.startsWith("/onboarding")
  ) {
    return "/dashboard?notice=seller_revoked";
  }

  if (
    user.role === "trainee" &&
    user.professionalRoleLock === "coach" &&
    path.startsWith("/onboarding")
  ) {
    return "/dashboard?notice=coach_revoked";
  }

  // USER روی onboarding / dashboard / account آزاد است (intent نادیده)
  if (
    user.role === "trainee" &&
    (path.startsWith("/onboarding") ||
      path.startsWith("/dashboard") ||
      path.startsWith("/account"))
  ) {
    return null;
  }

  // apply برای USER مجاز
  if (
    user.role === "trainee" &&
    (path === "/role-selection" ||
      path.startsWith("/role/coach-apply") ||
      path.startsWith("/role/seller-apply") ||
      path.startsWith("/role-pending"))
  ) {
    return null;
  }

  return null;
}
