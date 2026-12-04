import { apiClient } from "@/lib/api/client";
import type {
  AdminCreateCoachInput,
  CreateCoachDto,
  UserCoachApplyInput,
} from "./create-coach-types";

function cleanString(v: string | undefined | null): string | undefined {
  const t = v?.trim();
  return t ? t : undefined;
}

/** Build body matching CreateCoachDto; drops empty optional fields. */
export function toCreateCoachBody(
  input: UserCoachApplyInput | AdminCreateCoachInput,
  opts?: { includeAdminFields?: boolean },
): CreateCoachDto {
  const body: CreateCoachDto = {};

  const nationalId = cleanString(input.nationalId);
  const title = cleanString(input.title);
  const slug = cleanString(input.slug);
  const headline = cleanString(input.headline);
  const bio = cleanString(input.bio);
  const instagram = cleanString(input.instagram);
  const provinceId = cleanString(input.provinceId);
  const cityId = cleanString(input.cityId);
  const addressId = cleanString(input.addressId);
  const experienceYears = cleanString(input.experienceYears);

  if (nationalId) body.nationalId = nationalId;
  if (title) body.title = title;
  if (slug) body.slug = slug;
  if (headline) body.headline = headline;
  if (bio) body.bio = bio;
  if (instagram) body.instagram = instagram;
  if (provinceId) body.provinceId = provinceId;
  if (cityId) body.cityId = cityId;
  if (addressId) body.addressId = addressId;
  if (experienceYears) body.experienceYears = experienceYears;

  if (
    typeof input.maxClients === "number" &&
    Number.isFinite(input.maxClients)
  ) {
    body.maxClients = input.maxClients;
  }
  if (typeof input.isAcceptingClients === "boolean") {
    body.isAcceptingClients = input.isAcceptingClients;
  }
  if (input.banner?.length) {
    body.banner = input.banner
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 10);
  }

  if (opts?.includeAdminFields) {
    const admin = input as AdminCreateCoachInput;
    const userId = cleanString(admin.userId);
    if (userId) body.userId = userId;
    if (
      typeof admin.commissionRate === "number" &&
      Number.isFinite(admin.commissionRate)
    ) {
      body.commissionRate = admin.commissionRate;
    }
    if (admin.status) body.status = admin.status;
    if (admin.rejectionReason !== undefined) {
      body.rejectionReason = admin.rejectionReason?.trim() || null;
    }
  }

  return body;
}

/** POST /user/coach */
export async function applyAsCoach(input: UserCoachApplyInput): Promise<void> {
  const body = toCreateCoachBody(input, { includeAdminFields: false });
  if (!body.title?.trim()) throw new Error("عنوان / نام نمایشی الزامی است");
  if (!body.nationalId?.trim()) throw new Error("کد ملی الزامی است");
  await apiClient.post("/user/coach", body);
}

/** POST /coach/create */
export async function createCoachByAdmin(
  input: AdminCreateCoachInput,
): Promise<void> {
  const body = toCreateCoachBody(input, { includeAdminFields: true });
  if (!body.userId?.trim()) throw new Error("شناسه کاربر الزامی است");
  if (!body.title?.trim()) throw new Error("عنوان / نام نمایشی الزامی است");
  await apiClient.post("/coach/create", body);
}
