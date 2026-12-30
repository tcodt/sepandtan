import { apiClient } from "@/lib/api/client";
import { updateAdminUser } from "@/features/admin/users/api";
import type {
  AdminCoachItem,
  AdminCoachesFilters,
  AdminCoachesResponse,
  CoachRequestStatus,
  UpdateCoachByAdminPayload,
  UpdateCoachByAdminResult,
} from "./types";
export { createCoachByAdmin } from "@/features/coaches/apply-api";
export type { AdminCreateCoachInput } from "@/features/coaches/create-coach-types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function asStatus(v: unknown): CoachRequestStatus | null {
  const s = asString(v)?.toUpperCase();
  if (
    s === "PENDING" ||
    s === "APPROVED" ||
    s === "REJECTED" ||
    s === "SUSPENDED" ||
    s === "DELETED"
  ) {
    return s;
  }
  return null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asBool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1 || v === "1") return true;
  if (v === "false" || v === 0 || v === "0") return false;
  return null;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(asString).filter((x): x is string => Boolean(x));
}

function pickNested(
  ...sources: Array<Record<string, unknown> | null | undefined>
): Record<string, unknown> {
  for (const s of sources) {
    if (s && typeof s === "object" && Object.keys(s).length > 0) return s;
  }
  return {};
}

