import { apiClient } from "@/lib/api/client";
import type {
  Wallet,
  WalletTransaction,
  WalletTransactionsResponse,
  WalletTxFilters,
  AdminTransactionsFilters,
  AdminWalletDetail,
  AdminWalletItem,
  AdminWalletsFilters,
  AdminWalletTransaction,
  PaginatedResult,
} from "./types";

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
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

function asMoneyNumber(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v.replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function asId(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "object" && !Array.isArray(v)) {
    return asString((v as Record<string, unknown>).id);
  }
  return null;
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

function cleanParams(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* User wallet (coach financial / my wallet)                                  */
/* -------------------------------------------------------------------------- */

function mapUserWallet(raw: unknown): Wallet | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    userId: asString(r.userId) || "",
    balance: asMoneyNumber(r.balance),
    pendingBalance: asMoneyNumber(r.pendingBalance),
    withdrawBalance: asMoneyNumber(r.withdrawBalance),
    frozenBalance: asMoneyNumber(r.frozenBalance),
    isPlatform: r.isPlatform === true,
    bankAccountId: asId(r.bankAccountId),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function mapUserTx(raw: unknown): WalletTransaction | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    walletId: asString(r.walletId) || "",
    type: asString(r.type) || "",
    status: asString(r.status) || "",
    amount: asMoneyNumber(r.amount),
    description: asString(r.description) ?? asString(r.note),
    createdAt: asString(r.createdAt) || "",
  };
}

/** GET /wallet/my */
export async function fetchMyWallet(): Promise<Wallet | null> {
  try {
    const { data } = await apiClient.get("/wallet/my");
    const root = (data ?? {}) as Record<string, unknown>;
    return mapUserWallet(root.wallet ?? root.data ?? data);
  } catch (e: unknown) {
    const status = (e as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw e;
  }
}

/** POST /wallet/my */
export async function createMyWallet(): Promise<Wallet> {
  const { data } = await apiClient.post("/wallet/my");
  const mapped = mapUserWallet(
    (data as Record<string, unknown>)?.wallet ??
      (data as Record<string, unknown>)?.data ??
      data,
  );
  if (!mapped) throw new Error("ساخت کیف پول ناموفق بود");
  return mapped;
}

/** GET /wallet/my/transactions/{walletId} */
export async function fetchMyWalletTransactions(
  walletId: string,
  filters: WalletTxFilters = {},
): Promise<WalletTransactionsResponse> {
  if (!walletId.trim()) {
    return { items: [], pagination: { total: 0, page: 1, limit: 20 } };
  }
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const { data } = await apiClient.get(
    `/wallet/my/transactions/${encodeURIComponent(walletId)}`,
    {
      params: {
        page,
        limit,
        order: filters.order ?? "desc",
        type: filters.type || undefined,
        status: filters.status || undefined,
      },
    },
  );
  const root = (data ?? {}) as Record<string, unknown>;
  const list = Array.isArray(root.transactions)
    ? root.transactions
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(data)
        ? (data as unknown[])
        : [];
  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = typeof pag.total === "number" ? pag.total : list.length;

  return {
    items: list
      .map(mapUserTx)
      .filter((x): x is WalletTransaction => x !== null),
    pagination: { total, page, limit },
  };
}

/** POST /wallet/withdraw */
export async function requestWithdraw(amount: number): Promise<void> {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("مبلغ برداشت نامعتبر است");
  }
  await apiClient.post("/wallet/withdraw", {
    amount: String(Math.round(amount)),
  });
}

/* -------------------------------------------------------------------------- */
/* Admin wallet                                                               */
/* -------------------------------------------------------------------------- */

function mapUserSub(raw: unknown): {
  userId: string;
  userName: string | null;
  userPhone: string | null;
  userEmail: string | null;
} {
  const empty = {
    userId: "",
    userName: null as string | null,
    userPhone: null as string | null,
    userEmail: null as string | null,
  };
  if (!raw || typeof raw !== "object") return empty;
  const u = raw as Record<string, unknown>;
  const first = asString(u.firstName);
  const last = asString(u.lastName);
  const combined = [first, last].filter(Boolean).join(" ").trim();
  return {
    userId: asString(u.id) || "",
    userName: asString(u.name) || combined || null,
    userPhone: asString(u.phone) ?? asString(u.mobile),
    userEmail: asString(u.email),
  };
}

