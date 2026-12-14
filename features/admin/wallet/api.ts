import { apiClient } from "@/lib/api/client";
import type {
  Wallet,
  WalletTransaction,
  WalletTransactionsResponse,
  WalletTxFilters,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function asMoney(v: unknown): number {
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

function mapWallet(raw: unknown): Wallet | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    userId: asString(r.userId) || "",
    balance: asMoney(r.balance),
    pendingBalance: asMoney(r.pendingBalance),
    withdrawBalance: asMoney(r.withdrawBalance),
    frozenBalance: asMoney(r.frozenBalance),
    isPlatform: r.isPlatform === true,
    bankAccountId: asId(r.bankAccountId),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function mapTx(raw: unknown): WalletTransaction | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    walletId: asString(r.walletId) || "",
    type: asString(r.type) || "",
    status: asString(r.status) || "",
    amount: asMoney(r.amount),
    description: asString(r.description) ?? asString(r.note),
    createdAt: asString(r.createdAt) || "",
  };
}

/** GET /wallet/my */
export async function fetchMyWallet(): Promise<Wallet | null> {
  try {
    const { data } = await apiClient.get("/wallet/my");
    const root = (data ?? {}) as Record<string, unknown>;
    return mapWallet(root.wallet ?? root.data ?? data);
  } catch (e: unknown) {
    const status = (e as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw e;
  }
}

/** POST /wallet/my — create if missing */
export async function createMyWallet(): Promise<Wallet> {
  const { data } = await apiClient.post("/wallet/my");
  const mapped = mapWallet(
    (data as Record<string, unknown>)?.wallet ??
      (data as Record<string, unknown>)?.data ??
      data,
  );
  if (!mapped) throw new Error("ساخت کیف پول ناموفق بود");
  return mapped;
}

/**
 * GET /wallet/my/transactions/{walletId}
 */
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
    items: list.map(mapTx).filter((x): x is WalletTransaction => x !== null),
    pagination: { total, page, limit },
  };
}

/** POST /wallet/withdraw — body { amount: string } */
export async function requestWithdraw(amount: number): Promise<void> {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("مبلغ برداشت نامعتبر است");
  }
  await apiClient.post("/wallet/withdraw", {
    amount: String(Math.round(amount)),
  });
}
