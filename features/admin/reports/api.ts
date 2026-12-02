import { apiClient } from "@/lib/api/client";
import type {
  AdminReport,
  AdminReportsFilters,
  AdminReportsResponse,
  ReportStats,
  ReportStatus,
  UpdateReportStatusInput,
} from "./types";

const STATUSES: ReportStatus[] = ["PENDING", "RESOLVED", "CLOSED"];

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

function normalizeStatus(raw: unknown): ReportStatus {
  const s = asString(raw)?.toUpperCase();
  if (s && STATUSES.includes(s as ReportStatus)) return s as ReportStatus;
  return "PENDING";
}

function mapImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((img) => {
      if (typeof img === "string") return img.trim();
      if (img && typeof img === "object") {
        return (
          asString((img as Record<string, unknown>).url) ||
          asString((img as Record<string, unknown>).src) ||
          null
        );
      }
      return null;
    })
    .filter((x): x is string => Boolean(x));
}

function mapReport(raw: unknown): AdminReport | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id) || asString(r._id);
  if (!id) return null;

  const user = (r.user ?? r.reporter ?? {}) as Record<string, unknown>;

  return {
    id,
    title: asString(r.title) || "—",
    content:
      asString(r.content) || asString(r.body) || asString(r.message) || "",
    orderCode:
      asString(r.orderCode) ||
      asString(r.orderNumber) ||
      asString(r.order_id) ||
      "—",
    nameSeller: asString(r.nameSeller) || asString(r.sellerName) || null,
    status: normalizeStatus(r.status),
    images: mapImages(r.images),
    userId: asString(r.userId) || asString(user.id),
    userName: asString(user.name) || asString(r.userName),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;

  for (const key of [
    "reports",
    "report",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ]) {
    const v = root[key];
    if (Array.isArray(v)) return v;
  }

  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = root.data as Record<string, unknown>;
    for (const key of ["reports", "items", "data", "results"]) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
  }

  return [];
}

function paginate(
  root: Record<string, unknown>,
  page: number,
  limit: number,
  itemCount: number,
) {
  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, itemCount);
  const totalPages =
    num(pag.totalPages, 0) || Math.max(1, Math.ceil(total / limit) || 1);
  const currentPage = num(pag.page, page) || page;

  return {
    page: currentPage,
    limit,
    total,
    totalPages,
    nextPage: currentPage < totalPages ? currentPage + 1 : null,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
  };
}

/** GET /reports/admin/all — status در swagger required است */
export async function fetchAdminReports(
  filters: AdminReportsFilters,
): Promise<AdminReportsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const { data } = await apiClient.get("/reports/admin/all", {
    params: {
      page,
      limit,
      order: filters.order ?? "desc",
      status: filters.status ?? "ALL",
      search: filters.search?.trim() || undefined,
    },
  });

  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapReport)
    .filter((x): x is AdminReport => x !== null);

  return {
    data: items,
    pagination: paginate(root, page, limit, items.length),
  };
}

/** GET /reports/admin/stats */
export async function fetchReportStats(): Promise<ReportStats> {
  const { data } = await apiClient.get("/reports/admin/stats");
  const r = (data ?? {}) as Record<string, unknown>;

  return {
    total: num(r.total ?? r.TOTAL, 0),
    pending: num(r.pending ?? r.PENDING, 0),
    resolved: num(r.resolved ?? r.RESOLVED, 0),
    closed: num(r.closed ?? r.CLOSED, 0),
  };
}

/** GET /reports/{id} */
export async function fetchReportById(id: string): Promise<AdminReport> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  const { data } = await apiClient.get(`/reports/${encodeURIComponent(id)}`);
  const mapped = mapReport(data) ?? mapReport(extractList(data)[0]);
  if (!mapped) throw new Error("گزارش پیدا نشد");
  return mapped;
}

/**
 * PATCH /reports/{id}/status
 * body در swagger تعریف نشده — استاندارد: { status }
 */
export async function updateReportStatus(
  id: string,
  input: UpdateReportStatusInput,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  if (!STATUSES.includes(input.status)) {
    throw new Error("وضعیت نامعتبر است");
  }
  await apiClient.patch(`/reports/${encodeURIComponent(id)}/status`, {
    status: input.status,
  });
}

/** DELETE /reports/{id} */
export async function deleteReport(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(`/reports/${encodeURIComponent(id)}`);
}
