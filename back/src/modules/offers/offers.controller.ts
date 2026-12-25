import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OffersService } from './offers.service.js';
import { CatalogSearchDto, CreateOfferDto, SearchMyOffersDto, SellOnProductDto, UpdateOfferDto } from './dto/offer.dto.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { Public, StoreOnly } from '../../common/decorators/authed.decorattors.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@ApiTags('Offers')
@Controller('offers')
export class OffersController {
  constructor(private readonly offers: OffersService) { }

  @Get('me')
  @StoreOnly()
  @ApiOperation({ summary: 'پیشنهادهای فروش من' })
  listMine(@CurrentUser() user: AuthUser, @Query() q: SearchMyOffersDto) {
    return this.offers.listMine(user, q);
  }

  @Get('catalog/search')
  @StoreOnly()
  @ApiOperation({ summary: 'جستجوی کاتالوگ برای فروشنده (قبل از ساخت محصول جدید)' })
  catalogSearch(@CurrentUser() user: AuthUser, @Query() q: CatalogSearchDto) {
    return this.offers.catalogSearch(user, q);
  }

  @Public()
  @Get('product/:productId')
  @ApiOperation({ summary: 'فروشندگان یک محصول (عمومی)' })
  listByProduct(@Param('productId') productId: string) {
    return this.offers.listByProduct(productId);
  }

  @Post()
  @StoreOnly()
  @ApiOperation({ summary: 'ثبت قیمت و موجودی برای یک تنوع' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOfferDto) {
    return this.offers.create(user, dto);
  }

  @Put(':id')
  @StoreOnly()
  @ApiOperation({ summary: 'ویرایش قیمت/موجودی/تخفیف' })
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateOfferDto) {
    return this.offers.update(user, id, dto);
  }

  @Delete(':id')
  @StoreOnly()
  @ApiOperation({ summary: 'حذف پیشنهاد' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.offers.remove(user, id);
  }

  @Post('sell') @StoreOnly()
  sell(@CurrentUser() user: AuthUser, @Body() dto: SellOnProductDto) {
    return this.offers.sell(user, dto);
  }
}
