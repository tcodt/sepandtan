export type AdminShippingMethod = {
  id: string;
  name: string;
  isActive: boolean;
  /** Only one free method allowed system-wide per swagger note */
  isFreeMethod: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UpsertShippingMethodInput = {
  name: string;
  isActive?: boolean;
  isFreeMethod?: boolean;
};

/** Store-scoped shipping method — GET/POST /shipping/store */
export type AdminStoreShippingMethod = {
  id: string;
  description: string | null;
  phrase: string | null;
  isActive: boolean;
  minDays: number | null;
  maxDays: number | null;
  defaultPrice: number | null;
  storeId: string | null;
  shippingMethodId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UpsertStoreShippingInput = {
  description: string;
  isActive?: boolean;
  phrase?: string | null;
  minDays?: number | null;
  maxDays?: number | null;
  defaultPrice?: number | null;
  shippingMethodId?: string | null;
};

/** Province rate under a store method — POST/PUT/DELETE /shipping/rate */
export type AdminShippingRate = {
  id: string;
  price: number;
  deliveryMaxDays: number;
  provinceId: string | null;
  provinceName: string | null;
  storeShippingMethodId: string | null;
  createdAt: string;
};

export type UpsertShippingRateInput = {
  price: number;
  deliveryMaxDays: number;
  storeShippingMethodId?: string | null;
  provinceId?: string | null;
};
