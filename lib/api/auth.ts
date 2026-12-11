import { apiClient, setAccessToken, getAccessToken } from "@/lib/api/client";
import type {
  AuthEntities,
  LoginDto,
  RegisterDto,
  UserProfileResponseDto,
  UpdateProfileDto,
} from "@/lib/types/api";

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
      asPlainString(nested.token) ??
      asPlainString(nested.accessToken) ??
      asPlainString(root.token) ??
      undefined,
    refreshToken:
      asPlainString(nested.refreshToken) ??
      asPlainString(root.refreshToken) ??
      undefined,
  };
}

function extractToken(data: AuthEntities): string | null {
  return data.accessToken ?? data.token ?? data.access_token ?? null;
}

/** Strip empty fields so Nest validation does not mix password + google paths. */
function sanitizeLoginDto(dto: LoginDto): LoginDto {
  if (dto.googleIdToken?.trim()) {
    return { googleIdToken: dto.googleIdToken.trim() };
  }
  const out: LoginDto = {};
  if (dto.email?.trim()) out.email = dto.email.trim();
  if (dto.password) out.password = dto.password;
  return out;
}

function sanitizeRegisterDto(dto: RegisterDto): RegisterDto {
  if (dto.googleIdToken?.trim()) {
    const out: RegisterDto = { googleIdToken: dto.googleIdToken.trim() };
    // optional referral if backend supports it later
    if (
      "referralCode" in dto &&
      typeof (dto as { referralCode?: string }).referralCode === "string"
    ) {
      const code = (dto as { referralCode?: string }).referralCode?.trim();
      if (code)
        (out as RegisterDto & { referralCode?: string }).referralCode = code;
    }
    return out;
  }
  const out: RegisterDto = {};
  if (dto.name?.trim()) out.name = dto.name.trim();
  if (dto.email?.trim()) out.email = dto.email.trim();
  if (dto.phone?.trim()) out.phone = dto.phone.trim();
  if (dto.password) out.password = dto.password;
  return out;
}

export async function loginRequest(dto: LoginDto): Promise<AuthEntities> {
  const body = sanitizeLoginDto(dto);
  const { data } = await apiClient.post("/auth/login", body);
  const auth = normalizeAuthPayload(data);
  const token = extractToken(auth);

  if (token) {
    setAccessToken(token);
  }

  if (!auth.id && !token) {
    throw new Error("پاسخ ورود نامعتبر است (بدون کاربر/توکن)");
  }

  return auth;
}

export async function registerRequest(dto: RegisterDto): Promise<AuthEntities> {
  const body = sanitizeRegisterDto(dto);
  const { data } = await apiClient.post("/auth/register", body);
  const auth = normalizeAuthPayload(data);
  const token = extractToken(auth);

  if (token) {
    setAccessToken(token);
  }

  if (!auth.id && !token) {
    throw new Error("پاسخ ثبت‌نام نامعتبر است (بدون کاربر/توکن)");
  }

  return auth;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiClient.delete("/auth");
  } catch {
    // always clear local session
  } finally {
    setAccessToken(null);
  }
}

export async function getMyProfile(): Promise<UserProfileResponseDto> {
  const { data } = await apiClient.get("/user/profile");
  const root = asRecord(data) ?? {};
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
  return getMyProfile();
}

export function isLoggedIn(): boolean {
  return Boolean(getAccessToken());
}
