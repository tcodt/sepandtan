export type CertificationType =
  | "ACADEMIC"
  | "PROFESSIONAL"
  | "FEDERATION"
  | "WORKSHOP"
  | "OTHER";

export type AdminCertification = {
  id: string;
  title: string;
  type: CertificationType | string;
  field: string | null;
  level: string | null;
  issuer: string | null;
  documentUrl: string | null;
  expiresAt: string | null;
  isPrimary: boolean;
  isVerified: boolean;
  coachId: string | null;
  coachName: string | null;
  createdAt: string;
};

export type AdminCertificationsFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  /** فیلتر سمت کلاینت */
  verified?: "ALL" | "VERIFIED" | "UNVERIFIED";
  search?: string;
};

export type AdminCertificationsResponse = {
  data: AdminCertification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};
