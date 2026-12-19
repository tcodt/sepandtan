/**
 * G3 — Single registry of coach-domain TanStack Query keys
 *
 * Import from here when invalidating across features.
 * Keep leaf keys in feature hooks; this file is the source of truth for prefixes.
 */

export const coachDomainKeys = {
  /** features/coaches — catalog + /coach/my */
  profile: {
    all: ["coaches"] as const,
    my: () => ["coaches", "my"] as const,
    detail: (slug: string) => ["coaches", "detail", slug] as const,
    list: (q = "") => ["coaches", "list", q] as const,
  },

  /** features/coach/plan-requests */
  planRequests: {
    all: ["coach", "plan-requests"] as const,
    list: (filters: unknown) =>
      ["coach", "plan-requests", "list", filters] as const,
    detail: (id: string) => ["coach", "plan-requests", "detail", id] as const,
  },

  /** features/coach/plans — templates */
  templatePlans: {
    all: ["coach", "template-plans"] as const,
    list: (filters: unknown) =>
      ["coach", "template-plans", "list", filters] as const,
    stats: () => ["coach", "template-plan-stats"] as const,
  },

  /** specialty / cert / availability / review / achievement under features/coaches */
  specialty: {
    my: () => ["coach", "specialty", "my"] as const,
  },
  certification: {
    my: () => ["coach", "certification", "my"] as const,
  },
  availability: {
    my: () => ["coach", "availability", "my"] as const,
  },
  review: {
    my: (status: string, page: number, coachId = "") =>
      ["coaches", "review", "my", status, page, coachId] as const,
  },
  achievement: {
    my: () => ["coach", "achievement", "my"] as const,
    catalog: (coachId: string) =>
      ["coaches", "catalog-achievement", coachId] as const,
  },

  /** features/user-plan (coach side) */
  userPlan: {
    coachList: () => ["user-plan", "coach"] as const,
    coachDetail: (id: string) => ["user-plan", "coach", id] as const,
  },
} as const;

/** Invalidate everything coach-panel related after accept/reject/from-request */
export function coachPanelInvalidateRoots() {
  return [
    coachDomainKeys.planRequests.all,
    coachDomainKeys.templatePlans.all,
    coachDomainKeys.userPlan.coachList(),
    coachDomainKeys.profile.all,
  ] as const;
}
