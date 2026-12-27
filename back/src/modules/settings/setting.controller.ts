// setting.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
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
  CreateSiteSettingDto,
  GetAllGroupAdminDto,
} from './dto/setting.dto.js';

import { SettingService } from './setting.service.js';
import { StaffOnly, Public } from '../../common/decorators/authed.decorattors.js';

@ApiTags('Setting')
@Controller('setting')
export class SettingController {
  constructor(
    private readonly settingService: SettingService,
  ) {}

  // دریافت تمام تنظیمات عمومی یک گروه
  @Get('public/group/:group')
  @Public()
  @ApiOperation({
    summary: 'دریافت تنظیمات عمومی یک گروه (Public)',
    description: `
      عمومی است و نیاز به ورود کاربر ندارد.
      فقط تنظیماتی برگردانده می‌شوند که isPublic برابر true باشد.
      خروجی به شکل یک آبجکت key/value است.

      مثال:
      GET /setting/public/group/general
    `,
  })
  @ApiParam({
    name: 'group',
    example: 'general',
    description: 'نام گروه تنظیمات',
  })
  async getPublicGroup(@Param('group') group: string) {
    return this.settingService.getPublicByGroups(group);
  }

  // دریافت یک مقدار عمومی با کلید
  @Get('public/key/:key')
  @Public()
  @ApiOperation({
    summary: 'دریافت مقدار یک تنظیم عمومی (Public)',
    description: `
      دریافت یک تنظیم بر اساس کلید.
      فقط تنظیماتی قابل دریافت هستند که isPublic برابر true باشد.
      خروجی شامل مقدار value است.
    `,
  })
  @ApiParam({
    name: 'key',
    example: 'contact.phone',
    description: 'کلید یکتای تنظیم',
  })
  async getPublicKey(@Param('key') key: string) {
    return this.settingService.getPublicKey(key);
  }

  // دریافت تنظیمات با کلید در پنل مدیریت
  @Get('admin/key/:key')
  @StaffOnly()
  @ApiOperation({
    summary: 'دریافت جزئیات یک تنظیم (Admin)',
    description: `
      مخصوص پنل مدیریت.
      اطلاعات کامل تنظیم شامل key، group، value، isPublic و زمان‌های ثبت و به‌روزرسانی را برمی‌گرداند.
    `,
  })
  @ApiParam({
    name: 'key',
    example: 'contact.phone',
    description: 'کلید یکتای تنظیم',
  })
  async findOneKey(@Param('key') key: string) {
    return this.settingService.getKeyAdmin(key);
  }

  // دریافت تنظیمات یک گروه در پنل مدیریت
  @Get('admin/group')
  @StaffOnly()
  @ApiOperation({
    summary: 'دریافت لیست تنظیمات پنل مدیریت (Admin)',
    description: `
      مخصوص پنل مدیریت.
      امکان فیلتر بر اساس group وجود دارد.
      با detail=true مقدار value نیز در خروجی قرار می‌گیرد.
      با detail=false فقط اطلاعات اصلی تنظیم برگردانده می‌شود.

      مثال:
      GET /setting/admin/group?group=general&detail=true
    `,
  })
  @ApiQuery({
    name: 'group',
    required: false,
    example: 'general',
    description: 'فیلتر بر اساس گروه تنظیمات',
  })
  @ApiQuery({
    name: 'detail',
    required: false,
    example: true,
    type: Boolean,
    description: 'نمایش یا عدم نمایش مقدار تنظیمات',
  })
  async findAllGroup(@Query() query: GetAllGroupAdminDto) {
    return this.settingService.getAllAdmin(query);
  }

  // ایجاد یا ویرایش تنظیم
  @Post()
  @StaffOnly()
  @ApiOperation({
    summary: 'ایجاد یا به‌روزرسانی تنظیم (Admin)',
    description: `
      عملیات Upsert است.
      اگر key وجود نداشته باشد، تنظیم جدید ایجاد می‌شود.
      اگر key از قبل وجود داشته باشد، اطلاعات آن به‌روزرسانی می‌شود.

      فیلدهای اصلی:
      key، value

      فیلدهای اختیاری:
      group، isPublic
    `,
  })
  async upsert(@Body() body: CreateSiteSettingDto) {
    return this.settingService.upsert(body);
  }

  // حذف تنظیم
  @Delete(':key')
  @StaffOnly()
  @ApiOperation({
    summary: 'حذف تنظیم (Admin)',
    description: 'حذف دائمی یک تنظیم بر اساس کلید یکتا.',
  })
  @ApiParam({
    name: 'key',
    example: 'contact.phone',
    description: 'کلید یکتای تنظیم',
  })
  async delete(@Param('key') key: string) {
    return this.settingService.delete(key);
  }
}