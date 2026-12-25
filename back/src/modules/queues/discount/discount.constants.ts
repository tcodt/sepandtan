export const DISCOUNT_QUEUE = 'discount-queue';
export const DISCOUNT_RECONCILE_ID = 'discount-reconcile-scheduler';
export const DISCOUNT_RECONCILE_EVERY_MS = 10 * 60_000;

export const DISCOUNT_JOB = {
  EXPIRE: 'expire-discount',
  ACTIVATE: 'activate-discount',
  SYNC_DISCOUNT: 'sync-discount',
  SYNC_PRODUCTS: 'sync-products',
  RECONCILE: 'reconcile-discounts',
} as const;
