import {
  Body, Controller, Delete, Get, Param, Post, Put, Query,
  HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags, ApiOperation, ApiBody, ApiParam, ApiQuery,
  ApiOkResponse, ApiCreatedResponse, ApiBadRequestResponse,
  ApiNotFoundResponse, ApiForbiddenResponse, ApiConflictResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OffersService } from './offers.service.js';
import {
  CatalogSearchDto, CreateOfferDto, SearchMyOffersDto,
  SellOnProductDto, UpdateOfferDto,
} from './dto/offer.dto.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { Public, StoreOnly } from '../../common/decorators/authed.decorattors.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@ApiTags('Offers')
@ApiBearerAuth()
@Controller('offers')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get('me')
  @StoreOnly()
  @ApiOperation({
    summary: 'پیشنهادهای فروش من (Admin & Store)',
    description:
      'لیست تمام Offerهای فروشگاه شما (یا فروشگاه مشخص‌شده توسط ادمین) با فیلتر و صفحه‌بندی. ' +
      'هر Offer ترکیبی از (variant + store) است و قیمت، موجودی، وضعیت و تخفیف را نگه می‌دارد.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'status', required: false, enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'جستجو در عنوان محصول' })
  @ApiQuery({ name: 'productId', required: false, type: String })
  @ApiQuery({ name: 'storeId', required: false, type: String, description: 'فقط ادمین' })
  @ApiOkResponse({ description: 'لیست Offerها با pagination' })
  listMine(@CurrentUser() user: AuthUser, @Query() q: SearchMyOffersDto) {
    return this.offers.listMine(user, q);
  }

  @Get('catalog/search')
  @StoreOnly()
  @ApiOperation({
    summary: 'جستجوی کاتالوگ برای فروشنده (قبل از ساخت محصول جدید) (Admin & Store)',
    description:
      'فروشنده قبل از ثبت محصول جدید، با عنوان یا بارکد (gtin) بررسی می‌کند آیا محصول در کاتالوگ وجود دارد. ' +
      'نتیجه شامل محصولات ACTIVE و همچنین محصولات PENDING ثبت‌شده توسط همان فروشگاه است. ' +
      'برای هر محصول، تنوع‌ها و Offer فعلی همان فروشگاه (اگر وجود داشته باشد) برگردانده می‌شود.',
  })
  @ApiQuery({ name: 'q', required: false, type: String, description: 'عنوان محصول (حداقل ۲ حرف)' })
  @ApiQuery({ name: 'gtin', required: false, type: String, description: 'بارکد محصول' })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'storeId', required: false, type: String, description: 'فقط ادمین' })
  @ApiBadRequestResponse({ description: 'عنوان یا بارکد وارد نشده است' })
  catalogSearch(@CurrentUser() user: AuthUser, @Query() q: CatalogSearchDto) {
    return this.offers.catalogSearch(user, q);
  }

  @Public()
  @Get('product/:productId')
  @ApiOperation({
    summary: 'فروشندگان یک محصول (عمومی) (Public)',
    description:
      'لیست Offerهای ACTIVE با موجودی بیشتر از صفر برای یک محصول، مرتب‌شده بر اساس قیمت نهایی (effectivePrice) صعودی. ' +
      'فقط فروشگاه‌های فعال نمایش داده می‌شوند.',
  })
  @ApiParam({ name: 'productId', description: 'شناسه محصول' })
  @ApiOkResponse({ description: 'لیست Offerها' })
  @ApiNotFoundResponse({ description: 'محصول یافت نشد' })
  listByProduct(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.offers.listByProduct(productId);
  }

  @Post()
  @StoreOnly()
  @ApiOperation({
    summary: 'ثبت قیمت و موجودی برای یک تنوع (Admin & Store)',
    description:
      'برای یک variant مشخص (از کاتالوگ) یک Offer جدید برای فروشگاه شما ایجاد می‌کند. ' +
      'اگر قبلاً برای همان variant Offer دارید، خطای 409 Conflict برمی‌گردد و باید از Put استفاده کنید. ' +
      'قیمت نهایی (effectivePrice) بر اساس تخفیف فعال محاسبه و ذخیره می‌شود.',
  })
  @ApiBody({ type: CreateOfferDto })
  @ApiCreatedResponse({ description: 'Offer ایجاد شد' })
  @ApiBadRequestResponse({ description: 'داده‌های ورودی نامعتبر یا تخفیف نامعتبر' })
  @ApiForbiddenResponse({ description: 'فروشگاه تأیید/فعال نیست یا وضعیت SUSPENDED غیرمجاز است' })
  @ApiConflictResponse({ description: 'برای این variant قبلاً Offer ثبت کرده‌اید' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOfferDto) {
    return this.offers.create(user, dto);
  }

  @Put(':id')
  @StoreOnly()
  @ApiOperation({
    summary: 'ویرایش قیمت/موجودی/تخفیف (Admin & Store)',
    description:
      'Offer خود را ویرایش می‌کند. فقط فیلدهای ارسال‌شده تغییر می‌کنند. ' +
      'اگر قیمت یا تخفیف تغییر کند، effectivePrice دوباره محاسبه می‌شود. ' +
      'فروشنده نمی‌تواند Offer خود را به وضعیت SUSPENDED تغییر دهد (فقط ادمین).',
  })
  @ApiParam({ name: 'id', description: 'شناسه Offer' })
  @ApiBody({ type: UpdateOfferDto })
  @ApiOkResponse({ description: 'Offer ویرایش شد' })
  @ApiBadRequestResponse({ description: 'داده‌های ورودی نامعتبر یا تخفیف نامعتبر' })
  @ApiForbiddenResponse({ description: 'Offer متعلق به شما نیست یا مسدود شده است' })
  @ApiNotFoundResponse({ description: 'Offer یافت نشد' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOfferDto,
  ) {
    return this.offers.update(user, id, dto);
  }

  @Delete(':id')
  @StoreOnly()
  @ApiOperation({
    summary: 'حذف پیشنهاد (Admin & Store)',
    description:
      'Offer خود را حذف می‌کند. آیتم‌های سبد خرید مرتبط حذف می‌شوند اما OrderItemهای قبلی حفظ می‌شوند (snapshot). ' +
      'شمارنده productCount فروشگاه کاهش می‌یابد و قیمت محصول دوباره محاسبه می‌شود.',
  })
  @ApiParam({ name: 'id', description: 'شناسه Offer' })
  @ApiOkResponse({ description: 'حذف موفق' })
  @ApiForbiddenResponse({ description: 'Offer متعلق به شما نیست' })
  @ApiNotFoundResponse({ description: 'Offer یافت نشد' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.offers.remove(user, id);
  }

  @Post('sell')
  @StoreOnly()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'ثبت/به‌روزرسانی دسته‌ای Offer برای یک محصول (Admin & Store)',
    description:
      'برای یک محصول، چندین تنوع را یکجا ثبت یا به‌روزرسانی می‌کند. ' +
      'هر آیتم می‌تواند یا `variantId` داشته باشد (تنوع موجود) یا ترکیب `colorId` + `attributes` (اگر تنوع وجود نداشت، ساخته می‌شود). ' +
      'اگر برای همان (variant + store) Offer وجود داشته باشد، به‌روزرسانی می‌شود (upsert). ' +
      'Offerهای SUSPENDED توسط مدیریت دست نمی‌خورند. ' +
      'شمارنده productCount فروشگاه به صورت recount خوداصلاح‌گر به‌روزرسانی می‌شود.',
  })
  @ApiBody({ type: SellOnProductDto })
  @ApiOkResponse({ description: 'تعداد Offerهای ثبت/به‌روزرسانی‌شده' })
  @ApiBadRequestResponse({ description: 'تنوع تکراری، ویژگی تکراری، یا رنگ/ویژگی نامعتبر' })
  @ApiForbiddenResponse({ description: 'فروشگاه تأیید/فعال نیست' })
  @ApiNotFoundResponse({ description: 'محصول یافت نشد یا برای فروشنده قابل مشاهده نیست' })
  sell(@CurrentUser() user: AuthUser, @Body() dto: SellOnProductDto) {
    return this.offers.sell(user, dto);
  }
}