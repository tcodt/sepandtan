export const COUNTERS_QUEUE = 'counters-queue';
export const COUNTERS_FLUSH_JOB = 'counters-flush';
export const COUNTERS_SCHEDULER_ID = 'counters-flush-scheduler';

/** فاصله flush: یک UPDATE تجمعی در دقیقه، مستقل از ترافیک */
export const COUNTERS_FLUSH_EVERY_MS = 120 * 60_000; // 120 دقیقه
export const COUNTERS_FLUSH_BATCH = 500;

/** سقف تعداد فیلد pending (جلوگیری از باد کردن حافظه با ID جعلی) */
export const COUNTERS_MAX_PENDING_FIELDS = 50_000;

export const COUNTERS_LOCK_KEY = 'cnt:lock:flush';
export const COUNTERS_LOCK_TTL_MS = 10 * 60_000;

export interface CounterConfig {
  pending: string;       // hash: id → تعداد
  flushing: string;      // snapshot در حال پردازش
  dedupePrefix: string;
  dedupeTtlSec: number;
}

export const PRODUCT_VIEWS: CounterConfig = {
  pending: 'cnt:product:views',
  flushing: 'cnt:product:views:flushing',
  dedupePrefix: 'dd:pv',
  dedupeTtlSec: 30 * 60,
};

export const BANNER_CLICKS: CounterConfig = {
  pending: 'cnt:banner:clicks',
  flushing: 'cnt:banner:clicks:flushing',
  dedupePrefix: 'dd:bc',
  dedupeTtlSec: 30,
};