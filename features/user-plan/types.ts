/** Aligned with swagger CurrentUserPlanEntity / UserPlanListItemEntity */

export type UserPlanStatus = "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type UserPlanType = "WORKOUT" | "DIET" | "ALL";
export type UserPlanSource = "COACH" | "SITE" | "AI";

export type UserPlanCoachRef = {
  id: string;
  name: string;
  slug?: string | null;
};

export type UserPlanUserRef = {
  id: string;
  name: string;
  avatar: string | null;
};

export type CurrentUserPlan = {
  id: string;
  title: string;
  status: UserPlanStatus;
  type: UserPlanType;
  source: UserPlanSource | null;
  startDate: string | null;
  endDate: string | null;
  activatedAt: string | null;
  coach: UserPlanCoachRef | null;
  hasWorkout: boolean;
  hasDiet: boolean;
  currentWeek: number | null;
  isStarted: boolean;
  isExpired: boolean;
};

export type UserPlanListItem = {
  id: string;
  title: string;
  status: UserPlanStatus;
  type: UserPlanType;
  source: UserPlanSource | null;
  startDate: string | null;
  endDate: string | null;
  activatedAt: string | null;
  coach: UserPlanCoachRef | null;
};

/** CoachUserPlanListItemEntity */
export type CoachUserPlanListItem = {
  id: string;
  title: string;
  status: UserPlanStatus;
  type: UserPlanType;
  source: UserPlanSource | null;
  startDate: string | null;
  endDate: string | null;
  activatedAt: string | null;
  requestId: string | null;
  createdAt: string;
  user: UserPlanUserRef;
};

export type CoachUserPlanFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  status?: UserPlanStatus | "ALL";
};

export type CoachUserPlansResponse = {
  data: CoachUserPlanListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

/** CoachUserPlanDetailEntity — snapshots as unknown until builder migrates */
export type CoachUserPlanDetail = {
  id: string;
  title: string;
  status: UserPlanStatus;
  type: UserPlanType;
  startDate: string | null;
  endDate: string | null;
  user: UserPlanUserRef;
  snapshotExercise: unknown | null;
  snapshotDiet: unknown | null;
};

export type ActivateUserPlanInput = {
  startDate?: string;
  endDate?: string;
};

/** PATCH /user-plan/coach/{id}/dates — UpdatePlanDatesDto */
export type UpdateUserPlanDatesInput = {
  startDate?: string;
  endDate?: string;
};
