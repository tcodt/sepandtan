import { apiClient } from "@/lib/api/client";
import { resolveMediaUrl } from "@/features/catalog/utils";
import type {
  AdminTicketDetail,
  AdminTicketListItem,
  AdminTicketsFilters,
  AdminTicketsResponse,
  TicketMessage,
  TicketStats,
  UpdateTicketInput,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

/** orderId / phone may be string | null | {} */
function asId(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "object" && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    return asString(o.id) ?? asString(o.value);
  }
  return null;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asBool(v: unknown): boolean {
  return v === true || v === "true" || v === 1;
}

function unwrapRecord(data: unknown): Record<string, unknown> {
  if (data == null || typeof data !== "object") return {};
  const r = data as Record<string, unknown>;
  if (r.data && typeof r.data === "object" && !Array.isArray(r.data)) {
    const inner = r.data as Record<string, unknown>;
    if (asString(inner.id)) return inner;
  }
  if (r.ticket && typeof r.ticket === "object") {
    return r.ticket as Record<string, unknown>;
  }
  return r;
}

function mapListItem(raw: unknown): AdminTicketListItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;

  const user = (r.user ?? {}) as Record<string, unknown>;
  const store =
    user.store && typeof user.store === "object"
      ? (user.store as Record<string, unknown>)
      : {};
  const orderRaw = r.order;
  const order =
    orderRaw && typeof orderRaw === "object" && !Array.isArray(orderRaw)
      ? (orderRaw as Record<string, unknown>)
      : {};

  return {
    id,
    title: asString(r.title) || "—",
    status: asString(r.status) || "PENDING",
    priority: asString(r.priority) || "MEDIUM",
    trackingCode: asString(r.trackingCode),
    isUserRead: asBool(r.isUserRead),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
    userId: asString(r.userId) || asString(user.id),
    userName: asString(user.name),
    storeName: asString(store.name),
    orderId: asId(r.orderId) || asId(order.id),
    orderNumber: asString(order.orderNumber),
    orderStatus: asString(order.status),
    orderTotalPrice: asString(order.totalPrice),
  };
}

function mapMessage(raw: unknown): TicketMessage | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const sender = (r.sender ?? {}) as Record<string, unknown>;
  const imagesRaw = Array.isArray(r.images) ? r.images : [];
  const images = imagesRaw
    .map((img) => {
      if (typeof img === "string") {
        return { id: img, url: resolveMediaUrl(img) };
      }
      const ir = (img ?? {}) as Record<string, unknown>;
      const path = asString(ir.url);
      if (!path) return null;
      return {
        id: asString(ir.id) || path,
        url: resolveMediaUrl(path),
      };
    })
    .filter((x): x is { id: string; url: string } => x !== null);

  return {
    id,
    content: asString(r.content) || "",
    ticketId: asString(r.ticketId) || "",
    senderId: asString(r.senderId) || asString(sender.id) || "",
    senderName: asString(sender.name),
    senderRole: asString(sender.role),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
    images,
  };
}

/**
 * GET /tickets/admin/all
 * status & priority are required query params (enum includes ALL).
 * Response: { tickets, pagination: { total } }
 */
export async function fetchAdminTickets(
  filters: AdminTicketsFilters = {},
): Promise<AdminTicketsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const status = filters.status ?? "ALL";
  const priority = filters.priority ?? "ALL";

  const { data } = await apiClient.get("/tickets/admin/all", {
    params: {
      page,
      limit,
      order: filters.order ?? "desc",
      search: filters.search?.trim() || undefined,
      status,
      priority,
    },
  });

  const root = (data ?? {}) as Record<string, unknown>;
  const list = Array.isArray(root.tickets)
    ? root.tickets
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(data)
        ? (data as unknown[])
        : [];

  const items = list
    .map(mapListItem)
    .filter((x): x is AdminTicketListItem => x !== null);

  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, items.length);
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const currentPage = num(pag.page, page) || page;

  return {
    data: items,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      nextPage:
        asId(pag.nextPage) != null
          ? num(pag.nextPage, currentPage < totalPages ? currentPage + 1 : 0) ||
            null
          : currentPage < totalPages
            ? currentPage + 1
            : null,
      prevPage: currentPage > 1 ? currentPage - 1 : null,
    },
  };
}

/** GET /tickets/admin/stats */
export async function fetchTicketStats(): Promise<TicketStats> {
  const { data } = await apiClient.get("/tickets/admin/stats");
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    total: num(r.total, 0),
    pending: num(r.pending ?? r.PENDING, 0),
    waiting: num(r.waiting ?? r.WAITING, 0),
    resolved: num(r.resolved ?? r.RESOLVED, 0),
    closed: num(r.closed ?? r.CLOSED, 0),
  };
}

/**
 * GET /tickets/{id} — TicketDetailEntity
 * Messages key: ticketMessages
 */
export async function fetchTicketById(id: string): Promise<AdminTicketDetail> {
  const ticketId = id?.trim();
  if (!ticketId) throw new Error("شناسه نامعتبر است");

  const { data } = await apiClient.get(
    `/tickets/${encodeURIComponent(ticketId)}`,
  );

  const r = unwrapRecord(data);
  const base = mapListItem(r);
  if (!base) throw new Error("تیکت پیدا نشد");

  const user = (r.user ?? {}) as Record<string, unknown>;
  const messagesRaw = Array.isArray(r.ticketMessages)
    ? r.ticketMessages
    : Array.isArray(r.messages)
      ? r.messages
      : [];

  const messages = messagesRaw
    .map(mapMessage)
    .filter((x): x is TicketMessage => x !== null)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

  return {
    ...base,
    userRole: asString(user.role),
    userPhone: asId(user.phone) ?? asString(user.phone),
    messages,
  };
}

/** PATCH /tickets/{id} — UpdateTicketDto (all fields required) */
export async function updateTicket(
  id: string,
  input: UpdateTicketInput,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.patch(`/tickets/${encodeURIComponent(id)}`, {
    status: input.status,
    priority: input.priority,
    isUserRead: Boolean(input.isUserRead),
  });
}

/** POST /tickets/{id}/messages — CreateTicketMessageDto */
export async function replyToTicket(
  id: string,
  content: string,
  images?: string[],
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  const text = content.trim();
  if (!text) throw new Error("متن پیام خالی است");
  await apiClient.post(`/tickets/${encodeURIComponent(id)}/messages`, {
    content: text,
    ...(images?.length ? { images } : {}),
  });
}

/** DELETE /tickets/{id} */
export async function deleteTicket(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(`/tickets/${encodeURIComponent(id)}`);
}
