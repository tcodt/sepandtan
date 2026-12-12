import { apiClient } from "@/lib/api/client";
import {
  asArray,
  asString,
  mapPagination,
  resolveMediaUrl,
} from "@/features/catalog/utils";
import type {
  CreateTicketInput,
  CreateTicketMessageInput,
  TicketDetail,
  TicketListItem,
  TicketMessage,
  TicketsFilters,
  TicketsResponse,
  UpdateTicketInput,
} from "./types";

function mapTicketListItem(raw: unknown): TicketListItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const order = r.order as Record<string, unknown> | null | undefined;
  return {
    id,
    status: asString(r.status) ?? "PENDING",
    priority: asString(r.priority) ?? "MEDIUM",
    title: asString(r.title) ?? "",
    trackingCode: asString(r.trackingCode) ?? "",
    isUserRead: Boolean(r.isUserRead),
    createdAt: asString(r.createdAt) ?? "",
    updatedAt: asString(r.updatedAt) ?? "",
    userId: asString(r.userId) ?? "",
    orderId: asString(r.orderId),
    order: order
      ? {
          id: asString(order.id) ?? "",
          orderNumber: asString(order.orderNumber) ?? "",
          totalPrice: asString(order.totalPrice) ?? "0",
        }
      : null,
  };
}

function mapMessage(raw: unknown): TicketMessage | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const sender = (r.sender ?? {}) as Record<string, unknown>;
  return {
    id,
    content: asString(r.content) ?? "",
    ticketId: asString(r.ticketId) ?? "",
    senderId: asString(r.senderId) ?? "",
    createdAt: asString(r.createdAt) ?? "",
    updatedAt: asString(r.updatedAt) ?? "",
    images: asArray(r.images).map((img) => {
      if (typeof img === "string") {
        return { id: img, url: resolveMediaUrl(img) };
      }
      const ir = (img ?? {}) as Record<string, unknown>;
      const path = asString(ir.url) ?? "";
      return {
        id: asString(ir.id) ?? path,
        url: resolveMediaUrl(path),
      };
    }),
    sender: {
      id: asString(sender.id) ?? "",
      name: asString(sender.name) ?? "",
      role: asString(sender.role) ?? "",
    },
  };
}

function mapTicketDetail(raw: unknown): TicketDetail | null {
  const base = mapTicketListItem(raw);
  if (!base) return null;
  const r = (raw ?? {}) as Record<string, unknown>;
  const user = (r.user ?? {}) as Record<string, unknown>;
  const messagesRaw = r.ticketMessages ?? r.messages ?? [];
  return {
    ...base,
    user: {
      id: asString(user.id) ?? "",
      name: asString(user.name) ?? "",
      role: asString(user.role) ?? "",
      phone: asString(user.phone),
    },
    ticketMessages: asArray(messagesRaw)
      .map(mapMessage)
      .filter((m): m is TicketMessage => m !== null),
  };
}

function mapTicketsResponse(data: unknown): TicketsResponse {
  const r = (data ?? {}) as Record<string, unknown>;
  const list = asArray(r.tickets ?? r.data ?? data);
  return {
    pagination: mapPagination(r.pagination ?? r.meta),
    tickets: list
      .map(mapTicketListItem)
      .filter((t): t is TicketListItem => t !== null),
  };
}

/** GET /tickets — User */
export async function fetchMyTickets(
  filters: TicketsFilters = {},
): Promise<TicketsResponse> {
  const { data } = await apiClient.get("/tickets", {
    params: {
      page: filters.page ?? 1,
      limit: filters.limit ?? 10,
      order: filters.order ?? "desc",
      search: filters.search || undefined,
      status: filters.status,
      priority: filters.priority,
    },
  });
  return mapTicketsResponse(data);
}

/** GET /tickets/admin/all */
export async function fetchAdminTickets(
  filters: TicketsFilters = {},
): Promise<TicketsResponse> {
  const { data } = await apiClient.get("/tickets/admin/all", {
    params: {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      order: filters.order ?? "desc",
      search: filters.search || undefined,
      status: filters.status,
      priority: filters.priority,
    },
  });
  return mapTicketsResponse(data);
}

/** GET /tickets/{id} */
export async function fetchTicketById(
  id: string,
): Promise<TicketDetail | null> {
  const { data } = await apiClient.get(`/tickets/${encodeURIComponent(id)}`);
  return mapTicketDetail(data);
}

/**
 * POST /tickets
 * Do NOT send empty orderId (UUID validators return 400).
 * orderId only when a real order UUID exists.
 */
export async function createTicket(
  payload: CreateTicketInput,
): Promise<unknown> {
  const title = payload.title?.trim();
  const content = payload.content?.trim();
  const priority = payload.priority || "MEDIUM";

  if (!title) throw new Error("عنوان تیکت الزامی است");
  if (!content) throw new Error("متن پیام الزامی است");

  const body: Record<string, unknown> = {
    title,
    content,
    priority,
  };

  const orderId = payload.orderId?.trim();
  if (orderId && orderId.length > 10) {
    body.orderId = orderId;
  }

  const images = (payload.images ?? [])
    .map((x) => x?.trim())
    .filter((x): x is string => Boolean(x))
    .map((x) => {
      // strip CDN base if client sent absolute URL
      const cdn = (
        process.env.NEXT_PUBLIC_MEDIA_CDN_URL || "https://c333224.parspack.net"
      ).replace(/\/$/, "");
      if (x.startsWith(cdn + "/")) return x.slice(cdn.length + 1);
      if (x.startsWith("http://") || x.startsWith("https://")) {
        try {
          return new URL(x).pathname.replace(/^\//, "");
        } catch {
          return x;
        }
      }
      return x.replace(/^\//, "");
    });
  if (images.length) {
    body.images = images;
  }

  const { data } = await apiClient.post("/tickets", body);
  return data;
}

/** POST /tickets/{id}/messages */
export async function addTicketMessage(
  ticketId: string,
  payload: CreateTicketMessageInput,
): Promise<unknown> {
  const content = payload.content?.trim();
  if (!content) throw new Error("متن پیام خالی است");

  const body: Record<string, unknown> = { content };
  const images = (payload.images ?? [])
    .map((x) => x?.trim())
    .filter((x): x is string => Boolean(x));
  if (images.length) body.images = images;

  const { data } = await apiClient.post(
    `/tickets/${encodeURIComponent(ticketId)}/messages`,
    body,
  );
  return data;
}

/** PATCH /tickets/{id} — Admin */
export async function updateTicket(
  id: string,
  payload: UpdateTicketInput,
): Promise<void> {
  await apiClient.patch(`/tickets/${encodeURIComponent(id)}`, {
    status: payload.status,
    priority: payload.priority,
    isUserRead: payload.isUserRead,
  });
}

/** PATCH /tickets/{id}/read — User */
export async function markTicketRead(id: string): Promise<void> {
  await apiClient.patch(`/tickets/${encodeURIComponent(id)}/read`);
}

/** DELETE /tickets/{id} — Admin */
export async function deleteTicket(id: string): Promise<void> {
  await apiClient.delete(`/tickets/${encodeURIComponent(id)}`);
}

/** GET /tickets/admin/stats */
export async function fetchTicketStats(): Promise<unknown> {
  const { data } = await apiClient.get("/tickets/admin/stats");
  return data;
}
