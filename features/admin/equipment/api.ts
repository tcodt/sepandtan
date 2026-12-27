import { apiClient } from "@/lib/api/client";
import type {
  EquipmentAdmin,
  EquipmentFilters,
  EquipmentInput,
  EquipmentResponse,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function extractList(root: Record<string, unknown>): unknown[] {
  for (const key of ["equipments", "equipment", "data", "items", "results"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (Array.isArray(root)) return root as unknown[];
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data as Record<string, unknown>);
  }
  return [];
}

function mapItem(raw: unknown): EquipmentAdmin | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  const slug = asString(r.slug);
  if (!id || !title || !slug) return null;

  let image: string | null = null;
  if (typeof r.image === "string") image = asString(r.image);
  else if (r.image && typeof r.image === "object") {
    const img = r.image as Record<string, unknown>;
    image = asString(img.url) || asString(img.path) || asString(img.src);
  }

  let description: string | null = null;
  if (typeof r.description === "string") description = asString(r.description);
  else if (r.description != null) description = asString(r.description);

  return { id, slug, title, image, description };
}

function toBody(input: EquipmentInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    title: input.title.trim(),
    slug: input.slug.trim(),
  };
  if (input.image) body.image = input.image;
  if (input.description != null && input.description !== "") {
    body.description = input.description;
  }
  return body;
}

/** GET /admin/equipment — title, page, limit, order */
export async function fetchAdminEquipment(
  filters: EquipmentFilters = {},
): Promise<EquipmentResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const title = (filters.title ?? filters.search)?.trim();

  const params: Record<string, string | number> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (title) params.title = title;

  const { data } = await apiClient.get("/admin/equipment", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(root)
    .map(mapItem)
    .filter((x): x is EquipmentAdmin => x !== null);

  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, items.length);
  const totalPages =
    num(pag.totalPages, 0) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));
  const currentPage = num(pag.page, page) || page;

  return {
    data: items,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      nextPage: currentPage < totalPages ? currentPage + 1 : null,
      prevPage: currentPage > 1 ? currentPage - 1 : null,
    },
  };
}

/** POST /admin/equipment */
export async function createEquipment(input: EquipmentInput): Promise<void> {
  if (!input.title?.trim()) throw new Error("عنوان الزامی است");
  if (!input.slug?.trim()) throw new Error("اسلاگ الزامی است");
  await apiClient.post("/admin/equipment", toBody(input));
}

/** PUT /admin/equipment/{id} */
export async function updateEquipment(
  id: string,
  input: EquipmentInput,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  if (!input.title?.trim()) throw new Error("عنوان الزامی است");
  if (!input.slug?.trim()) throw new Error("اسلاگ الزامی است");
  await apiClient.put(
    `/admin/equipment/${encodeURIComponent(id)}`,
    toBody(input),
  );
}

/** DELETE /admin/equipment/{id} */
export async function deleteEquipment(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(`/admin/equipment/${encodeURIComponent(id)}`);
}
