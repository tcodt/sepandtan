/**
 * Coach achievements — swagger only
 * GET /coach/achievement/my
 * POST /coach/achievement
 * PUT /coach/achievement/{id}
 * DELETE /coach/achievement/{id}
 * Public catalog: GET /catalog/achievement/{coachId}
 */

import { apiClient } from "@/lib/api/client";

export type AchievementType =
  | "MEDAL"
  | "TROPHY"
  | "TITLE"
  | "AWARD"
  | "RECORD"
  | "OTHER";

export type AchievementScope =
  | "LOCAL"
  | "NATIONAL"
  | "INTERNATIONAL"
  | "ACADEMIC"
  | "OTHER";

export type AchievementItem = {
  id: string;
  coachId: string | null;
  title: string;
  type: AchievementType;
  scope: AchievementScope;
  issuer: string | null;
  place: string | null;
  eventName: string | null;
  description: string | null;
  documentUrl: string | null;
  isVerified: boolean;
  year: number;
  sortOrder: number;
  createdAt: string | null;
};

export type CreateAchievementInput = {
  title: string;
  type: AchievementType;
  scope: AchievementScope;
  year: number;
  issuer?: string;
  place?: string;
  eventName?: string;
  description?: string;
  documentUrl?: string;
  sortOrder?: number;
};

export type UpdateAchievementInput = Partial<CreateAchievementInput>;

const TYPES: AchievementType[] = [
  "MEDAL",
  "TROPHY",
  "TITLE",
  "AWARD",
  "RECORD",
  "OTHER",
];

const SCOPES: AchievementScope[] = [
  "LOCAL",
  "NATIONAL",
  "INTERNATIONAL",
  "ACADEMIC",
  "OTHER",
];

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v))) {
    return Number(v);
  }
  return null;
}

function mapType(v: unknown): AchievementType {
  const s = asString(v);
  if (s && (TYPES as string[]).includes(s)) return s as AchievementType;
  return "OTHER";
}

function mapScope(v: unknown): AchievementScope {
  const s = asString(v);
  if (s && (SCOPES as string[]).includes(s)) return s as AchievementScope;
  return "OTHER";
}

function mapItem(raw: unknown): AchievementItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  const year = asNumber(r.year);
  if (!id || !title || year === null) return null;
  return {
    id,
    coachId: asString(r.coachId),
    title,
    type: mapType(r.type),
    scope: mapScope(r.scope),
    issuer: asString(r.issuer),
    place: asString(r.place),
    eventName: asString(r.eventName),
    description: asString(r.description),
    documentUrl: asString(r.documentUrl),
    isVerified: r.isVerified === true,
    year,
    sortOrder: asNumber(r.sortOrder) ?? 0,
    createdAt: asString(r.createdAt),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "achievement",
    "achievements",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

/** GET /coach/achievement/my */
export async function fetchMyAchievements(): Promise<AchievementItem[]> {
  const { data } = await apiClient.get("/coach/achievement/my");
  return extractList(data)
    .map(mapItem)
    .filter((x): x is AchievementItem => x !== null)
    .sort((a, b) => b.year - a.year || a.sortOrder - b.sortOrder);
}

/** POST /coach/achievement */
export async function createAchievement(
  input: CreateAchievementInput,
): Promise<AchievementItem> {
  const body = {
    title: input.title.trim(),
    type: input.type,
    scope: input.scope,
    year: input.year,
    issuer: input.issuer?.trim() || undefined,
    place: input.place?.trim() || undefined,
    eventName: input.eventName?.trim() || undefined,
    description: input.description?.trim() || undefined,
    documentUrl: input.documentUrl?.trim() || undefined,
    sortOrder: input.sortOrder,
  };
  const { data } = await apiClient.post("/coach/achievement", body);
  const mapped = mapItem(data);
  if (!mapped) throw new Error("پاسخ ساخت دستاورد نامعتبر است");
  return mapped;
}

/** PUT /coach/achievement/{id} */
export async function updateAchievement(
  id: string,
  input: UpdateAchievementInput,
): Promise<AchievementItem> {
  const { data } = await apiClient.put(
    `/coach/achievement/${encodeURIComponent(id)}`,
    input,
  );
  const mapped = mapItem(data);
  if (!mapped) throw new Error("پاسخ ویرایش دستاورد نامعتبر است");
  return mapped;
}

/** DELETE /coach/achievement/{id} */
export async function deleteAchievement(id: string): Promise<void> {
  await apiClient.delete(`/coach/achievement/${encodeURIComponent(id)}`);
}

/** GET /catalog/achievement/{coachId} — public */
export async function fetchCatalogAchievements(
  coachId: string,
): Promise<AchievementItem[]> {
  if (!coachId.trim()) return [];
  const { data } = await apiClient.get(
    `/catalog/achievement/${encodeURIComponent(coachId)}`,
  );
  return extractList(data)
    .map(mapItem)
    .filter((x): x is AchievementItem => x !== null);
}
