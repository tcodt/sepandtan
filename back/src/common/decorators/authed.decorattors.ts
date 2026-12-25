import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../../modules/auth/guard/access-token.guard.js';
import { SetMetadata } from '@nestjs/common';
import { Roles } from '../../modules/auth/decorators/roles.decorator.js';


/** فقط لاگین‌بودن (هر نقشی) */
export const Authed = () => applyDecorators(UseGuards(AccessTokenGuard), ApiBearerAuth());


/** فروشنده + ادمین. روی هر متد جداگانه گذاشته می‌شود تا routeهای Public کنارش خراب نشوند */
export const StoreOnly = () =>
    applyDecorators(UseGuards(AccessTokenGuard, Roles), Roles('STORE', 'ADMIN', 'SUPERADMIN'), ApiBearerAuth());

export const StaffOnly = () =>
    applyDecorators(UseGuards(AccessTokenGuard, Roles), Roles('ADMIN', 'SUPERADMIN'), ApiBearerAuth());

export const CoachOnly = () =>
    applyDecorators(UseGuards(AccessTokenGuard, Roles), Roles('COACH', 'ADMIN', 'SUPERADMIN'), ApiBearerAuth());

export const UserOnly = () =>
    applyDecorators(UseGuards(AccessTokenGuard, Roles), Roles('USER', 'ADMIN', 'SUPERADMIN'), ApiBearerAuth());

export const AuthorOnly = () =>
    applyDecorators(UseGuards(AccessTokenGuard, Roles), Roles('AUTHOR', 'ADMIN', 'SUPERADMIN'), ApiBearerAuth());

/**
 * @Public() - دکوریتور برای routeهای عمومی (بدون نیاز به احراز هویت)
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);