import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { OffersService } from '../../offers/offers.service.js';
import { DISCOUNT_JOB, DISCOUNT_QUEUE } from './discount.constants.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Processor(DISCOUNT_QUEUE, {
  concurrency: 3,
  limiter: { max: 10, duration: 1000 },
})
export class DiscountProcessor extends WorkerHost {
  private readonly logger = new Logger(DiscountProcessor.name);

  constructor(private readonly prisma: PrismaService, private readonly offers: OffersService) {
    super();
  }

  async process(job: Job) {
    switch (job.name) {
      case DISCOUNT_JOB.EXPIRE: {        
        const d = await this.prisma.discountCode.findUnique({ where: { id: job.data.discountId }, select: { status: true } });
        if (!d) return { skipped: true };
        await this.prisma.discountCode.update({ where: { id: job.data.discountId }, data: { isActive: false } });
        if (d.status === 'PRODUCT') await this.offers.syncDiscount(job.data.discountId);
        return { ok: true };
      }
      // شروع تخفیف: isActive را دست نمی‌زنیم (ممکن است ادمین دستی خاموشش کرده باشد)؛ فقط قیمت‌ها دوباره حساب می‌شوند
      case DISCOUNT_JOB.ACTIVATE:
      case DISCOUNT_JOB.SYNC_DISCOUNT: {
        const d = await this.prisma.discountCode.findUnique({ where: { id: job.data.discountId }, select: { status: true } });
        if (!d) return { skipped: true };
        if (d.status === 'PRODUCT') await this.offers.syncDiscount(job.data.discountId);
        return { ok: true };
      }
      case DISCOUNT_JOB.SYNC_PRODUCTS: {
        await this.offers.recomputeInChunks(job.data.productIds ?? []);
        return { ok: true };
      }
      case DISCOUNT_JOB.RECONCILE: {
        const fixed = await this.offers.reconcileAll();
        if (fixed) this.logger.warn(`reconcile fixed ${fixed} products`);
        return { fixed };
      }
      default:        this.logger.warn(`Unknown job name received: ${job.name}`);
        return { skipped: true };
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, err: Error) {
    this.logger.error(`Job ${job?.id} (${job?.name}) failed: ${err.message}`);
  }
}
