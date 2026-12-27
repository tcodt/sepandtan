import { Injectable, Logger } from '@nestjs/common';
import { Redis } from 'ioredis';
import {
  BANNER_CLICKS, COUNTERS_MAX_PENDING_FIELDS, CounterConfig, PRODUCT_VIEWS,
} from './counters.constants.js';
import { RedisService } from '@songkeys/nestjs-redis';

/**
 * KEYS[1]=dedupe  KEYS[2]=pending hash
 * ARGV[1]=field   ARGV[2]=dedupe ttl   ARGV[3]=max fields
 * return: 1=شمرده شد | 0=تکراری | -1=سقف حافظه
 * همه چیز داخل یک اسکریپت = اتمیک و فقط یک RTT
 */
const COUNT_ONCE_LUA = `
if not redis.call('SET', KEYS[1], '1', 'EX', ARGV[2], 'NX') then
  return 0
end
if redis.call('HEXISTS', KEYS[2], ARGV[1]) == 0
   and redis.call('HLEN', KEYS[2]) >= tonumber(ARGV[3]) then
  redis.call('DEL', KEYS[1])
  return -1
end
redis.call('HINCRBY', KEYS[2], ARGV[1], 1)
return 1
`;

type CountOnceFn = (
  dedupeKey: string, pendingKey: string, field: string, ttlSec: number, maxFields: number,
) => Promise<number>;

@Injectable()
export class CountersService {
  private readonly logger = new Logger(CountersService.name);
  private readonly countOnce: CountOnceFn;
  private readonly redis: Redis;

  constructor(redisService: RedisService) {
    this.redis = redisService.getOrThrow();

    this.redis.defineCommand('countOnce', {
      numberOfKeys: 2,
      lua: COUNT_ONCE_LUA,
    });

    this.countOnce = (
      this.redis as unknown as {
        countOnce: CountOnceFn;
      }
    ).countOnce.bind(this.redis);
  }

  trackProductView(productId: string, fp: string | null) {
    return this.track(PRODUCT_VIEWS, productId, fp);
  }

  trackBannerClick(bannerId: string, fp: string | null) {
    return this.track(BANNER_CLICKS, bannerId, fp);
  }

  /** هرگز throw نمی‌کند: شمارنده نباید بتواند request یا پروسه را خراب کند */
  private async track(cfg: CounterConfig, id: string, fp: string | null): Promise<void> {
    if (!fp) return;
    try {
      const r = await this.countOnce(
        `${cfg.dedupePrefix}:${id}:${fp}`, cfg.pending, id,
        cfg.dedupeTtlSec, COUNTERS_MAX_PENDING_FIELDS,
      );
      if (r === -1) this.logger.warn(`${cfg.pending}: pending hash به سقف رسید`);
    } catch (e) {
      // Redis قطع/OOM → شمارش این رویداد را رد می‌کنیم
      this.logger.warn(`counter skipped (${cfg.pending}): ${(e as Error).message}`);
    }
  }
}