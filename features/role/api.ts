import { apiClient } from "@/lib/api/client";
import type {
  CityItem,
  CreateCoachPayload,
  CreateStorePayload,
  ProvinceItem,
  RoleRequestResult,
} from "./types";

export function yearToExperienceIso(year: number): string {
  const y = Math.max(
    1970,
    Math.min(new Date().getFullYear(), Math.floor(year)),
  );
  return `${y}-01-01T00:00:00.000Z`;
}

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

/**
 * POST /user/coach
 * CreateCoachDto — بدون specialty، بدون rejectionReason
 */
export async function requestCoachRole(
  userId: string,
  payload: CreateCoachPayload,
): Promise<RoleRequestResult> {
  if (!userId?.trim()) throw new Error("userId خالی است");

  const title = payload.title?.trim() || payload.headline?.trim() || "مربی";
  const slugRaw = payload.slug?.trim();
  const slug =
    slugRaw && slugRaw.length >= 2
      ? slugRaw.slice(0, 80)
      : title.replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);

  const body: Record<string, unknown> = {
    userId,
    title,
    slug,
    headline: (payload.headline?.trim() || title).slice(0, 200),
    bio: payload.bio ?? "",
    maxClients:
      typeof payload.maxClients === "number" && payload.maxClients > 0
        ? payload.maxClients
        : 20,
    isAcceptingClients: payload.isAcceptingClients ?? true,
    status: "PENDING",
  };

  if (payload.experienceYears) body.experienceYears = payload.experienceYears;
  if (payload.instagram?.trim()) {
    body.instagram = payload.instagram.trim().replace(/^@+/, "");
  }
  if (payload.nationalId?.trim()) body.nationalId = payload.nationalId.trim();
  if (payload.provinceId?.trim()) body.provinceId = payload.provinceId.trim();
  if (payload.cityId?.trim()) body.cityId = payload.cityId.trim();
  if (payload.addressId?.trim()) body.addressId = payload.addressId.trim();
  if (payload.banner?.length) {
    body.banner = payload.banner.filter(Boolean).slice(0, 10);
  }
  if (
    typeof payload.commissionRate === "number" &&
    Number.isFinite(payload.commissionRate)
  ) {
    body.commissionRate = payload.commissionRate;
  }

  const { data } = await apiClient.post<RoleRequestResult>("/user/coach", body);
  return data ?? {};
}

export async function requestStoreRole(
  userId: string,
  payload: CreateStorePayload,
): Promise<RoleRequestResult> {
  if (!userId) throw new Error("userId خالی است");
  const { data } = await apiClient.post<RoleRequestResult>("/user/store", {
    userId,
    name: payload.name.trim(),
    slug: payload.slug.trim(),
    hasPhysicalStore: false,
    businessType: payload.businessType ?? "INDIVIDUAL",
    description: payload.description ?? "",
    phone: payload.phone,
    email: payload.email,
    address: payload.address,
  });
  return data ?? {};
}

export async function fetchProvinces(): Promise<ProvinceItem[]> {
  const { data } = await apiClient.get("/province");
  const root = (data ?? {}) as Record<string, unknown>;
  const list =
    (Array.isArray(root.province) && root.province) ||
    (Array.isArray(root.provinces) && root.provinces) ||
    (Array.isArray(root.data) && root.data) ||
    (Array.isArray(root) && root) ||
    [];

  return (list as unknown[])
    .map((raw) => {
      const r = (raw ?? {}) as Record<string, unknown>;
      const id = asString(r.id);
      const name = asString(r.name);
      if (!id || !name) return null;
      return { id, name };
    })
    .filter((x): x is ProvinceItem => x !== null);
}

export async function fetchCities(provinceId?: string): Promise<CityItem[]> {
  const { data } = await apiClient.get("/province/city", {
    params: provinceId ? { provinceId } : undefined,
  });
  const root = (data ?? {}) as Record<string, unknown>;
  const list =
    (Array.isArray(root.city) && root.city) ||
    (Array.isArray(root.cities) && root.cities) ||
    (Array.isArray(root.data) && root.data) ||
    (Array.isArray(root) && root) ||
    [];

  return (list as unknown[])
    .map((raw) => {
      const r = (raw ?? {}) as Record<string, unknown>;
      const id = asString(r.id);
      const name = asString(r.name);
      if (!id || !name) return null;
      return {
        id,
        name,
        provinceId: asString(r.provinceId) || provinceId || "",
      };
    })
    .filter((x): x is CityItem => x !== null);
}
