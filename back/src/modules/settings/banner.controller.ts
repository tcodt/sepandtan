// banner.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
  Put,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';

import {
  CreateBannerDto,
  GetBannerDto,
  SearchBannerDto,
  UpdateBannerDto,
} from './dto/banner.dto.js';

import { BannersService } from './banner.service.js';
import { CountersService } from '../counters/counters.service.js';
import {
  Public,
  StaffOnly,
} from '../../common/decorators/authed.decorattors.js';
import { BannerPosition } from '../../generated/prisma/enums.js';
import { ClientFingerprint } from '../../common/utils/client-fingerprint.decorator.js';

@ApiTags('Banner')
@Controller('banner')
export class BannerController {
  constructor(
    private readonly bannersService: BannersService,
    private readonly counters: CountersService,
  ) {}

  // دریافت تمام بنرها برای پنل مدیریت
  @Get()
  @StaffOnly()
  @ApiOperation({
    summary: 'لیست بنرها (Admin)',
    description: `
      مخصوص پنل مدیریت.
      امکان جستجو بر اساس عنوان و زیرعنوان و فیلتر بر اساس فعال بودن بنر وجود دارد.
      خروجی شامل آرایه banners و اطلاعات pagination است. 
    `,
  })
  async findAll(@Query() filters: SearchBannerDto) {
    return this.bannersService.getAll(filters);
  }

  // دریافت بنرهای قابل نمایش برای سایت
  @Get('position')
  @Public()
  @ApiOperation({
    summary: 'دریافت بنرهای قابل نمایش (Public)',
    description: `
      عمومی است و نیاز به ورود کاربر ندارد.
      فقط بنرهای فعال و دارای بازه زمانی معتبر برگردانده می‌شوند.
      اگر positions ارسال نشود، آرایه خالی برمی‌گردد.

      نمونه:
      GET /banner/position?positions=HOME&positions=PRODUCT

      یا:
      GET /banner/position?positions=HOME,PRODUCT
    `,
  })
  @ApiQuery({
    name: 'positions',
    required: false,
    enum: BannerPosition,
    isArray: true,
    description: 'موقعیت‌های موردنظر برای نمایش بنر',
    example: [BannerPosition.HOME, BannerPosition.PRODUCT],
  })
  async find(@Query() query: GetBannerDto) {
    return this.bannersService.get(query);
  }

  // ایجاد بنر
  @Post()
  @StaffOnly()
  @ApiOperation({
    summary: 'ایجاد بنر (Admin)',
    description: 'ایجاد بنر جدید در پنل مدیریت. فیلدهای الزامی: title، image و position.',
  })
  async create(@Body() body: CreateBannerDto) {
    return this.bannersService.create(body);
  }

  // ثبت کلیک بنر
  @Public()
  @Post('click/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'ثبت کلیک روی بنر (Public)',
    description: 'برای ثبت آمار کلیک بنر استفاده می‌شود. نیازی به ورود کاربر ندارد و پاسخ موفق بدون محتوا است.',
  })
  @ApiParam({ name: 'id', description: 'شناسه UUID بنر' })
  trackClick(
    @Param('id', ParseUUIDPipe) id: string,
    @ClientFingerprint() fp: string | null,
  ): void {
    void this.counters.trackBannerClick(id, fp);
  }

  // ویرایش بنر
  @Put(':id')
  @StaffOnly()
  @ApiOperation({
    summary: 'ویرایش بنر (Admin)',
    description: 'تمام فیلدهای ایجاد بنر اختیاری هستند؛ فقط فیلدهای ارسال‌شده تغییر می‌کنند.',
  })
  @ApiParam({ name: 'id', description: 'شناسه UUID بنر' })
  async update(
    @Body() body: UpdateBannerDto,
    @Param('id', ParseUUIDPipe) bannerId: string,
  ) {
    return this.bannersService.update(bannerId, body);
  }

  // حذف بنر
  @Delete(':id')
  @StaffOnly()
  @ApiOperation({
    summary: 'حذف بنر (Admin)',
    description: 'حذف دائمی بنر با شناسه آن.',
  })
  @ApiParam({ name: 'id', description: 'شناسه UUID بنر' })
  async delete(@Param('id', ParseUUIDPipe) bannerId: string) {
    return this.bannersService.delete(bannerId);
  }
}