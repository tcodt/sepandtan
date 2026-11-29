import type { UserProfile, Plan } from "@/lib/types/plan";
import type { ClientRelation } from "@/lib/types/client-relation";

import { users as seedUsers } from "@/lib/data/users";
import { plans as seedPlans } from "@/lib/data/plans";
import { clientRelations as seedClientRelations } from "@/lib/data/client-relations";

export const db = {
  users: seedUsers.map((u) => ({ ...u })) as UserProfile[],
  plans: seedPlans.map((p) => ({
    ...p,
    days: p.days.map((d) => ({
      ...d,
      exercises: [...d.exercises],
      meals: [...d.meals],
    })),
  })) as Plan[],
  clientRelations: seedClientRelations.map((r) => ({
    ...r,
  })) as ClientRelation[],

  /** legacy — coach panel هنوز ممکن است بخواند */
  coaches: [] as Array<Record<string, unknown>>,

  /** legacy logs — features/logs واقعی جداست */
  workoutLogs: [] as Array<Record<string, unknown>>,
  nutritionLogs: [] as Array<Record<string, unknown>>,
  weightLogs: [] as Array<Record<string, unknown>>,
};
