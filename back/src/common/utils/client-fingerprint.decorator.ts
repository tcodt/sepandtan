import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { createHash } from 'crypto';
import type { Request } from 'express';

const BOT_RE = /bot|crawler|spider|slurp|preview|headless|lighthouse|curl|wget|python-requests/i;

/**
 * اثرانگشت کوتاه بازدیدکننده (hash از IP + UA).
 * برای ربات‌ها و UA خالی null برمی‌گرداند، یعنی شمارش انجام نمی‌شود.
 * IP خام هیچ‌جا ذخیره نمی‌شود (حریم خصوصی + حافظه کمتر).
 */
export const ClientFingerprint = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): string | null => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const ua = req.headers['user-agent'] ?? '';
    if (!ua || BOT_RE.test(ua)) return null;
    const ip = req.ip ?? req.socket.remoteAddress ?? '';
    return createHash('sha1').update(`${ip}|${ua}`).digest('base64url').slice(0, 16);
  },
);