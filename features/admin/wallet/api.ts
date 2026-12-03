import { apiClient } from "@/lib/api/client";
import type {
  AdminTransactionsFilters,
  AdminWalletDetail,
  AdminWalletItem,
  AdminWalletsFilters,
  AdminWalletTransaction,
  PaginatedResult,
} from "./types";

/* -------------------------------------------------------------------------- */
/* Helpers — defensive against Nest/Prisma payload shape drift                */
/* -------------------------------------------------------------------------- */

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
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

/** Money fields are strings in swagger (avoid float precision loss). */
function money(v: unknown): string {
  const s = asString(v);
  if (s) return s;
  return String(num(v, 0));
}

function extractList(root: unknown): unknown[] {
  if (Array.isArray(root)) return root;
  const r = (root ?? {}) as Record<string, unknown>;
  for (const key of [
    "wallets",
    "wallet",
    "transactions",
    "transaction",
    "data",
    "items",
    "results",
    "rows",
  ]) {
    if (Array.isArray(r[key])) return r[key] as unknown[];
  }
  // nested: { data: { wallets: [] } }
  if (r.data && typeof r.data === "object" && !Array.isArray(r.data)) {
    return extractList(r.data);
  }
  return [];
}

function paginate(
  root: Record<string, unknown>,
  itemsLen: number,
  page: number,
  limit: number,
) {
  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, itemsLen);
  const totalPages =
    num(pag.totalPages, 0) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));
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

/**
 * Map user sub-object without assuming lastName/firstName.
 * Swagger WalletUserEntity uses: id, name, email, phone, role, status…
 * Backend 500 often came from selecting non-existent Prisma fields (e.g. lastName).
 */
function mapUserName(
  user: Record<string, unknown>,
  fallback?: unknown,
): string | null {
  return (
    asString(user.name) ||
    asString(user.fullName) ||
    asString(user.displayName) ||
    [asString(user.firstName), asString(user.lastName)]
      .filter(Boolean)
      .join(" ") ||
    asString(fallback) ||
    null
  );
}

function mapWallet(raw: unknown): AdminWalletItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const user = (r.user ?? {}) as Record<string, unknown>;
  const userId = asString(r.userId) || asString(user.id);
  if (!id || !userId) return null;

  return {
    id,
    userId,
    userName: mapUserName(user, r.userName),
    userPhone: asString(user.phone) || asString(r.phone),
    userEmail: asString(user.email) || asString(r.email),
    balance: money(r.balance),
    pendingBalance: money(r.pendingBalance),
    withdrawBalance: money(r.withdrawBalance),
    frozenBalance: money(r.frozenBalance),
    isPlatform: r.isPlatform === true,
    bankAccountId: asString(r.bankAccountId),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function mapTx(raw: unknown): AdminWalletTransaction | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;

  const user = (r.user ?? {}) as Record<string, unknown>;
  const type = (asString(r.type) || "PAYMENT").toUpperCase();
  const status = (asString(r.status) || "PENDING").toUpperCase();

  return {
    id,
    userId: asString(r.userId) || asString(user.id),
    userName: mapUserName(user, r.userName),
    type,
    status,
    amount: money(r.amount),
    trackingCode: asString(r.trackingCode),
    description:
      asString(r.description) || asString(r.note) || asString(r.message),
    createdAt: asString(r.createdAt) || "",
    isWithdraw: type === "WITHDRAW" || type.includes("WITHDRAW"),
  };
}

function cleanParams(
  params: Record<string, string | number | undefined>,
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === "ALL") continue;
    out[k] = v;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

/** GET /wallet/admin/all */
export async function fetchAdminWallets(
  filters: AdminWalletsFilters = {},
): Promise<PaginatedResult<AdminWalletItem>> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const { data } = await apiClient.get("/wallet/admin/all", {
    params: cleanParams({
      page,
      limit,
      order: filters.order ?? "desc",
      userId: filters.userId,
    }),
  });

  const root = (data ?? {}) as Record<string, unknown>;
  let items = extractList(root)
    .map(mapWallet)
    .filter((x): x is AdminWalletItem => x !== null);

  // Client-side search (swagger only has userId filter)
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter((w) => {
      const hay =
        `${w.userName ?? ""} ${w.userPhone ?? ""} ${w.userEmail ?? ""} ${w.userId}`.toLowerCase();
      return hay.includes(q);
    });
  }

  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /wallet/admin/transactions */
export async function fetchAdminTransactions(
  filters: AdminTransactionsFilters = {},
): Promise<PaginatedResult<AdminWalletTransaction>> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const { data } = await apiClient.get("/wallet/admin/transactions", {
    params: cleanParams({
      page,
      limit,
      order: filters.order ?? "desc",
      type: filters.type,
      status: filters.status,
      trackingCode: filters.trackingCode,
      userId: filters.userId,
    }),
  });

  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(root)
    .map(mapTx)
    .filter((x): x is AdminWalletTransaction => x !== null);

  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /wallet/profile/{id} — detail optional for drawer */
export async function fetchAdminWalletByUserId(
  userId: string,
): Promise<AdminWalletDetail> {
  if (!userId?.trim()) throw new Error("شناسه کاربر نامعتبر است");
  const { data } = await apiClient.get(
    `/wallet/profile/${encodeURIComponent(userId)}`,
  );
  const mapped = mapWallet(data);
  if (!mapped) throw new Error("پاسخ کیف پول نامعتبر است");
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    ...mapped,
    bankAccounts: Array.isArray(r.bankAccounts) ? r.bankAccounts : [],
  };
}

/* -------------------------------------------------------------------------- */
/* Mutations — no body per swagger                                            */
/* -------------------------------------------------------------------------- */

/** PUT /wallet/admin/transactions/{id}/complete */
export async function completeTransaction(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه تراکنش نامعتبر است");
  await apiClient.put(
    `/wallet/admin/transactions/${encodeURIComponent(id)}/complete`,
  );
}

/** PUT /wallet/admin/transactions/{id}/fail */
export async function failTransaction(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه تراکنش نامعتبر است");
  await apiClient.put(
    `/wallet/admin/transactions/${encodeURIComponent(id)}/fail`,
  );
}

/** PUT /wallet/admin/withdraw/{id}/approve */
export async function approveWithdraw(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه برداشت نامعتبر است");
  await apiClient.put(
    `/wallet/admin/withdraw/${encodeURIComponent(id)}/approve`,
  );
}

/** PUT /wallet/admin/withdraw/{id}/reject */
export async function rejectWithdraw(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه برداشت نامعتبر است");
  await apiClient.put(
    `/wallet/admin/withdraw/${encodeURIComponent(id)}/reject`,
  );
}

/** DELETE /wallet/admin/transactions/{id} */
export async function deleteTransaction(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه تراکنش نامعتبر است");
  await apiClient.delete(
    `/wallet/admin/transactions/${encodeURIComponent(id)}`,
  );
}
