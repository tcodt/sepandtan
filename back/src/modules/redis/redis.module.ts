
import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST ?? 'localhost',
          port: Number(process.env.REDIS_PORT ?? 6379),
          password: process.env.REDIS_PASSWORD || undefined,

          // BullMQ برای اتصال Redis به این مقدار نیاز دارد
          maxRetriesPerRequest: null,

          // تلاش مجدد برای اتصال
          retryStrategy: (times: number) =>
            Math.min(times * 500, 5000),
        },
        defaultJobOptions: {
          removeOnComplete: { count: 10 },
          removeOnFail: { count: 50 },
        },
      }),
    }),
  ],
  exports: [BullModule],
})
export class RedisModules {}
