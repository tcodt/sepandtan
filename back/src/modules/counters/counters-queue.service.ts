// counters-queue.service.ts
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  COUNTERS_FLUSH_EVERY_MS, COUNTERS_FLUSH_JOB, COUNTERS_QUEUE, COUNTERS_SCHEDULER_ID,
} from './counters.constants.js';

@Injectable()
export class CountersQueueService implements OnModuleInit {
  private readonly logger = new Logger(CountersQueueService.name);
  constructor(@InjectQueue(COUNTERS_QUEUE) private readonly queue: Queue) { }

  async onModuleInit() {
    try {
      await this.queue.waitUntilReady();
      // idempotent: با چند instance هم فقط یک scheduler وجود دارد
      await this.queue.upsertJobScheduler(
        COUNTERS_SCHEDULER_ID,
        { every: COUNTERS_FLUSH_EVERY_MS },
        {
          name: COUNTERS_FLUSH_JOB,
          data: {},
          opts: {
            attempts: 3,
            backoff: { type: 'exponential', delay: 30_000 }, // ۳۰ ثانیه، ۶۰ ثانیه
            removeOnComplete: { count: 5 },
            removeOnFail: { count: 20, age: 7 * 24 * 3600 }, // حداکثر ۷ روز
          },
        },
      );
      this.logger.log('counters flush scheduler ready');
    } catch (e) {
      this.logger.error('counters-queue redis failed', e as Error);
    }
  }
}