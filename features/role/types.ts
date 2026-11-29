export type ProvinceItem = { id: string; name: string };
export type CityItem = { id: string; name: string; provinceId: string };

/** فقط فیلدهای CreateCoachDto */
export type CreateCoachPayload = {
  title: string;
  slug?: string;
  headline?: string;
  bio?: string;
  experienceYears?: string;
  instagram?: string;
  maxClients?: number;
  isAcceptingClients?: boolean;
  nationalId?: string;
  provinceId?: string;
  cityId?: string;
  addressId?: string;
  banner?: string[];
  commissionRate?: number;
};

export type CreateStorePayload = {
  name: string;
  slug: string;
  businessType?: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
};

export type RoleRequestResult = {
  id?: string;
  status?: string;
  userId?: string;
  [key: string]: unknown;
};
