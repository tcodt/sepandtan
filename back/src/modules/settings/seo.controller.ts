// seo.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
  Param,
  Put,
  Query,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';

import {
  CreateSeoDto,
  GetSeoDto,
  SearchSeoDto,
  UpdateSeoDto,
} from './dto/seo.dto.js';

import { SeoService } from './seo.service.js';
import {
  Public,
  StaffOnly,
} from '../../common/decorators/authed.decorattors.js';

@ApiTags('SEO')
@Controller('seo')
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  // لیست صفحات SEO در پنل مدیریت
  @Get()
  @StaffOnly()
  @ApiOperation({
    summary: 'لیست صفحات SEO (Admin)',
    description: `
      مخصوص پنل مدیریت.
      امکان جستجو و فیلتر بر اساس وضعیت انتشار، noIndex، noFollow و نمایش در فوتر وجود دارد.
      خروجی شامل items و pagination است.
    `,
  })
  async findAll(@Query() filters: SearchSeoDto) {
    return this.seoService.getAll(filters);
  }

  // ایجاد صفحه SEO
  @Post()
  @StaffOnly()
  @ApiOperation({
    summary: 'ایجاد اطلاعات SEO (Admin)',
    description: `
      ایجاد اطلاعات SEO برای یک مسیر جدید.
      pagePath باید یکتا باشد.
      اگر برای مسیر موردنظر قبلاً SEO ثبت شده باشد، خطای 400 دریافت می‌شود.
    `,
  })
  async create(@Body() body: CreateSeoDto) {
    return this.seoService.create(body);
  }

  // دریافت SEO بر اساس مسیر صفحه
  @Get('by-path')
  @Public()
  @ApiOperation({
    summary: 'دریافت اطلاعات SEO بر اساس مسیر صفحه (Public)',
    description: `
      عمومی است و نیاز به ورود کاربر ندارد.
      مسیر صفحه را با pagePath ارسال کن.

      نمونه:
      GET /seo/by-path?pagePath=/products/mobile

      اگر برای مسیر اطلاعاتی ثبت نشده باشد، یک خروجی پیش‌فرض با مقادیر null و تنظیمات پیش‌فرض برمی‌گردد.
    `,
  })
  async findByPath(@Query() query: GetSeoDto) {
    return this.seoService.get(query.pagePath);
  }

  // دریافت جزئیات SEO در پنل مدیریت
  @Get(':id')
  @StaffOnly()
  @ApiOperation({
    summary: 'جزئیات یک صفحه SEO (Admin)',
    description: 'دریافت تمام اطلاعات ثبت‌شده برای یک صفحه با شناسه آن؛ مخصوص پنل مدیریت.',
  })
  @ApiParam({ name: 'id', description: 'شناسه رکورد SEO' })
  async findOne(@Param('id') id: string) {
    return this.seoService.getById(id);
  }

  // ویرایش SEO
  @Put(':id')
  @StaffOnly()
  @ApiOperation({
    summary: 'ویرایش اطلاعات SEO (Admin)',
    description: `
      تمام فیلدها اختیاری هستند.
      فقط فیلدهایی که ارسال شوند تغییر می‌کنند.
      در صورت تغییر pagePath، مسیر جدید نباید متعلق به رکورد دیگری باشد.
    `,
  })
  @ApiParam({ name: 'id', description: 'شناسه رکورد SEO' })
  async update(
    @Body() body: UpdateSeoDto,
    @Param('id') id: string,
  ) {
    return this.seoService.update(id, body);
  }

  // حذف SEO
  @Delete(':id')
  @StaffOnly()
  @ApiOperation({
    summary: 'حذف اطلاعات SEO (Admin)',
    description: 'حذف دائمی اطلاعات SEO مربوط به شناسه ارسال‌شده.',
  })
  @ApiParam({ name: 'id', description: 'شناسه رکورد SEO' })
  async delete(@Param('id') id: string) {
    return this.seoService.delete(id);
  }
}