function mapAdminWallet(raw: unknown): AdminWalletItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const user = mapUserSub(r.user);
  const userId = asString(r.userId) || user.userId || asString(r.ownerId) || "";
  return {
    id,
    userId,
    userName: user.userName || asString(r.userName) || asString(r.name) || null,
    userPhone: user.userPhone || asString(r.userPhone) || null,
    userEmail: user.userEmail || asString(r.userEmail) || null,
    balance: money(r.balance),
    pendingBalance: money(r.pendingBalance),
    withdrawBalance: money(r.withdrawBalance),
    frozenBalance: money(r.frozenBalance),
    isPlatform: r.isPlatform === true,
    bankAccountId: asId(r.bankAccountId),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function mapAdminTx(raw: unknown): AdminWalletTransaction | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const type = (asString(r.type) || "") as AdminWalletTransaction["type"];
  const user = mapUserSub(r.user);
  return {
    id,
    userId: asString(r.userId) || user.userId || null,
    userName: user.userName || asString(r.userName) || null,
    type,
    status: (asString(r.status) || "") as AdminWalletTransaction["status"],
    amount: money(r.amount),
    trackingCode: asString(r.trackingCode) ?? asString(r.trackId),
    description: asString(r.description) ?? asString(r.note),
    createdAt: asString(r.createdAt) || "",
    isWithdraw: String(type).toUpperCase() === "WITHDRAW",
  };
}

/** GET /wallet/admin/all — only page/limit/order/userId (swagger) */
export async function fetchAdminWallets(
  filters: AdminWalletsFilters = {},
): Promise<PaginatedResult<AdminWalletItem>> {
  const page = Math.max(1, Number(filters.page) || 1);
  // backend 500 sometimes with large limit; keep a safe default
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
  const order = filters.order === "asc" ? "asc" : "desc";

  // Only UUID-like userId goes to server; free-text search is client-side
  const rawUser = (filters.userId ?? filters.search ?? "").trim();
  const looksLikeId =
    rawUser.length >= 8 &&
    /^[0-9a-fA-F-]{8,}$/.test(rawUser) &&
    !rawUser.includes(" ");

  const { data } = await apiClient.get("/wallet/admin/all", {
    params: cleanParams({
      page,
      limit,
      order,
      userId: looksLikeId ? rawUser : undefined,
    }),
  });

  const root = (data ?? {}) as Record<string, unknown>;
  let items = extractList(root)
    .map(mapAdminWallet)
    .filter((x): x is AdminWalletItem => x !== null);

  const q = (filters.search ?? filters.userId ?? "").trim().toLowerCase();
  if (q && !looksLikeId) {
    items = items.filter((w) => {
      const hay = [w.userName, w.userPhone, w.userEmail, w.userId]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /wallet/admin/transactions */
export async function fetchAdminTransactions(
  filters: AdminTransactionsFilters = {},
): Promise<PaginatedResult<AdminWalletTransaction>> {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
  const order = filters.order === "asc" ? "asc" : "desc";

  const { data } = await apiClient.get("/wallet/admin/transactions", {
    params: cleanParams({
      page,
      limit,
      order,
      type: filters.type,
      status: filters.status,
      trackingCode: filters.trackingCode?.trim() || undefined,
      userId: filters.userId?.trim() || undefined,
    }),
  });

  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(root)
    .map(mapAdminTx)
    .filter((x): x is AdminWalletTransaction => x !== null);

  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /wallet/profile/{id} */
export async function fetchAdminWalletByUserId(
  userId: string,
): Promise<AdminWalletDetail> {
  if (!userId?.trim()) throw new Error("شناسه کاربر نامعتبر است");
  const { data } = await apiClient.get(
    `/wallet/profile/${encodeURIComponent(userId)}`,
  );
  const mapped = mapAdminWallet(data);
  if (!mapped) throw new Error("پاسخ کیف پول نامعتبر است");
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    ...mapped,
    bankAccounts: Array.isArray(r.bankAccounts) ? r.bankAccounts : [],
  };
}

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
