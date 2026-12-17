/**
 * Compatibility shims — NO in-memory db.
 *
 * Real paths:
 *  - Template plans → features/coach/plans
 *  - User plans / snapshot / activate → features/user-plan
 *  - Plan requests → features/coach/plan-requests | features/plan-request
 *
 * Call sites still importing this module should migrate; remaining exports
 * either proxy real APIs or throw a clear migration error.
 */

import type { ClientRelation } from "@/lib/types/client-relation";
import { fetchCoachPlanRequests } from "@/features/plan-request/api";
import {
  fetchMyTemplatePlans,
  togglePublishTemplatePlan,
  deleteTemplatePlan,
} from "@/features/coach/plans/api";
import type { PlanKind } from "@/features/coach/plans/types";

const MIGRATION =
  "این مسیر فیک حذف شده است. از features/coach/plans و features/user-plan استفاده کنید.";

/** Derived from accepted plan-requests (real API) until a client-relation API exists */
export async function getClientRelationsForCoach(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _coachId: string,
): Promise<ClientRelation[]> {
  const list = await fetchCoachPlanRequests();
  const now = new Date().toISOString();

  return list
    .filter((r) => ["ACCEPTED", "PAID", "DELIVERED"].includes(r.status))
    .map((r) => ({
      id: `cr-${r.id}`,
      coachId: r.coachId,
      clientId: r.userId ?? "",
      status: "active" as const,
      collaborationRequestId: r.id,
      startedAt: r.updatedAt ?? r.createdAt ?? now,
      endedAt: null,
      createdAt: r.createdAt || now,
    }));
}

/** @deprecated Use fetchMyTemplatePlans from features/coach/plans */
export async function getCoachPlans(_coachId?: string) {
  void _coachId;
  return fetchMyTemplatePlans({ kind: "all", limit: 50 });
}

/** @deprecated Use togglePublishTemplatePlan */
export async function publishCoachPlan(id: string, kind: PlanKind = "workout") {
  return togglePublishTemplatePlan(id, kind);
}

/** @deprecated Use deleteTemplatePlan */
export async function deleteCoachPlan(
  id: string,
  kind: PlanKind = "workout",
): Promise<void> {
  await deleteTemplatePlan(id, kind);
}

/** Removed — use features/coach/plans create + structure APIs */
export async function createCoachPlanDraft(): Promise<never> {
  throw new Error(MIGRATION);
}

/** Removed — use fetchMyTemplatePlanById */
export async function getCoachPlanById(): Promise<never> {
  throw new Error(MIGRATION);
}

/** Removed — use updateWorkoutPlan / updateDietPlan */
export async function updateCoachPlan(): Promise<never> {
  throw new Error(MIGRATION);
}

/** Removed — use updateWorkoutPlan / updateDietPlan */
export async function updateCoachPlanDraft(): Promise<never> {
  throw new Error(MIGRATION);
}

/**
 * Removed local assign.
 * Flow: from-request → snapshot → activate (features/user-plan)
 */
export async function assignPlanToClient(): Promise<never> {
  throw new Error(
    "اختصاص محلی حذف شد. از اسنپ‌شات قالب و فعال‌سازی برنامه کاربر استفاده کنید.",
  );
}

/** @deprecated Same as assignPlanToClient */
export async function activateCoachPlanForUser(): Promise<never> {
  throw new Error(
    "فعال‌سازی محلی حذف شد. از POST /user-plan/coach/{id}/activate استفاده کنید.",
  );
}
