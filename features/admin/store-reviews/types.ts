export type StoreReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | string;

export type AdminStoreReview = {
  id: string;
  storeId: string;
  storeSlug: string | null;
  storeName: string | null;
  userName: string | null;
  body: string;
  rating: number;
  productQuality: number;
  status: StoreReviewStatus;
  verifiedPurchase: boolean;
  productName: string | null;
  answerReview: string | null;
  answerAt: string | null;
  createdAt: string;
};

export type AdminStoreReviewFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  /** swagger uses "All" for unfiltered */
  status?: "PENDING" | "APPROVED" | "REJECTED" | "ALL";
  storeId?: string;
  verifiedPurchase?: boolean;
};

export type AdminStoreReviewsResponse = {
  data: AdminStoreReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};
