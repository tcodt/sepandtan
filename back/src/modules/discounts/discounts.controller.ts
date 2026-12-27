import { Controller, Get, Post, Delete, Put, Body, Param, Query, UseGuards, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DiscountsService } from './discounts.service.js';
import { CreateDiscountDto, SearchDiscountDto, UpdateDiscountDto } from './dto/discount.dto.js';
import { AccessTokenGuard } from '../auth/guard/access-token.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { StoreOnly } from '../../common/decorators/authed.decorattors.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { ValidateDiscountDto } from './dto/validate.discount.dto.js';


@ApiTags('Discounts')
@Controller('discounts')
export class DiscountsController {
  constructor(private readonly discountsService: DiscountsService) { }

  /** لاگین لازم است (قبلاً Public بود و userId=undefined باعث می‌شد سقف per-user کار نکند) */
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @Post('validate')
  validate(@Body() body: ValidateDiscountDto, @CurrentUser('id') userId: string) {
    return this.discountsService.validate(body, userId);
  }

  @Get('list')
  @StoreOnly()
  @ApiOperation({ summary: 'لیست سبک تخفیف‌های محصول (برای فرم Offer)' })
  listDiscount(@CurrentUser() user: AuthUser) {

    return this.discountsService.listDiscount(user);
  }

  @Get()
  @StoreOnly()
  @ApiOperation({ summary: 'لیست کدهای تخفیف' })
  findAll(@CurrentUser() user: AuthUser, @Query() query: SearchDiscountDto) {
    return this.discountsService.findAll(user, query);
  }

  @Post()
  @StoreOnly()
  @ApiOperation({ summary: 'ایجاد کد تخفیف' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDiscountDto) {
    return this.discountsService.create(user, dto);
  }

  @Patch(':discountId')
  @StoreOnly()
  @ApiOperation({ summary: 'ویرایش کد تخفیف' })
  update(@CurrentUser() user: AuthUser, @Param('discountId') discountId: string, @Body() dto: UpdateDiscountDto) {
    return this.discountsService.update(user, discountId, dto);
  }

  @Delete(':id')
  @StoreOnly()
  @ApiOperation({ summary: 'حذف کد تخفیف' })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.discountsService.delete(user, id);
  }

  @Put(':id/toggle')
  @StoreOnly()
  @ApiOperation({ summary: 'فعال/غیرفعال' })
  toggle(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.discountsService.toggleActive(user, id);
  }
}
