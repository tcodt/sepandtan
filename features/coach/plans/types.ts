export type PlanKind = "workout" | "diet";

export type ActivityLevel =
  | "SEDENTARY"
  | "LIGHT"
  | "MODERATE"
  | "ACTIVE"
  | "VERY_ACTIVE";

export type ExperienceLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type PlanGender = "MALE" | "FEMALE" | "BOTH" | "OTHER";

export type TrainingLocation = "HOME" | "GYM" | "BOTH" | "OUTDOOR";

export type PlanSource = "COACH" | "SITE" | "AI";

/** Unified list item for coach UI */
export type CoachTemplatePlan = {
  id: string;
  kind: PlanKind;
  title: string;
  description: string | null;
  coverImage: string[];
  price: number;
  discountPrice: number | null;
  isPublished: boolean;
  durationWeeks: number | null;
  avgRating: number | null;
  countRating: number | null;
  /** Linked diet template when kind === workout */
  dietPlanId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CoachTemplatePlansFilters = {
  kind?: PlanKind | "all";
  published?: "all" | "published" | "draft";
  page?: number;
  limit?: number;
};

export type CreateWorkoutPlanInput = {
  title: string;
  coverImage: string[];
  price: number;
  description?: string;
  discountPrice?: number;
  minAge?: number;
  maxAge?: number;
  note?: string;
  durationWeeks?: number;
  source?: PlanSource;
  trainingGoalId?: string;
  activityLevel?: ActivityLevel;
  experienceLevel?: ExperienceLevel;
  gender?: PlanGender;
  trainingLocation?: TrainingLocation;
  /** Attach existing diet plan (swagger dietPlanId) */
  dietPlanId?: string | null;
};

export type CreateDietPlanInput = {
  title: string;
  coverImage: string[];
  price: number;
  description?: string;
  discountPrice?: number;
  discountExpired?: string;
  trainingGoalId?: string;
  targetCalories?: number;
  targetProteinG?: number;
  targetCarbsG?: number;
  targetFatG?: number;
  minAge?: number;
  maxAge?: number;
  note?: string;
  durationWeeks?: number;
  source?: PlanSource;
  gender?: PlanGender;
};

export type UpdateWorkoutPlanInput = Partial<CreateWorkoutPlanInput>;
export type UpdateDietPlanInput = Partial<CreateDietPlanInput>;
