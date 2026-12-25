// counters.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { COUNTERS_FLUSH_JOB, COUNTERS_QUEUE } from './counters.constants.js';
import { CountersFlushService } from './counters-flush.service.js';

@Processor(COUNTERS_QUEUE, { concurrency: 1 })
export class CountersProcessor extends WorkerHost {
  constructor(private readonly flush: CountersFlushService) { super(); }

  async process(job: Job) {
    if (job.name !== COUNTERS_FLUSH_JOB) return { skipped: 'unknown-job' };
    return this.flush.flushAll();
  }
}