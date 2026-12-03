export type DiscountValueType = "PERCENTAGE" | "FIXED";

export type DiscountStatus =
  | "PLATFORM"
  | "STORE"
  | "COMMISSION"
  | "PRODUCT"
  | "COACH"
  | "PLAN"
  | "ALL"
  | string;

export type AdminDiscount = {
  id: string;
  code: string;
  description: string | null;
  type: DiscountValueType | string;
  value: string;
  maxDiscount: string;
  minOrderAmount: string;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  isActive: boolean;
  status: DiscountStatus;
  userId: string | null;
  ownerName: string | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminDiscountsFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  code?: string;
  type?: DiscountValueType | "ALL";
  isActive?: boolean | "ALL";
  status?: DiscountStatus;
  userId?: string;
};

export type AdminDiscountsResponse = {
  data: AdminDiscount[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

/** Body for POST /discounts and PATCH /discounts/{discountId} */
export type UpsertDiscountInput = {
  code: string;
  type: DiscountValueType;
  value: number;
  startsAt: string;
  endsAt: string;
  status: Exclude<DiscountStatus, "ALL">;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  description?: string;
  isActive?: boolean;
  storeId?: string[];
};
