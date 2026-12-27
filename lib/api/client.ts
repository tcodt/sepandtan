import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiErrorBody } from "@/lib/types/api";

/**
 * API base URL only from env (never hardcode host/domain).
 * Empty string → same-origin relative requests (production proxy-friendly).
 */
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL || undefined,
  timeout: 20_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: true,
});

const TOKEN_KEY = "sepandtan_access_token";

/** Public routes must never send a stale Bearer token. */
const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/refresh",
];

export const AUTH_EXPIRED_EVENT = "sepandtan:auth-expired";

function isPublicAuthRequest(config: InternalAxiosRequestConfig): boolean {
  const url = (config.url || "").split("?")[0];
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some(
    (p) => url === p || url.endsWith(p) || url.includes(p),
  );
}

function normalizeToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (!t) return null;
  if (t === "null" || t === "undefined" || t === "Bearer") return null;
  if (t.toLowerCase().startsWith("bearer ")) {
    const inner = t.slice(7).trim();
    return inner || null;
  }
  return t;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeToken(localStorage.getItem(TOKEN_KEY));
  } catch {
    return null;
  }
}

export function setAccessToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = normalizeToken(token);
    if (normalized) localStorage.setItem(TOKEN_KEY, normalized);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // private mode / blocked storage
  }
}

function setAuthHeader(
  config: InternalAxiosRequestConfig,
  token: string,
): void {
  const headers = config.headers;
  if (!headers) {
    config.headers = { Authorization: `Bearer ${token}` } as never;
    return;
  }
  if (typeof (headers as { set?: unknown }).set === "function") {
    (headers as { set: (k: string, v: string) => void }).set(
      "Authorization",
      `Bearer ${token}`,
    );
  } else {
    (headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
}

function clearAuthHeader(config: InternalAxiosRequestConfig): void {
  const headers = config.headers;
  if (!headers) return;
  if (typeof (headers as { delete?: unknown }).delete === "function") {
    (headers as { delete: (k: string) => void }).delete("Authorization");
  } else {
    delete (headers as Record<string, unknown>).Authorization;
    delete (headers as Record<string, unknown>).authorization;
  }
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (isPublicAuthRequest(config)) {
    clearAuthHeader(config);
    return config;
  }

  const token = getAccessToken();
  if (token) {
    setAuthHeader(config, token);
  }
  // Cookie session still sent via withCredentials when no Bearer
  return config;
});

/** Single-flight 401 so parallel calls do not race-clear session. */
let authExpiredNotified = false;

function notifyAuthExpired(): void {
  if (typeof window === "undefined") return;
  if (authExpiredNotified) return;
  authExpiredNotified = true;
  setAccessToken(null);
  try {
    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
  } catch {
    // ignore
  }
  window.setTimeout(() => {
    authExpiredNotified = false;
  }, 2_000);
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status;
    const config = error.config;
    const isPublic = config ? isPublicAuthRequest(config) : false;

    if (status === 401 && !isPublic) {
      notifyAuthExpired();
    }
    return Promise.reject(error);
  },
);

function isUnsafeUserMessage(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  const lower = t.toLowerCase();
  if (/https?:\/\//i.test(t)) return true;
  if (/localhost|\b\d{1,3}(\.\d{1,3}){3}\b/.test(lower)) return true;
  if (/\/auth\/|\/user\/|\/workout\/|\/diet\/|\/admin\/|\/api\//i.test(t))
    return true;
  if (/google_client_id|client_id|api[_-]?key|bearer|authorization/i.test(t))
    return true;
  if (/\b(ECONNREFUSED|ENOTFOUND|ETIMEDOUT|Network Error)\b/i.test(t))
    return true;
  if (/axios|fetch failed|request failed|status code/i.test(t)) return true;
  if (/\(\s*40[0-9]\s*\)/.test(t)) return true;
  if (/without user|payload|dto|swagger/i.test(t)) return true;
  return false;
}

function pickServerMessage(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === "string") {
    const t = data.trim();
    return t && !isUnsafeUserMessage(t) ? t.slice(0, 220) : null;
  }
  if (typeof data !== "object") return null;
  const r = data as Record<string, unknown>;
  for (const key of ["message", "error", "msg", "detail", "description"]) {
    const v = r[key];
    if (typeof v === "string" && v.trim()) {
      const t = v.trim();
      if (!isUnsafeUserMessage(t)) return t.slice(0, 220);
    }
    if (Array.isArray(v)) {
      const parts = v
        .map((x) => (typeof x === "string" ? x.trim() : ""))
        .filter((x) => x && !isUnsafeUserMessage(x));
      if (parts.length) return parts.join("، ").slice(0, 220);
    }
  }
  return null;
}

export function getErrorMessage(
  error: unknown,
  fallback = "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
): string {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error) {
      const t = error.message?.trim() || "";
      if (t && !isUnsafeUserMessage(t)) return t.slice(0, 220);
    }
    return fallback;
  }

  const status = error.response?.status;
  const fromBody = pickServerMessage(error.response?.data);
  if (fromBody) return fromBody;

  if (status === 401) {
    return "نشست شما منقضی شده است. دوباره وارد شوید.";
  }
  if (status === 403) {
    return "اجازهٔ انجام این کار را ندارید.";
  }
  if (status === 404) {
    return "مورد درخواستی پیدا نشد.";
  }
  if (status === 409) {
    return "این اطلاعات قبلاً ثبت شده است.";
  }
  if (status === 422 || status === 400) {
    return "اطلاعات واردشده معتبر نیست. لطفاً بررسی کنید.";
  }
  if (status === 429) {
    return "تعداد تلاش‌ها زیاد بود. کمی بعد دوباره امتحان کنید.";
  }
  if (status && status >= 500) {
    return "مشکل موقتی در سرور پیش آمد. کمی بعد دوباره تلاش کنید.";
  }

  if (!error.response) {
    return "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.";
  }

  return fallback;
}

/** فقط برای لایه‌های فیک باقی‌مانده — در P0 جدید استفاده نکنید */
export function delay(ms = 40): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export { BASE_URL };
