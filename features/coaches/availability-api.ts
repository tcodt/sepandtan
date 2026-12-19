/**
 * Coach availability — swagger only.
 * GET /coach/availability
 * POST /coach/availability
 * PUT /coach/availability/{id}
 * DELETE /coach/availability/{id}
 *
 * CreateAvailabilityDto.weekday: 1..7 (minimum 1) — «ترتیب روزهای هفته از عدد 1 تا 7»
 * AvailabilityEntity example used 0..6 historically; UI normalizes both.
 */

import { apiClient } from "@/lib/api/client";

export type AvailabilityItem = {
  id: string;
  coachId: string | null;
  /** Normalized to 1..7 for display when possible */
  weekday: number;
  startTime: string;
  endTime: string;
  createdAt: string | null;
};

export type CreateAvailabilityInput = {
  /** API: 1 = شنبه … 7 = جمعه */
  weekday: number;
  startTime: string;
  endTime: string;
};

export type UpdateAvailabilityInput = Partial<CreateAvailabilityInput>;

/** Create DTO / preferred API scale: 1..7 */
export const WEEKDAY_FA: Record<number, string> = {
  1: "شنبه",
  2: "یکشنبه",
  3: "دوشنبه",
  4: "سه‌شنبه",
  5: "چهارشنبه",
  6: "پنجشنبه",
  7: "جمعه",
};

/** Legacy entity 0..6 (شنبه…جمعه) */
const WEEKDAY_FA_LEGACY: Record<number, string> = {
  0: "شنبه",
  1: "یکشنبه",
  2: "دوشنبه",
  3: "سه‌شنبه",
  4: "چهارشنبه",
  5: "پنجشنبه",
  6: "جمعه",
};

export function weekdayLabel(weekday: number): string {
  if (WEEKDAY_FA[weekday]) return WEEKDAY_FA[weekday]!;
  if (WEEKDAY_FA_LEGACY[weekday]) return WEEKDAY_FA_LEGACY[weekday]!;
  return `روز ${weekday}`;
}

/** Ensure payload weekday is 1..7 for CreateAvailabilityDto */
export function toApiWeekday(weekday: number): number {
  if (weekday >= 1 && weekday <= 7) return weekday;
  if (weekday >= 0 && weekday <= 6) return weekday + 1; // legacy 0..6 → 1..7
  return Math.min(7, Math.max(1, Math.round(weekday)));
}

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

function mapItem(raw: unknown): AvailabilityItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const weekday = asNumber(r.weekday);
  const startTime = asString(r.startTime);
  const endTime = asString(r.endTime);
  if (!id || weekday === null || !startTime || !endTime) return null;
  return {
    id,
    coachId: asString(r.coachId),
    weekday,
    startTime,
    endTime,
    createdAt: asString(r.createdAt),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "availability",
    "availabilities",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

function unwrapEntity(data: unknown): unknown {
  if (!data || typeof data !== "object") return data;
  const r = data as Record<string, unknown>;
  if (r.availability && typeof r.availability === "object")
    return r.availability;
  if (r.data && typeof r.data === "object" && !Array.isArray(r.data))
    return r.data;
  return data;
}

/** GET /coach/availability */
export async function fetchMyAvailability(): Promise<AvailabilityItem[]> {
  const { data } = await apiClient.get("/coach/availability");
  return extractList(data)
    .map(mapItem)
    .filter((x): x is AvailabilityItem => x !== null)
    .sort(
      (a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime),
    );
}

/**
 * POST /coach/availability
 * Swagger example response is often only `{ success: true }` — do not require full entity.
 */
export async function createAvailability(
  input: CreateAvailabilityInput,
): Promise<AvailabilityItem> {
  const body = {
    weekday: toApiWeekday(input.weekday),
    startTime: input.startTime,
    endTime: input.endTime,
  };

  const { data } = await apiClient.post("/coach/availability", body);

  const mapped = mapItem(unwrapEntity(data)) ?? mapItem(data);

  if (mapped) return mapped;

  // Backend accepted the write without entity body
  const ok =
    data == null ||
    (typeof data === "object" &&
      ((data as Record<string, unknown>).success === true ||
        (data as Record<string, unknown>).success === "true" ||
        Object.keys(data as object).length === 0));

  if (ok) {
    return {
      id: `pending-${Date.now()}`,
      coachId: null,
      weekday: body.weekday,
      startTime: body.startTime,
      endTime: body.endTime,
      createdAt: new Date().toISOString(),
    };
  }

  throw new Error("پاسخ ثبت بازه حضور نامعتبر است");
}

/** PUT /coach/availability/{id} */
export async function updateAvailability(
  id: string,
  input: UpdateAvailabilityInput,
): Promise<AvailabilityItem> {
  const body: Record<string, unknown> = {};
  if (input.weekday != null) body.weekday = toApiWeekday(input.weekday);
  if (input.startTime != null) body.startTime = input.startTime;
  if (input.endTime != null) body.endTime = input.endTime;

  const { data } = await apiClient.put(
    `/coach/availability/${encodeURIComponent(id)}`,
    body,
  );

  const mapped = mapItem(unwrapEntity(data)) ?? mapItem(data);
  if (mapped) return mapped;

  return {
    id,
    coachId: null,
    weekday: (body.weekday as number) ?? 1,
    startTime: String(body.startTime ?? "09:00"),
    endTime: String(body.endTime ?? "13:00"),
    createdAt: null,
  };
}

/** DELETE /coach/availability/{id} */
export async function deleteAvailability(id: string): Promise<void> {
  await apiClient.delete(`/coach/availability/${encodeURIComponent(id)}`);
}
