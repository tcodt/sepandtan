/**
 * Coach availability — swagger only.
 * GET /coach/availability
 * POST /coach/availability
 * PUT /coach/availability/{id}
 * DELETE /coach/availability/{id}
 *
 * Entity: weekday 0 = شنبه … 6 = جمعه
 */

import { apiClient } from "@/lib/api/client";

export type AvailabilityItem = {
  id: string;
  coachId: string | null;
  weekday: number;
  startTime: string;
  endTime: string;
  createdAt: string | null;
};

export type CreateAvailabilityInput = {
  weekday: number;
  startTime: string;
  endTime: string;
};

export type UpdateAvailabilityInput = Partial<CreateAvailabilityInput>;

/** 0 = شنبه … 6 = جمعه (طبق AvailabilityEntity) */
export const WEEKDAY_FA: Record<number, string> = {
  0: "شنبه",
  1: "یکشنبه",
  2: "دوشنبه",
  3: "سه‌شنبه",
  4: "چهارشنبه",
  5: "پنجشنبه",
  6: "جمعه",
};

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

/** POST /coach/availability */
export async function createAvailability(
  input: CreateAvailabilityInput,
): Promise<AvailabilityItem> {
  const { data } = await apiClient.post("/coach/availability", input);
  const mapped = mapItem(data);
  if (!mapped) throw new Error("پاسخ ثبت بازه حضور نامعتبر است");
  return mapped;
}

/** PUT /coach/availability/{id} */
export async function updateAvailability(
  id: string,
  input: UpdateAvailabilityInput,
): Promise<AvailabilityItem> {
  const { data } = await apiClient.put(
    `/coach/availability/${encodeURIComponent(id)}`,
    input,
  );
  const mapped = mapItem(data);
  if (!mapped) throw new Error("پاسخ ویرایش بازه حضور نامعتبر است");
  return mapped;
}

/** DELETE /coach/availability/{id} */
export async function deleteAvailability(id: string): Promise<void> {
  await apiClient.delete(`/coach/availability/${encodeURIComponent(id)}`);
}
