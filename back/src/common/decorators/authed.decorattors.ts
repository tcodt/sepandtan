import { applyDecorators, UseGuards, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../../modules/auth/guard/access-token.guard.js';
import { Roles } from '../../modules/auth/decorators/roles.decorator.js';

/** فقط لاگین‌بودن (هر نقشی) */
export const Authed = () => applyDecorators(UseGuards(AccessTokenGuard), ApiBearerAuth());

/** فروشنده + ادمین */
export const StoreOnly = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    Roles('STORE', 'ADMIN', 'SUPERADMIN'),
    ApiBearerAuth(),
  );

export const StaffOnly = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    Roles('ADMIN', 'SUPERADMIN'),
    ApiBearerAuth(),
  );

export const CoachOnly = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    Roles('COACH', 'ADMIN', 'SUPERADMIN'),
    ApiBearerAuth(),
  );

export const UserOnly = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    Roles('USER', 'ADMIN', 'SUPERADMIN'),
    ApiBearerAuth(),
  );

export const AuthorOnly = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    Roles('AUTHOR', 'ADMIN', 'SUPERADMIN'),
    ApiBearerAuth(),
  );

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);