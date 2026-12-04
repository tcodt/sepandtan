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
