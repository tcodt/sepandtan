export type ProvinceItem = { id: string; name: string };
export type CityItem = { id: string; name: string; provinceId: string };

export type SpecialtySelectorItem = {
  id: string;
  title: string;
  slug: string;
};

/** فیلدهای مجاز کاربر برای POST /user/coach */
export type CreateCoachPayload = {
  title?: string;
  /** می‌تواند فارسی باشد — مطابق نمونه swagger */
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
  specialtyIds?: string[];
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
  success?: boolean;
  id?: string;
  status?: string;
  [key: string]: unknown;
};
