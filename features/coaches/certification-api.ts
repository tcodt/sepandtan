/**
 * Coach certifications — swagger only.
 * GET /coach/certification/my
 * POST /coach/certification
 * PUT /coach/certification/{id}
 * DELETE /coach/certification/{id}
 */

import { apiClient } from "@/lib/api/client";

export type CertificationType =
  | "ACADEMIC"
  | "PROFESSIONAL"
  | "FEDERATION"
  | "WORKSHOP"
  | "OTHER";

export type CertificationItem = {
  id: string;
  coachId: string | null;
  type: CertificationType;
  title: string;
  field: string | null;
  level: string | null;
  issuer: string | null;
  documentUrl: string | null;
  isPrimary: boolean;
  isVerified: boolean;
  expiresAt: string | null;
  createdAt: string | null;
};

export type CreateCertificationInput = {
  type: CertificationType;
  title: string;
  field?: string;
  level?: string;
  issuer?: string;
  documentUrl?: string;
  expiresAt?: string | null;
  isPrimary?: boolean;
};

export type UpdateCertificationInput = Partial<CreateCertificationInput>;

const TYPES: CertificationType[] = [
  "ACADEMIC",
  "PROFESSIONAL",
  "FEDERATION",
  "WORKSHOP",
  "OTHER",
];

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function mapType(v: unknown): CertificationType {
  const s = asString(v);
  if (s && (TYPES as string[]).includes(s)) return s as CertificationType;
  return "OTHER";
}

function mapCert(raw: unknown): CertificationItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  if (!id || !title) return null;
  return {
    id,
    coachId: asString(r.coachId),
    type: mapType(r.type),
    title,
    field: asString(r.field),
    level: asString(r.level),
    issuer: asString(r.issuer),
    documentUrl: asString(r.documentUrl),
    isPrimary: r.isPrimary === true,
    isVerified: r.isVerified === true,
    expiresAt: asString(r.expiresAt),
    createdAt: asString(r.createdAt),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "certification",
    "certifications",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

/** GET /coach/certification/my */
export async function fetchMyCertifications(): Promise<CertificationItem[]> {
  const { data } = await apiClient.get("/coach/certification/my");
  return extractList(data)
    .map(mapCert)
    .filter((x): x is CertificationItem => x !== null);
}

/** POST /coach/certification */
export async function createCertification(
  input: CreateCertificationInput,
): Promise<CertificationItem> {
  const { data } = await apiClient.post("/coach/certification", input);
  const mapped = mapCert(data);
  if (!mapped) throw new Error("پاسخ ساخت مدرک نامعتبر است");
  return mapped;
}

/** PUT /coach/certification/{id} */
export async function updateCertification(
  id: string,
  input: UpdateCertificationInput,
): Promise<CertificationItem> {
  const { data } = await apiClient.put(
    `/coach/certification/${encodeURIComponent(id)}`,
    input,
  );
  const mapped = mapCert(data);
  if (!mapped) throw new Error("پاسخ ویرایش مدرک نامعتبر است");
  return mapped;
}

/** DELETE /coach/certification/{id} */
export async function deleteCertification(id: string): Promise<void> {
  await apiClient.delete(`/coach/certification/${encodeURIComponent(id)}`);
}
