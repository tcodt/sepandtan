/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Compatibility layer over real coach + plan-request APIs.
 * NO db.coaches / delay for catalog & collaboration.
 *
 * REMOVE when UI imports features/coaches and features/plan-request directly.
 */
import type { Coach, CollaborationRequest } from "@/lib/types/coach";
import type { UserProfile } from "@/lib/types/plan";
import {
  fetchCoachBySlug,
  fetchMyCoachProfile,
  fetchPublicCoaches,
  updateCoachProfile,
} from "@/features/coaches/api";
import {
  toLegacyCoach,
  toLegacyCoachFromMy,
} from "@/features/coaches/adapters";
import {
  cancelPlanRequest,
  createPlanRequest,
  deleteMyPlanRequest,
  fetchMyPlanRequests,
} from "@/features/plan-request/api";
import type { PlanRequest } from "@/features/plan-request/types";
import { mapProfileResponseToUser } from "@/lib/api/mappers/user";

function mapStatus(
  status: PlanRequest["status"],
): CollaborationRequest["status"] {
  switch (status) {
    case "ACCEPTED":
    case "PAID":
    case "DELIVERED":
      return "accepted";
    case "REJECTED":
      return "rejected";
    case "CANCELLED":
      return "cancelled";
    case "PENDING":
    default:
      return "pending";
  }
}

function toCollaborationRequest(req: PlanRequest): CollaborationRequest {
  return {
    id: req.id,
    userId: req.userId ?? "",
    coachId: req.coachId,
    goal: "",
    message: req.note ?? "",
    status: mapStatus(req.status),
    createdAt: req.createdAt,
    respondedAt: req.updatedAt,
    rejectionReason: req.rejectionReason,
  };
}

/** Public catalog — GET /catalog/coach */
export async function getCoaches(): Promise<Coach[]> {
  const list = await fetchPublicCoaches({ limit: 50 });
  return list.map((c) => toLegacyCoach(c));
}

/** Detail by id or slug — GET /catalog/coach/{slug} */
export async function getCoachById(id: string): Promise<Coach> {
  const detail = await fetchCoachBySlug(id);
  return toLegacyCoach(detail);
}

/** Current user's coach profile — GET /coach/my */
export async function getCoachByUserId(userId: string): Promise<Coach | null> {
  const profile = await fetchMyCoachProfile();
  if (!profile) return null;
  return toLegacyCoachFromMy(profile, userId);
}

/**
 * @deprecated Sync db is gone. Returns null.
 * Migrate callers to async getCoachByUserId / useMyCoachProfile.
 */
export function getCoachByUserIdSync(_userId: string): Coach | null {
  return null;
}

/**
 * @deprecated Sync db is gone. Returns null.
 * Migrate callers to getCoachById / getCoachNameById (async).
 */
export function getCoachNameByIdSync(
  _coachId: string | null | undefined,
): string | null {
  return null;
}

export async function getCoachNameById(
  coachId: string | null | undefined,
): Promise<string | null> {
  if (!coachId) return null;
  try {
    const coach = await getCoachById(coachId);
    return coach.name ?? null;
  } catch {
    return null;
  }
}

/** POST /plan-request */
export async function createCollaborationRequest(input: {
  userId: string;
  coachId: string;
  goal: string;
  message: string;
}): Promise<CollaborationRequest> {
  void input.userId;
  const created = await createPlanRequest({
    coachId: input.coachId,
    note: [input.goal, input.message].filter(Boolean).join("\n"),
  });
  return toCollaborationRequest(created);
}

/** GET /plan-request/my */
export async function getMyCollaborationRequests(
  userId: string,
): Promise<CollaborationRequest[]> {
  void userId;
  const list = await fetchMyPlanRequests();
  return list.map(toCollaborationRequest);
}

/** PATCH /plan-request/{id}/cancel */
export async function cancelCollaborationRequest(
  id: string,
): Promise<CollaborationRequest> {
  const updated = await cancelPlanRequest(id);
  return toCollaborationRequest(updated);
}

/** DELETE /plan-request/my/{requestId} */
export async function deleteCollaborationRequest(id: string): Promise<void> {
  await deleteMyPlanRequest(id);
}
