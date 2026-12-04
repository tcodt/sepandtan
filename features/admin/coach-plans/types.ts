export type PlanSource = "COACH" | "SITE" | "AI" | string;

export type AdminPlanSortBy =
  | "oldest"
  | "newest"
  | "more_price"
  | "low_price"
  | "more_rate"
  | "low_rate";

export type AdminPlanGender = "MALE" | "FEMALE" | "BOTH" | "OTHER";

export type AdminCoachPlanSummary = {
  id: string;
  title: string;
  coverImage: string | null;
  price: number;
  discountPrice: number | null;
  avgRating: number;
  countRating: number;
  isPublished: boolean;
  durationWeeks: number | null;
  trainingDaysPerWeek: number | null;
  coachId: string | null;
  coachName: string | null;
  source: PlanSource | null;
  createdAt: string;
  kind: "workout" | "diet";
};

export type AdminCoachPlansFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  sortBy?: AdminPlanSortBy;
  gender?: AdminPlanGender | "ALL";
  isPublished?: boolean | "ALL";
  title?: string;
  coachId?: string;
  source?: PlanSource | "ALL";
};

export type AdminCoachPlansResponse = {
  data: AdminCoachPlanSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};
