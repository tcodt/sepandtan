// setting.dto.ts

import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNotEmpty,
  IsDefined,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
} from '@nestjs/swagger';

import { ToBoolean } from '../../store/dto/store.dto.js';

// ایجاد یا ثبت تنظیم
export class CreateSiteSettingDto {
  @ApiProperty({
    example: 'contact.phone',
    description: 'کلید یکتای تنظیم؛ برای مثال contact.phone',
  })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiPropertyOptional({
    example: 'general',
    default: 'general',
    description: 'گروه تنظیم؛ برای دسته‌بندی تنظیمات سایت',
  })
  @IsOptional()
  @IsString()
  group?: string = 'general';

  @ApiProperty({
    description: 'مقدار تنظیم؛ می‌تواند رشته، عدد، بولین، آرایه یا آبجکت JSON باشد.',
    examples: ['021-12345678', 10, true, { title: 'مارکتینو' }],
  })
  @IsDefined()
  value!: any;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'آیا این تنظیم از API عمومی قابل دریافت باشد؟',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isPublic?: boolean;
}

// ویرایش تنظیم
export class UpdateSiteSettingDto extends PartialType(CreateSiteSettingDto) {}

// فیلتر تنظیمات پنل مدیریت
export class GetAllGroupAdminDto {
  @ApiPropertyOptional({
    example: 'general',
    description: 'فقط تنظیمات متعلق به این گروه را برگردان.',
  })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'در صورت true بودن، مقدار value نیز در خروجی قرار می‌گیرد.',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  detail?: boolean;
}