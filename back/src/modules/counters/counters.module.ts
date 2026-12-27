
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { COUNTERS_QUEUE } from './counters.constants.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

import { CountersProcessor } from './counters.processor.js';
import { CountersQueueService } from './counters-queue.service.js';
import { CountersFlushService } from './counters-flush.service.js';
import { CountersService } from './counters.service.js';

@Module({
  imports: [
    BullModule.registerQueue({
      name: COUNTERS_QUEUE,
    }),
    PrismaModule,
  ],
  providers: [
    CountersService,
    CountersFlushService,
    CountersQueueService,
    CountersProcessor,
  ],
  exports: [CountersService],
})
export class CountersModule {}
