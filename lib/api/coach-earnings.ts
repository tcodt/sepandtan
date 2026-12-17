/**
 * Coach earnings fake layer removed.
 *
 * Production UI uses features/admin/wallet (GET /wallet/my, transactions, withdraw).
 * Do not import lib/data/coach-earnings.
 */

export type DeprecatedCoachEarnings = never;

export async function getCoachSales(_coachId: string): Promise<never[]> {
  void _coachId;
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      "[coach-earnings] removed — use wallet transactions (/wallet/my)",
    );
  }
  return [];
}

export async function getCoachEarningsSummaryById(
  _coachId: string,
): Promise<null> {
  void _coachId;
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      "[coach-earnings] removed — use useMyWallet() from features/admin/wallet",
    );
  }
  return null;
}
