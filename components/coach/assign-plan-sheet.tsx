"use client";

/**
 * C5 — Replace fake lib/api/coach-plans assign flow.
 *
 * Production contract (swagger):
 * 1) User-plan draft is created via POST /user-plan/coach/from-request/{requestId}
 * 2) Template content is applied via PUT snapshot (ApplySnapshotSheet)
 * 3) Activation via POST /user-plan/coach/{id}/activate
 *
 * This sheet only applies a published template snapshot onto an existing user-plan.
 * It does not invent plans in the browser DB.
 */

import { ApplySnapshotSheet } from "@/components/coach/apply-snapshot-sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Coach user-plan id (required for snapshot APIs) */
  userPlanId: string;
  onSuccess?: () => void;
  /** @deprecated kept for call-site compatibility — ignored */
  clientId?: string;
  /** @deprecated */
  clientRelationId?: string;
  /** @deprecated */
  coachUserId?: string;
};

export function AssignPlanSheet({
  open,
  onClose,
  userPlanId,
  onSuccess,
}: Props) {
  return (
    <ApplySnapshotSheet
      open={open}
      onClose={onClose}
      userPlanId={userPlanId}
      preferredKind="all"
      onSuccess={onSuccess}
    />
  );
}
