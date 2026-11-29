import type {
  ProfessionalRoleLock,
  UserProfile,
  UserRole,
} from "@/lib/types/plan";
import type { BackendRole } from "@/lib/types/api";

export function lockFromRole(
  role: UserRole | BackendRole | string | null | undefined,
): ProfessionalRoleLock | null {
  if (role === "coach" || role === "COACH") return "coach";
  if (role === "seller" || role === "STORE") return "seller";
  return null;
}

/** قفل قبلی هرگز با null پاک نمی‌شود */
export function mergeProfessionalLock(
  previous: ProfessionalRoleLock | null | undefined,
  nextFromRole: ProfessionalRoleLock | null | undefined,
): ProfessionalRoleLock | null {
  return previous ?? nextFromRole ?? null;
}

export function canRequestProfessionalRole(
  user: UserProfile,
  target: "coach" | "seller",
): { ok: boolean; message: string } {
  if (target === "coach") {
    if (user.role === "coach" && user.roleStatus === "pending") {
      return {
        ok: false,
        message: "درخواست مربیگری شما در حال بررسی است",
      };
    }
    if (user.role === "coach" && user.roleStatus === "approved") {
      return { ok: false, message: "شما هم‌اکنون مربی هستید" };
    }
    if (user.role === "seller") {
      return {
        ok: false,
        message: "با نقش فروشنده امکان درخواست مربیگری نیست",
      };
    }
  }
  // مشابه seller...
  return { ok: true, message: "" };
}

export function canAdminAssignRole(
  currentRole: BackendRole,
  currentLock: ProfessionalRoleLock | null | undefined,
  nextRole: BackendRole,
): { ok: true } | { ok: false; message: string } {
  const lock = currentLock ?? lockFromRole(currentRole);

  if (nextRole === "COACH" && lock === "seller") {
    return {
      ok: false,
      message:
        "این کاربر قفل فروشنده دارد. حتی پس از تبدیل به کاربر عادی نمی‌تواند مربی شود.",
    };
  }

  if (nextRole === "STORE" && lock === "coach") {
    return {
      ok: false,
      message:
        "این کاربر قفل مربی دارد. حتی پس از تبدیل به کاربر عادی نمی‌تواند فروشنده شود.",
    };
  }

  if (
    (currentRole === "STORE" && nextRole === "COACH") ||
    (currentRole === "COACH" && nextRole === "STORE")
  ) {
    return {
      ok: false,
      message: "نقش مربی و فروشنده متقابل انحصاری‌اند.",
    };
  }

  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/* Admin session memory (تا وقتی بک‌اند history بدهد)                        */
/* -------------------------------------------------------------------------- */

const ADMIN_LOCKS_KEY = "sepandtan_admin_role_locks";

export function loadAdminRoleLocks(): Record<string, ProfessionalRoleLock> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(ADMIN_LOCKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    const out: Record<string, ProfessionalRoleLock> = {};
    for (const [id, v] of Object.entries(parsed)) {
      if (v === "coach" || v === "seller") out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveAdminRoleLocks(
  map: Record<string, ProfessionalRoleLock>,
): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(ADMIN_LOCKS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function rememberAdminRoleLock(
  userId: string,
  lock: ProfessionalRoleLock,
): void {
  const map = loadAdminRoleLocks();
  if (map[userId] === lock) return;
  map[userId] = lock;
  saveAdminRoleLocks(map);
}

export function getAdminRoleLock(
  userId: string,
  currentRole: BackendRole,
): ProfessionalRoleLock | null {
  const map = loadAdminRoleLocks();
  return map[userId] ?? lockFromRole(currentRole);
}
