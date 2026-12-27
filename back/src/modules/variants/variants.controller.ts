// variants.controller.ts

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

import {
  CreateProductVariantDto,
  UpdateProductVariantDto,
} from './dto/ProductVariant.dto.js';

import {
  AttributeDefinitionDto,
  AttributeDefinitionSearch,
} from './dto/AttributeDefinition.dto.js';

import { VariantsService } from './variants.service.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import {
  StoreOnly,
  Public,
  StaffOnly,
} from '../../common/decorators/authed.decorattors.js';

@ApiTags('Variants')
@Controller('variants')
export class VariantsController {
  constructor(
    private readonly variantsService: VariantsService,
  ) {}

  // ساخت تنوع محصول
  @Post()
  @StoreOnly()
  @ApiOperation({
    summary: 'ساخت تنوع محصول (Admin & Store)',
    description: `
      ایجاد یک تنوع برای محصول.
      اطلاعات قابل ارسال:
      - productId: شناسه محصول
      - name: نام نمایشی تنوع
      - colorId: شناسه رنگ (اختیاری)
      - image: تصویر تنوع (اختیاری)
      - attributes: آرایه ویژگی‌ها (اختیاری)

      نکته:
      اگر تنوعی با همین ترکیب رنگ و ویژگی‌ها وجود داشته باشد،
      تنوع موجود برگردانده می‌شود و تنوع تکراری ساخته نمی‌شود.

      قیمت و موجودی در این API ثبت نمی‌شوند.
      برای ثبت قیمت و موجودی باید از API مربوط به Offer استفاده شود.
    `,
  })
  async createVariant(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateProductVariantDto,
  ) {
    return this.variantsService.createVariant(user, dto);
  }

  // دریافت تعریف ویژگی‌ها
  @Get('attribute-definition')
  @StoreOnly()
  @ApiOperation({
    summary: 'دریافت لیست ویژگی‌های قابل انتخاب (Admin & Store)',
    description: `
      دریافت ویژگی‌هایی مانند سایز، جنس، مدل و غیره.

      امکان فیلتر بر اساس دسته‌بندی و جستجو وجود دارد.
      اگر noDetail=true باشد، اطلاعات دسته‌بندی‌های متصل به ویژگی نمایش داده نمی‌شود.
    `,
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: [String],
    example: ['uuid-category-1', 'uuid-category-2'],
    description: 'شناسه دسته‌بندی‌ها؛ چند مقدار با کاما یا پارامترهای تکراری',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    example: 'سایز',
    description: 'جستجو در عنوان فارسی یا کلید انگلیسی',
  })
  @ApiQuery({
    name: 'noDetail',
    required: false,
    type: Boolean,
    example: true,
    description: 'عدم دریافت اطلاعات دسته‌بندی‌های متصل',
  })
  async getAttributeDefinition(
    @Query() query: AttributeDefinitionSearch,
  ) {
    return this.variantsService.getAttributeDefinition(query);
  }

  // ساخت تعریف ویژگی
  @Post('attribute-definition')
  @StaffOnly()
  @ApiOperation({
    summary: 'ساخت تعریف ویژگی (Admin)',
    description: `
      ایجاد یک ویژگی جدید برای استفاده در تنوع محصولات.

      مثال:
      key = size
      label = سایز
      categoryIds = شناسه دسته‌بندی‌های مرتبط

      مقدار key باید یکتا باشد.
    `,
  })
  async createAttributeDefinition(
    @Body() body: AttributeDefinitionDto,
  ) {
    return this.variantsService.createAttributeDefinition(body);
  }

  // ویرایش تعریف ویژگی
  @Put('attribute-definition/:id')
  @StaffOnly()
  @ApiOperation({
    summary: 'ویرایش تعریف ویژگی (Admin)',
    description: `
      ویرایش عنوان، کلید و دسته‌بندی‌های مرتبط با ویژگی.
      در حال حاضر key و label الزامی هستند.
      اگر categoryIds ارسال شود، ارتباط دسته‌بندی‌ها جایگزین می‌شود.
    `,
  })
  @ApiParam({
    name: 'id',
    description: 'شناسه تعریف ویژگی',
  })
  async updateAttributeDefinition(
    @Param('id') id: string,
    @Body() body: AttributeDefinitionDto,
  ) {
    return this.variantsService.updateAttributeDefinition(id, body);
  }

  // حذف تعریف ویژگی
  @Delete('attribute-definition/:id')
  @StaffOnly()
  @ApiOperation({
    summary: 'حذف تعریف ویژگی (Admin)',
    description: `
      حذف یک تعریف ویژگی.
      اگر ویژگی در تنوع محصولات استفاده شده باشد، حذف آن امکان‌پذیر نیست.
    `,
  })
  @ApiParam({
    name: 'id',
    description: 'شناسه تعریف ویژگی',
  })
  async deleteAttributeDefinition(
    @Param('id') id: string,
  ) {
    return this.variantsService.deleteAttributeDefinition(id);
  }

  // دریافت تنوع‌های محصول
  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'دریافت تنوع‌های یک محصول (Public)',
    description: `
      دریافت تمام تنوع‌های ثبت‌شده برای یک محصول.

      اطلاعات خروجی:
      - مشخصات تنوع
      - رنگ
      - ویژگی‌ها
      - تعداد Offerهای متصل

      قیمت و موجودی در خروجی این API وجود ندارند.
      برای دریافت قیمت و موجودی باید API مربوط به Offer فراخوانی شود.
    `,
  })
  @ApiParam({
    name: 'id',
    description: 'شناسه محصول',
  })
  async getVariants(
    @Param('id') id: string,
  ) {
    return this.variantsService.getVariants(id);
  }

  // ویرایش تنوع
  @Put(':variantId')
  @StoreOnly()
  @ApiOperation({
    summary: 'ویرایش تنوع محصول (Admin & Store)',
    description: `
      ویرایش اطلاعات یک تنوع موجود.

      تمام فیلدها اختیاری هستند.
      فقط فیلدهای ارسال‌شده تغییر می‌کنند.

      اگر attributes ارسال شود، تمام ویژگی‌های قبلی با آرایه جدید جایگزین می‌شوند.
      اگر colorId برابر null یا رشته خالی باشد، رنگ تنوع حذف می‌شود.

      تغییر هویت تنوع ممکن است با تنوع دیگری تداخل داشته باشد.
    `,
  })
  @ApiParam({
    name: 'variantId',
    description: 'شناسه تنوع محصول',
  })
  async updateVariant(
    @CurrentUser() user: AuthUser,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateProductVariantDto,
  ) {
    return this.variantsService.updateVariant(user, variantId, dto);
  }

  // حذف تنوع
  @Delete(':variantId')
  @StoreOnly()
  @ApiOperation({
    summary: 'حذف تنوع محصول (Admin & Store)',
    description: `
      حذف یک تنوع محصول.

      اگر تنوع در سفارش‌های قبلی استفاده شده باشد،
      حذف آن امکان‌پذیر نیست.

      Offerهای متصل و ویژگی‌های تنوع نیز حذف می‌شوند.
    `,
  })
  @ApiParam({
    name: 'variantId',
    description: 'شناسه تنوع محصول',
  })
  async deleteVariant(
    @CurrentUser() user: AuthUser,
    @Param('variantId') variantId: string,
  ) {
    return this.variantsService.deleteVariant(user, variantId);
  }
}