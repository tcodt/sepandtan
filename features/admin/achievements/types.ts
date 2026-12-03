export type AchievementType =
  | "MEDAL"
  | "TROPHY"
  | "TITLE"
  | "AWARD"
  | "RECORD"
  | "OTHER";

export type AchievementScope =
  | "LOCAL"
  | "NATIONAL"
  | "INTERNATIONAL"
  | "ACADEMIC"
  | "OTHER";

export type AdminAchievement = {
  id: string;
  coachId: string;
  title: string;
  type: AchievementType | string;
  scope: AchievementScope | string;
  issuer: string | null;
  place: number | null;
  eventName: string | null;
  description: string | null;
  documentUrl: string | null;
  isVerified: boolean;
  /** ISO date or year string from backend */
  year: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  coachName: string | null;
};

export type AdminAchievementsFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  /** swagger: isVerified boolean — map from filter UI */
  isVerified?: boolean;
  coachId?: string;
  /** client-side only */
  verified?: "ALL" | "VERIFIED" | "UNVERIFIED";
  search?: string;
};

export type AdminAchievementsResponse = {
  data: AdminAchievement[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};
