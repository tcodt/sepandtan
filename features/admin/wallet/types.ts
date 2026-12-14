export type Wallet = {
  id: string;
  userId: string;
  balance: number;
  pendingBalance: number;
  withdrawBalance: number;
  frozenBalance: number;
  isPlatform: boolean;
  bankAccountId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WalletTransaction = {
  id: string;
  walletId: string;
  type: string;
  status: string;
  amount: number;
  description: string | null;
  createdAt: string;
};

export type WalletTransactionsResponse = {
  items: WalletTransaction[];
  pagination: {
    total: number;
    page: number;
    limit: number;
  };
};

export type WalletTxFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  type?: string;
  status?: string;
};
