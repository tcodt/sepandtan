import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiErrorBody } from "@/lib/types/api";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:3001";

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 20_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: true,
});

const TOKEN_KEY = "sepandtan_access_token";

/** Public routes must never send a stale Bearer token (causes 401 before AuthController). */
const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/refresh",
];

function isPublicAuthRequest(config: InternalAxiosRequestConfig): boolean {
  const url = (config.url || "").split("?")[0];
  if (!url) return false;
  // url may be absolute or relative
  return PUBLIC_AUTH_PATHS.some(
    (p) => url === p || url.endsWith(p) || url.includes(`${p}`),
  );
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (isPublicAuthRequest(config)) {
    // Ensure no leftover Authorization from a previous session
    if (config.headers) {
      delete config.headers.Authorization;
      delete (config.headers as Record<string, unknown>)["authorization"];
    }
    return config;
  }

  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isPublic = PUBLIC_AUTH_PATHS.some((p) => url.includes(p));

    // Only wipe token on 401 for protected routes — not on failed login itself
    if (status === 401 && !isPublic) {
      setAccessToken(null);
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(
  error: unknown,
  fallback = "خطایی رخ داد",
): string {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error) return error.message;
    return fallback;
  }

  const data = error.response?.data as Record<string, unknown> | undefined;
  if (!data) {
    if (error.response?.status === 401) {
      return "دسترسی غیرمجاز (401). اگر ورود با گوگل است، GOOGLE_CLIENT_ID بک‌اند را با فرانت یکسان کنید.";
    }
    return error.message || fallback;
  }

  const msg = data.message;
  if (typeof msg === "string" && msg.trim()) return msg;
  if (Array.isArray(msg)) return msg.map(String).join("، ");
  if (typeof data.error === "string" && data.error.trim()) return data.error;

  if (error.response?.status === 401) {
    return "نام کاربری/رمز یا توکن گوگل نامعتبر است (401).";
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