function resolveUserId(
  r: Record<string, unknown>,
  coachNested: Record<string, unknown>,
  userNested: Record<string, unknown>,
): string | null {
  const nestedUser =
    (coachNested.user as Record<string, unknown> | undefined) ??
    (r.user as Record<string, unknown> | undefined);

  const candidates: unknown[] = [
    userNested.id,
    userNested.userId,
    nestedUser?.id,
    nestedUser?.userId,
    r.userId,
    r.user_id,
    r.ownerId,
    r.owner_id,
    coachNested.userId,
    coachNested.user_id,
    coachNested.ownerId,
    typeof r.user === "string" ? r.user : null,
    typeof coachNested.user === "string" ? coachNested.user : null,
  ];

  for (const c of candidates) {
    const id = asString(c);
    if (id) return id;
  }

  // root شبیه UserProfile
  if (asString(r.role) && asString(r.id)) {
    if (asString(r.email) || asString(r.name) || r.profile) {
      return asString(r.id);
    }
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Mapper                                                                     */
/* -------------------------------------------------------------------------- */

function mapItem(raw: unknown): AdminCoachItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;

  const profile = pickNested(
    r.profile as Record<string, unknown>,
    (r.user as Record<string, unknown> | undefined)?.profile as
      | Record<string, unknown>
      | undefined,
  );

  const coachNested = pickNested(
    r.coach as Record<string, unknown>,
    r.coachProfile as Record<string, unknown>,
    r.title || r.slug || r.headline ? r : undefined,
  );

  const nestedUserFromCoach = pickNested(
    coachNested.user as Record<string, unknown>,
  );

  const userNested = pickNested(
    r.user as Record<string, unknown>,
    r.owner as Record<string, unknown>,
    nestedUserFromCoach,
  );

  const userId = resolveUserId(r, coachNested, userNested);

  const coachId =
    asString(coachNested.id) ||
    asString(r.coachId) ||
    (asString(r.title) || asString(r.slug) || asString(r.headline)
      ? asString(r.id)
      : null) ||
    null;

  if (!coachId && !userId) return null;

  const id = coachId || userId || "";

  const cityObj = pickNested(
    coachNested.city as Record<string, unknown>,
    r.city as Record<string, unknown>,
  );
  const provinceObj = pickNested(
    coachNested.province as Record<string, unknown>,
    r.province as Record<string, unknown>,
  );

  const title =
    asString(coachNested.title) ||
    asString(r.title) ||
    asString(r.name) ||
    [asString(profile.firstName), asString(profile.lastName)]
      .filter(Boolean)
      .join(" ") ||
    null;

  const name = asString(r.name) || asString(userNested.name) || title || "—";

  const coachStatus =
    asStatus(coachNested.status) ||
    asStatus(r.coachStatus) ||
    asStatus(r.status);

  const avatar =
    asString(profile.avatar) ||
    asString(r.avatar) ||
    asString(r.avatarUrl) ||
    asString(userNested.avatar) ||
    asStringArray(coachNested.banner)[0] ||
    null;

  return {
    id,
    coachId: coachId || id,
    userId,

    name,
    title,
    email:
      asString(r.email) ||
      asString(userNested.email) ||
      asString(profile.email),
    phone:
      asString(r.phone) ||
      asString(userNested.phone) ||
      asString(profile.phone),
    role: asString(r.role) || asString(userNested.role) || "USER",
    accountStatus:
      asString(r.status) || asString(userNested.status) || "ACTIVE",
    avatarUrl: avatar,
    createdAt:
      asString(r.createdAt) ||
      asString(coachNested.createdAt) ||
      asString(userNested.createdAt) ||
      "",

    slug: asString(coachNested.slug) || asString(r.slug),
    headline: asString(coachNested.headline) || asString(r.headline),
    bio: asString(coachNested.bio) || asString(r.bio) || asString(profile.bio),
    instagram: asString(coachNested.instagram) || asString(r.instagram),
    experienceYears:
      asString(coachNested.experienceYears) || asString(r.experienceYears),
    maxClients: num(coachNested.maxClients) ?? num(r.maxClients),
    isAcceptingClients:
      asBool(coachNested.isAcceptingClients) ?? asBool(r.isAcceptingClients),
    commissionRate: num(coachNested.commissionRate) ?? num(r.commissionRate),
    nationalId: asString(coachNested.nationalId) || asString(r.nationalId),
    banners:
      asStringArray(coachNested.banner).length > 0
        ? asStringArray(coachNested.banner)
        : asStringArray(r.banner),
    cityId:
      asString(coachNested.cityId) ||
      asString(r.cityId) ||
      asString(cityObj.id),
    provinceId:
      asString(coachNested.provinceId) ||
      asString(r.provinceId) ||
      asString(provinceObj.id),
    addressId:
      asString(coachNested.addressId) ||
      asString(r.addressId) ||
      asString(
        pickNested(
          coachNested.address as Record<string, unknown>,
          r.address as Record<string, unknown>,
        ).id,
      ),
    cityName:
      asString(cityObj.name) || asString(cityObj.title) || asString(r.cityName),
    provinceName:
      asString(provinceObj.name) ||
      asString(provinceObj.title) ||
      asString(r.provinceName),

    coachStatus,
    rejectionReason:
      asString(coachNested.rejectionReason) ||
      asString(r.rejectionReason) ||
      null,
  };
}

function extractList(root: Record<string, unknown>): unknown[] {
  for (const key of ["coach", "coaches", "data", "items", "results", "users"]) {
    const v = root[key];
    if (Array.isArray(v)) return v;
  }
  return Array.isArray(root) ? (root as unknown[]) : [];
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Primary: GET /coach/get/admin
 * Fallback: GET /user/coach
 */
export async function fetchAdminCoaches(
  filters: AdminCoachesFilters = {},
): Promise<AdminCoachesResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const statusParam =
    filters.status && filters.status !== "ALL" ? filters.status : undefined;

  const params = {
    page,
    limit,
    order: filters.order ?? "desc",
    status: statusParam,
    search: filters.search?.trim() || undefined,
  };

  let root: Record<string, unknown> = {};

  try {
    const { data } = await apiClient.get("/coach/get/admin", { params });
    root = (data ?? {}) as Record<string, unknown>;
    const list = extractList(root);
    if (list.length === 0 && statusParam === "PENDING") {
      const { data: fallback } = await apiClient.get("/user/coach", {
        params: {
          page,
          limit,
          order: params.order,
          status: statusParam,
        },
      });
      root = (fallback ?? {}) as Record<string, unknown>;
    }
  } catch {
    const { data } = await apiClient.get("/user/coach", {
      params: {
        page,
        limit,
        order: params.order,
        status: statusParam,
      },
    });
    root = (data ?? {}) as Record<string, unknown>;
  }

  let items = extractList(root)
    .map(mapItem)
    .filter((x): x is AdminCoachItem => x !== null);

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter((c) => {
      const hay = [
        c.name,
        c.title,
        c.email,
        c.phone,
        c.headline,
        c.bio,
        c.instagram,
        c.slug,
        c.nationalId,
        c.userId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total) ?? num(pag.totalItems) ?? items.length;
  const totalPages =
    num(pag.totalPages) ??
    num(pag.pageCount) ??
    Math.max(1, Math.ceil(total / limit) || 1);
  const currentPage = num(pag.page) ?? num(pag.currentPage) ?? page;

  return {
    data: items,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      nextPage:
        num(pag.nextPage) ??
        (currentPage < totalPages ? currentPage + 1 : null),
      prevPage: num(pag.prevPage) ?? (currentPage > 1 ? currentPage - 1 : null),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Update status (swagger) + soft delete                                      */
/* -------------------------------------------------------------------------- */

/**
 * Resolve userId for role sync after status change.
 * Prefer list-row hint, then GET /coach/get/admin/{id}
 */
async function resolveUserIdForCoach(
  coachId: string,
  hint?: string | null,
): Promise<string | null> {
  const fromHint = hint?.trim() || null;
  if (fromHint) return fromHint;

  const paths = [
    `/coach/get/admin/${encodeURIComponent(coachId)}`,
    `/coach/get/${encodeURIComponent(coachId)}`,
  ];

  for (const path of paths) {
    try {
      const { data } = await apiClient.get(path);
      const root = (data ?? {}) as Record<string, unknown>;
      const userNested = pickNested(
        root.user as Record<string, unknown>,
        root.owner as Record<string, unknown>,
      );
      const coachNested = pickNested(
        root.coach as Record<string, unknown>,
        root,
      );
      const id =
        asString(root.userId) ||
        asString(userNested.id) ||
        asString(coachNested.userId) ||
        asString(userNested.userId);
      if (id) return id;
    } catch {
      /* try next */
    }
  }

  return null;
}

/**
 * Change coach status (approve / reject / suspend / soft-delete status).
 *
 * Contract (swagger):
 * - PUT /coach/update/{coachId}  body UpdateCoachDto { status, rejectionReason? }
 * - Fallback: PATCH /user/coach/{coachId}  body UpdateCoachByAdminDto (Super Admin)
 *
 * Then best-effort role sync:
 * - APPROVED → user role COACH
 * - REJECTED | DELETED | SUSPENDED → user role USER (suspend keeps coach record)
 */
export async function updateCoachByAdmin(
  coachId: string,
  payload: UpdateCoachByAdminPayload,
  options?: { userId?: string | null },
): Promise<UpdateCoachByAdminResult> {
  const id = coachId?.trim();
  if (!id) {
    throw new Error("شناسه مربی نامعتبر است");
  }

  const status = payload.status;
  if (!status) {
    throw new Error("وضعیت جدید مشخص نشده است");
  }

  const rejectionReason =
    payload.rejectionReason != null && String(payload.rejectionReason).trim()
      ? String(payload.rejectionReason).trim()
      : undefined;

  if (status === "REJECTED" && !rejectionReason) {
    throw new Error("دلیل رد الزامی است");
  }

  const body: Record<string, unknown> = { status };
  if (rejectionReason) {
    body.rejectionReason = rejectionReason;
  }

  /**
   * Account status (approve/reject) — Super Admin:
   *   PATCH /user/coach/{coachId}  UpdateCoachByAdminDto
   * Coach entity status mirror:
   *   PUT /coach/update/{coachId}  UpdateCoachDto.status
   * Then sync User.role via PUT /user/{id}
   */
  let accountOk = false;
  let entityOk = false;

  try {
    await apiClient.patch(`/user/coach/${encodeURIComponent(id)}`, body);
    accountOk = true;
  } catch (e: unknown) {
    const code = (e as { response?: { status?: number } })?.response?.status;
    // Continue to entity update; only hard-fail later if both fail
    if (code === 401 || code === 403) {
      throw e;
    }
  }

  try {
    await apiClient.put(`/coach/update/${encodeURIComponent(id)}`, body);
    entityOk = true;
  } catch (e: unknown) {
    const code = (e as { response?: { status?: number } })?.response?.status;
    if (!accountOk) {
      if (code === 404 || code === 405) {
        // last attempt already failed on patch; rethrow original path issue
        throw new Error("به‌روزرسانی وضعیت مربی در سرور انجام نشد");
      }
      throw e;
    }
  }

  if (!accountOk && !entityOk) {
    throw new Error("به‌روزرسانی وضعیت مربی انجام نشد");
  }

  const userId = await resolveUserIdForCoach(id, options?.userId);

  if (status === "APPROVED") {
    if (!userId) {
      return {
        roleSynced: false,
        userId: null,
        roleError:
          "وضعیت مربی به‌روز شد ولی شناسه کاربر پیدا نشد. نقش را از بخش کاربران روی COACH بگذارید و از کاربر بخواهید دوباره وارد شود.",
      };
    }
    try {
      await updateAdminUser(userId, { role: "COACH" });
      return { roleSynced: true, userId };
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "به‌روزرسانی نقش مربی ناموفق بود";
      return {
        roleSynced: false,
        userId,
        roleError: `${msg}. نقش COACH را دستی تنظیم کنید؛ کاربر باید دوباره وارد شود.`,
      };
    }
  }

  if (status === "REJECTED" || status === "DELETED") {
    if (!userId) {
      return { roleSynced: false, userId: null };
    }
    try {
      await updateAdminUser(userId, { role: "USER" });
      return { roleSynced: true, userId };
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "بازگردانی نقش کاربر ناموفق بود";
      return { roleSynced: false, userId, roleError: msg };
    }
  }

  return { roleSynced: false, userId };
}

export async function deleteCoachByAdmin(coachId: string): Promise<void> {
  const id = coachId?.trim();
  if (!id) {
    throw new Error("شناسه مربی نامعتبر است");
  }
  await apiClient.delete(`/coach/del/${encodeURIComponent(id)}`);
}
