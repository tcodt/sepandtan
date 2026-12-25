import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { DISCOUNT_JOB, DISCOUNT_QUEUE, DISCOUNT_RECONCILE_EVERY_MS, DISCOUNT_RECONCILE_ID } from './discount.constants.js';

const JOB_OPTS = {
  removeOnComplete: true,
  removeOnFail: { age: 24 * 60 * 60, count: 1000 },
};

@Injectable()
export class DiscountQueueService implements OnModuleInit {
  private readonly logger = new Logger(DiscountQueueService.name);

  constructor(@InjectQueue(DISCOUNT_QUEUE) private readonly queue: Queue) { }

  async onModuleInit() {
    try {
      await this.queue.waitUntilReady();
      // idempotent: با چند instance هم فقط یک scheduler. شبکه‌ی ایمنی در برابر jobهای از دست رفته (flush شدن Redis و ...)
      await this.queue.upsertJobScheduler(
        DISCOUNT_RECONCILE_ID,
        { every: DISCOUNT_RECONCILE_EVERY_MS },
        { name: DISCOUNT_JOB.RECONCILE, data: {}, opts: { removeOnComplete: { count: 5 }, removeOnFail: { count: 20 } } },
      );
      this.logger.log('discount-queue ready');
    } catch (err) {
      this.logger.error('discount-queue redis failed', err as Error);
    }
  }

  async scheduleExpire(discountId: string, endDate: Date) {
    const delay = endDate.getTime() - Date.now();
    if (delay <= 0) return;
    await this.queue.add(DISCOUNT_JOB.EXPIRE, { discountId }, { ...JOB_OPTS, delay, jobId: `expire-${discountId}` });
  }

  async scheduleActivate(discountId: string, startDate: Date) {
    const delay = startDate.getTime() - Date.now();
    if (delay <= 0) return;
    await this.queue.add(DISCOUNT_JOB.ACTIVATE, { discountId }, { ...JOB_OPTS, delay, jobId: `activate-${discountId}` });
  }

  async cancelJobs(discountId: string) {
    await Promise.allSettled([this.queue.remove(`activate-${discountId}`), this.queue.remove(`expire-${discountId}`)]);
  }

  async enqueueSyncForProducts(productIds: string[]) {
    const stamp = Date.now();
    for (let i = 0; i < productIds.length; i += 500) {
      await this.queue.add(
        DISCOUNT_JOB.SYNC_PRODUCTS,
        { productIds: productIds.slice(i, i + 500) },
        { ...JOB_OPTS, jobId: `sync-products-${stamp}-${i}` },
      );
    }
  }

  async enqueueImmediateSync(discountId: string) {
    await this.queue.add(DISCOUNT_JOB.SYNC_DISCOUNT, { discountId }, { ...JOB_OPTS, jobId: `sync-${discountId}-${Date.now()}` });
  }
}
