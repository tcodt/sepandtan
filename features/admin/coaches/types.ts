export type CoachRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "DELETED";

export type AdminCoachItem = {
  id: string;
  coachId: string;
  userId: string | null;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  accountStatus: string;
  avatarUrl: string | null;
  createdAt: string;
  slug: string | null;
  headline: string | null;
  bio: string | null;
  instagram: string | null;
  experienceYears: string | null;
  maxClients: number | null;
  isAcceptingClients: boolean | null;
  commissionRate: number | null;
  nationalId: string | null;
  banners: string[];
  cityId: string | null;
  provinceId: string | null;
  cityName: string | null;
  provinceName: string | null;
  /** Optional — present when detail endpoint returns it */
  addressId: string | null;
  coachStatus: CoachRequestStatus | null;
  rejectionReason: string | null;
};

export type AdminCoachesFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  status?: CoachRequestStatus | "ALL";
  search?: string;
};

export type AdminCoachesResponse = {
  data: AdminCoachItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

export type UpdateCoachByAdminPayload = {
  status: CoachRequestStatus;
  rejectionReason?: string | null;
};

/** Return of updateCoachByAdmin — used by hooks */
export type UpdateCoachByAdminResult = {
  roleSynced: boolean;
  userId: string | null;
  roleError?: string;
};
