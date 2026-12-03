import { apiClient, setAccessToken, getAccessToken } from "@/lib/api/client";
import type {
  AuthEntities,
  LoginDto,
  RegisterDto,
  UserProfileResponseDto,
  UpdateProfileDto,
} from "@/lib/types/api";

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

/** Safely coerce a primitive-ish value into a trimmed string (or null). */
function asPlainString(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (value && typeof value === "object" && "value" in value) {
    return asPlainString((value as { value: unknown }).value);
  }
  return null;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.trim().toLowerCase() === "true";
  if (typeof value === "number") return value === 1;
  return false;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Normalize the many shapes an auth response can arrive in. */
export function normalizeAuthPayload(raw: unknown): AuthEntities {
  const root = asRecord(raw) ?? {};
  const nested = asRecord(root.data) ?? asRecord(root.user) ?? root;

  const roleRaw = asPlainString(nested.role) ?? "USER";

  return {
    id: asPlainString(nested.id) ?? "",
    name: asPlainString(nested.name) ?? "",
    email: asPlainString(nested.email),
    phone: asPlainString(nested.phone),
    googleId: asPlainString(nested.googleId),
    role: roleRaw as AuthEntities["role"],
    status:
      (asPlainString(nested.status) as AuthEntities["status"]) ?? undefined,
    accessToken:
      asPlainString(nested.accessToken) ??
      asPlainString(nested.token) ??
      asPlainString(nested.access_token) ??
      asPlainString(root.accessToken) ??
      asPlainString(root.token) ??
      asPlainString(root.access_token) ??
      undefined,
    token:
      asPlainString(nested.token) ?? asPlainString(root.token) ?? undefined,
  };
}

function extractToken(data: AuthEntities): string | null {
  return data.accessToken ?? data.token ?? null;
}

/* -------------------------------------------------------------------------- */
/*                                    Auth                                    */
/* -------------------------------------------------------------------------- */

export async function loginRequest(dto: LoginDto): Promise<AuthEntities> {
  const { data } = await apiClient.post("/auth/login", dto);
  const auth = normalizeAuthPayload(data);
  const token = extractToken(auth);

  // A token is required for Bearer-auth flows. If the backend is cookie-only,
  // the caller should rely on `withCredentials` + profile fetch instead.
  if (token) {
    setAccessToken(token);
  }

  if (!auth.id) {
    throw new Error("Invalid login response: missing user id");
  }

  return auth;
}

export async function registerRequest(dto: RegisterDto): Promise<AuthEntities> {
  const { data } = await apiClient.post("/auth/register", dto);
  const auth = normalizeAuthPayload(data);
  const token = extractToken(auth);

  if (token) {
    setAccessToken(token);
  }

  if (!auth.id) {
    throw new Error("Invalid register response: missing user id");
  }

  return auth;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiClient.delete("/auth");
  } catch {
    // Swallow network/server errors on logout — we always clear local state.
  } finally {
    setAccessToken(null);
  }
}

/* -------------------------------------------------------------------------- */
/*                                   Profile                                  */
/* -------------------------------------------------------------------------- */

export async function getMyProfile(): Promise<UserProfileResponseDto> {
  const { data } = await apiClient.get("/user/profile");
  const root = asRecord(data) ?? {};

  // Support both flat and `{ data: {...} }`-wrapped responses.
  const src = root.id != null ? root : (asRecord(root.data) ?? root);

  return {
    id: asPlainString(src.id) ?? "",
    name: asPlainString(src.name) ?? "",
    email: asPlainString(src.email),
    phone: asPlainString(src.phone),
    role: (asPlainString(src.role) as UserProfileResponseDto["role"]) ?? "USER",
    status:
      (asPlainString(src.status) as UserProfileResponseDto["status"]) ??
      "ACTIVE",
    isEmailVerified: asBoolean(src.isEmailVerified),
    isPhoneVerified: asBoolean(src.isPhoneVerified),
    createdAt: asPlainString(src.createdAt) ?? new Date().toISOString(),
    profile: (src.profile as UserProfileResponseDto["profile"]) ?? null,
  };
}

export async function updateMyProfile(
  payload: UpdateProfileDto,
): Promise<UserProfileResponseDto> {
  await apiClient.put("/user/profile", payload);
  // Some backends only return `{ success: true }`, so re-fetch.
  return getMyProfile();
}

export function isLoggedIn(): boolean {
  return Boolean(getAccessToken());
}
