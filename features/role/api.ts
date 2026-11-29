import { apiClient } from "@/lib/api/client";
import type {
  CityItem,
  CreateCoachPayload,
  CreateStorePayload,
  ProvinceItem,
  RoleRequestResult,
  SpecialtySelectorItem,
} from "./types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function toCoachSlug(text: string, userId: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  const idPart =
    userId.replace(/[^a-z0-9]/gi, "").slice(0, 8) || Date.now().toString(36);

  if (base.length >= 2) return `${base}-${idPart.slice(0, 6)}`;
  return `coach-${idPart}`;
}

/** ISO date-time برای experienceYears (swagger: string date-time) */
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

function getHttpStatus(err: unknown): number | null {
  if (
    typeof err === "object" &&
    err !== null &&
    "response" in err &&
    typeof (err as { response?: { status?: number } }).response?.status ===
      "number"
  ) {
    return (err as { response: { status: number } }).response.status;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* POST /user/coach — ایجاد درخواست مربی (USER)                               */
/* -------------------------------------------------------------------------- */

/**
 * POST /user/coach
 * Body = CreateCoachDto (فیلدهای مجاز کاربر)
 */
export async function requestCoachRole(
  userId: string,
  payload: CreateCoachPayload = {},
): Promise<RoleRequestResult> {
  if (!userId || typeof userId !== "string") {
    throw new Error("userId خالی است");
  }

  const title =
    payload.title?.trim() || payload.headline?.trim() || "مربی فیتنس";

  // swagger نمونه slug فارسی دارد — محدود به [a-z0-9-] نکن
  const slugFromPayload = payload.slug?.trim();
  const slug =
    slugFromPayload && slugFromPayload.length >= 2
      ? slugFromPayload
      : title
          .trim()
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 80) || `coach-${userId.slice(0, 8)}`;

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

  if (payload.nationalId?.trim()) {
    body.nationalId = payload.nationalId.trim();
  }
  if (payload.cityId?.trim()) {
    body.cityId = payload.cityId.trim();
  }
  if (payload.provinceId?.trim()) {
    body.provinceId = payload.provinceId.trim();
  }
  if (payload.addressId?.trim()) {
    body.addressId = payload.addressId.trim();
  }
  if (payload.banner?.length) {
    body.banner = payload.banner.filter(Boolean).slice(0, 10);
  }
  if (payload.instagram?.trim()) {
    body.instagram = payload.instagram.trim().replace(/^@+/, "");
  }
  if (payload.experienceYears) {
    body.experienceYears = payload.experienceYears;
  }
  // فقط اگر صریحاً آمده (فرم عادی نفرست)
  if (
    typeof payload.commissionRate === "number" &&
    Number.isFinite(payload.commissionRate)
  ) {
    body.commissionRate = payload.commissionRate;
  }

  const { data } = await apiClient.post<RoleRequestResult>("/user/coach", body);
  return data;
}

/* -------------------------------------------------------------------------- */
/* POST /user/store                                                          */
/* -------------------------------------------------------------------------- */

export async function requestStoreRole(
  userId: string,
  payload: CreateStorePayload,
): Promise<RoleRequestResult> {
  if (!userId) throw new Error("userId خالی است");
  if (!payload.name?.trim()) throw new Error("نام فروشگاه الزامی است");
  if (!payload.slug?.trim()) throw new Error("slug الزامی است");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug.trim())) {
    throw new Error("slug باید حروف کوچک انگلیسی، عدد و خط تیره باشد");
  }

  const { data } = await apiClient.post<RoleRequestResult>("/user/store", {
    name: payload.name.trim(),
    slug: payload.slug.trim(),
    userId,
    hasPhysicalStore: false,
    businessType: payload.businessType ?? "INDIVIDUAL",
    description: payload.description ?? "",
    phone: payload.phone,
    email: payload.email,
    address: payload.address,
  });
  return data;
}

/* -------------------------------------------------------------------------- */
/* Province / City                                                            */
/* -------------------------------------------------------------------------- */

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
      const pId = asString(r.provinceId) || provinceId || "";
      if (!id || !name) return null;
      return { id, name, provinceId: pId };
    })
    .filter((x): x is CityItem => x !== null);
}

/* -------------------------------------------------------------------------- */
/* Specialty — Coach endpoints (USER ممکن است 403 بگیرد)                       */
/* -------------------------------------------------------------------------- */

function mapSpecialtyItem(raw: unknown): SpecialtySelectorItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title) ?? asString(r.name);
  if (!id || !title) return null;
  return { id, title, slug: asString(r.slug) ?? "" };
}

function extractSpecialtyList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const root = (data ?? {}) as Record<string, unknown>;
  for (const key of [
    "specialty",
    "specialties",
    "items",
    "data",
    "results",
    "selector",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

/** GET /coach/specialty/selector — روی 401/403 → [] */
export async function fetchSpecialtySelector(
  title?: string,
): Promise<SpecialtySelectorItem[]> {
  try {
    const { data } = await apiClient.get("/coach/specialty/selector", {
      params: title?.trim() ? { title: title.trim() } : undefined,
    });
    return extractSpecialtyList(data)
      .map(mapSpecialtyItem)
      .filter((x): x is SpecialtySelectorItem => x !== null);
  } catch (err) {
    const status = getHttpStatus(err);
    if (status === 401 || status === 403) return [];
    throw err;
  }
}

/** PATCH /coach/specialty?ids= — بعد از داشتن نقش Coach */
export async function attachCoachSpecialties(ids: string[]): Promise<void> {
  const clean = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (clean.length === 0) return;

  await apiClient.patch("/coach/specialty", undefined, {
    params: { ids: clean },
    paramsSerializer: { indexes: null },
  });
}
