export type CoachStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "DELETED";

/** Full swagger CreateCoachDto (wire body). */
export type CreateCoachDto = {
  userId?: string;
  nationalId?: string;
  cityId?: string;
  provinceId?: string;
  addressId?: string;
  slug?: string;
  title?: string;
  banner?: string[];
  headline?: string;
  bio?: string;
  instagram?: string;
  commissionRate?: number;
  maxClients?: number;
  isAcceptingClients?: boolean;
  status?: CoachStatus;
  rejectionReason?: string | null;
  experienceYears?: string;
};

/** User apply — POST /user/coach (nationalId + title required in UI). */
export type UserCoachApplyInput = {
  nationalId: string;
  title: string;
  slug?: string;
  headline?: string;
  bio?: string;
  instagram?: string;
  provinceId?: string;
  cityId?: string;
  addressId?: string;
  banner?: string[];
  maxClients?: number;
  isAcceptingClients?: boolean;
  experienceYears?: string;
};

/**
 * Admin create — POST /coach/create
 * Do NOT extend UserCoachApplyInput (that makes nationalId required).
 */
export type AdminCreateCoachInput = {
  userId: string;
  title: string;
  nationalId?: string;
  slug?: string;
  headline?: string;
  bio?: string;
  instagram?: string;
  provinceId?: string;
  cityId?: string;
  addressId?: string;
  banner?: string[];
  maxClients?: number;
  isAcceptingClients?: boolean;
  experienceYears?: string;
  commissionRate?: number;
  status?: CoachStatus;
  rejectionReason?: string | null;
};
