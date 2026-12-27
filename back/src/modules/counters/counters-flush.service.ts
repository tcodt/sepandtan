import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  BANNER_CLICKS, COUNTERS_FLUSH_BATCH, COUNTERS_LOCK_KEY, COUNTERS_LOCK_TTL_MS,
  CounterConfig, PRODUCT_VIEWS,
} from './counters.constants.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Redis } from 'ioredis';
import { RedisService } from '@songkeys/nestjs-redis';

// آزادسازی lock فقط اگر هنوز مال خودمان باشد
const UNLOCK_LUA = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0`;

interface FlushJob {
  name: string;
  cfg: CounterConfig;
  write: (ids: string[], counts: number[]) => Promise<unknown>;
}

@Injectable()

export class CountersFlushService {
  private readonly logger = new Logger(CountersFlushService.name);
  private readonly redis: Redis;

  private readonly jobs: FlushJob[] = [
    { name: 'product_views', cfg: PRODUCT_VIEWS, write: (i, c) => this.writeProductViews(i, c) },
    { name: 'banner_clicks', cfg: BANNER_CLICKS, write: (i, c) => this.writeBannerClicks(i, c) },
  ];

  constructor(
    redisService: RedisService,
    private readonly prisma: PrismaService,
  ) {
    this.redis = redisService.getOrThrow();
  }
  async flushAll() {
    const token = randomUUID();
    const locked = await this.redis.set(COUNTERS_LOCK_KEY, token, 'PX', COUNTERS_LOCK_TTL_MS, 'NX');
    if (locked !== 'OK') return { skipped: 'locked' }; // instance دیگری در حال flush است

    const result: Record<string, number> = {};
    const errors: string[] = [];
    try {
      for (const job of this.jobs) {
        try {
          result[job.name] = await this.drain(job);
        } catch (e) {
          // خطای یک شمارنده نباید جلوی بقیه را بگیرد؛ داده در Redis می‌ماند و اجرای بعد ادامه می‌دهد
          errors.push(`${job.name}: ${(e as Error).message}`);
          this.logger.error(`flush ${job.name} failed`, e as Error);
        }
      }
    } finally {
      await this.redis.eval(UNLOCK_LUA, 1, COUNTERS_LOCK_KEY, token).catch(() => undefined);
    }
    if (errors.length) throw new Error(errors.join(' | '));
    return result;
  }

  private async drain({ name, cfg, write }: FlushJob): Promise<number> {
    const { pending, flushing } = cfg;

    // اگر snapshot نیمه‌کاره از اجرای قبل مانده، اول آن را تمام کن (crash recovery)
    if (!(await this.redis.exists(flushing))) {
      if (!(await this.redis.exists(pending))) return 0;
      await this.redis.rename(pending, flushing); // اتمیک؛ increment های بعدی به hash جدید می‌روند
    }

    let cursor = '0';
    let total = 0;
    do {
      const [next, flat] = await this.redis.hscan(flushing, cursor, 'COUNT', COUNTERS_FLUSH_BATCH);
      cursor = next;

      const ids: string[] = [];
      const counts: number[] = [];
      for (let i = 0; i < flat.length; i += 2) {
        const n = Number(flat[i + 1]);
        if (Number.isFinite(n) && n > 0) { ids.push(flat[i]); counts.push(Math.trunc(n)); }
      }
      if (ids.length) {
        await write(ids, counts);          // ۱) commit در DB
        await this.redis.hdel(flushing, ...ids); // ۲) پاک‌سازی؛ crash بین ۱ و ۲ ⇒ حداکثر یک batch دوباره شمرده می‌شود
        total += ids.length;
      }
    } while (cursor !== '0');

    await this.redis.del(flushing);
    if (total) this.logger.log(`${name}: flushed ${total} rows`);
    return total;
  }

  // updated_at عمداً دست نمی‌خورد (برخلاف prisma.update با @updatedAt)
  private writeProductViews(ids: string[], counts: number[]) {
    return this.prisma.$executeRaw`
      UPDATE products p
      SET view_count = p.view_count + v.cnt
      FROM (SELECT unnest(${ids}::text[]) AS id, unnest(${counts}::int[]) AS cnt) v
      WHERE p.id = v.id`;
  }

  private writeBannerClicks(ids: string[], counts: number[]) {
    return this.prisma.$executeRaw`
      UPDATE banners b
      SET click_count = b.click_count + v.cnt
      FROM (SELECT unnest(${ids}::text[]) AS id, unnest(${counts}::int[]) AS cnt) v
      WHERE b.id = v.id`;
  }
}