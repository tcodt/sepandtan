import { apiClient } from "@/lib/api/client";

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "workoutPlans",
    "dietPlans",
    "plans",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

function isPublished(raw: unknown): boolean {
  if (raw == null || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;
  return r.isPublished === true || r.isPublished === "true";
}

/** GET /workout/plan/my + GET /diet/plan/my — counts only */
export async function fetchCoachTemplatePlanStats(): Promise<{
  draft: number;
  published: number;
}> {
  const [workoutRes, dietRes] = await Promise.allSettled([
    apiClient.get("/workout/plan/my", { params: { limit: 50 } }),
    apiClient.get("/diet/plan/my", { params: { limit: 50 } }),
  ]);

  const items: unknown[] = [];
  if (workoutRes.status === "fulfilled") {
    items.push(...extractList(workoutRes.value.data));
  }
  if (dietRes.status === "fulfilled") {
    items.push(...extractList(dietRes.value.data));
  }

  let published = 0;
  let draft = 0;
  for (const item of items) {
    if (isPublished(item)) published += 1;
    else draft += 1;
  }
  return { draft, published };
}
