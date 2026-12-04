export type PlanRequestStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PAID"
  | "DELIVERED"
  | "REJECTED"
  | "CANCELLED";

export type CoachRequestClientProfile = {
  name: string | null;
  avatar: string | null;
  phone: string | null;
  gender: string | null;
  birthDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  fitnessLevel: string | null;
  injuries: string | null;
  diseases: string | null;
  allergies: string | null;
  foodRestrictions: string | null;
  goals: string | null;
};

export type CoachPlanRequest = {
  id: string;
  coachId: string;
  userId: string | null;
  status: PlanRequestStatus;
  note: string | null;
  rejectionReason: string | null;
  workoutTemplateId: string | null;
  dietTemplateId: string | null;
  images: string[];
  /** payment deadline after accept */
  payableUntil: string | null;
  createdAt: string;
  updatedAt: string | null;
  clientName: string | null;
  client: CoachRequestClientProfile | null;
};

export type CoachPlanRequestFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  status?: PlanRequestStatus | "ALL";
};

export type CoachPlanRequestsResponse = {
  data: CoachPlanRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

export type RejectPlanRequestInput = {
  /** swagger RejectPlanRequestDto.reason — required */
  reason: string;
};
