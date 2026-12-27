// banner.dto.ts

import {
  IsString,
  IsOptional,
  IsBoolean,
  Min,
  IsInt,
  IsArray,
  IsDateString,
  IsEnum,
  IsUrl,
} from 'class-validator';
import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';

import { QueryDefaultDto } from '../../../common/dtos/query.defualt.dto.js';
import { BannerPosition } from '../../../generated/prisma/enums.js';
import { ToBoolean } from '../../store/dto/store.dto.js';

export class CreateBannerDto {
  @ApiProperty({ example: 'ارسال رایگان', description: 'عنوان اصلی بنر' })
  @IsString()
  title!: string;

  @ApiProperty({
    example: 'https://cdn.example.com/banner.jpg',
    description: 'آدرس تصویر دسکتاپ',
  })
  @IsUrl()
  image!: string;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/banner-mobile.jpg',
    description: 'آدرس تصویر موبایل؛ در صورت خالی بودن می‌توان از تصویر دسکتاپ استفاده کرد.',
  })
  @IsOptional()
  @IsUrl()
  imageMobile?: string;

  @ApiPropertyOptional({ example: 'ارسال رایگان برای خریدهای بالای یک میلیون تومان' })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({
    example: '/products',
    description: 'مسیر داخلی یا آدرس مقصد با کلیک روی بنر',
  })
  @IsOptional()
  @IsString()
  link?: string;

  @ApiPropertyOptional({ example: 'مشاهده محصولات' })
  @IsOptional()
  @IsString()
  ctaText?: string;

  @ApiPropertyOptional({ example: '#ffffff', description: 'رنگ متن دکمه به صورت HEX' })
  @IsOptional()
  @IsString()
  ctaColor?: string;

  @ApiPropertyOptional({ example: '#ff5722', description: 'رنگ پس‌زمینه دکمه به صورت HEX' })
  @IsOptional()
  @IsString()
  ctaBg?: string;

  @ApiPropertyOptional({ example: 'جشنواره نوروز', description: 'نام کمپین تبلیغاتی' })
  @IsOptional()
  @IsString()
  campaign?: string;

  @ApiProperty({
    enum: BannerPosition,
    isArray: true,
    example: [BannerPosition.HOME, BannerPosition.PRODUCT],
    description: 'موقعیت‌های نمایش بنر. حداقل یک موقعیت باید انتخاب شود.',
  })
  @IsArray()
  @IsEnum(BannerPosition, { each: true })
  position!: BannerPosition[];

  @ApiPropertyOptional({ example: 1, minimum: 0, description: 'اولویت نمایش؛ عدد کمتر زودتر نمایش داده می‌شود.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: true, description: 'فعال یا غیرفعال بودن بنر' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: '2026-12-30T00:00:00.000Z',
    description: 'زمان شروع نمایش؛ در صورت خالی بودن محدودیت شروع ندارد.',
  })
  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @ApiPropertyOptional({
    example: '2027-01-15T23:59:59.000Z',
    description: 'زمان پایان نمایش؛ در صورت خالی بودن محدودیت پایان ندارد.',
  })
  @IsOptional()
  @IsDateString()
  endsAt?: string;
}

export class UpdateBannerDto extends PartialType(CreateBannerDto) { }

export class SearchBannerDto extends QueryDefaultDto {
  @ApiPropertyOptional({ example: 'ارسال رایگان', description: 'جستجو در عنوان و زیرعنوان' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'فیلتر وضعیت فعال بودن بنر',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;
}

export class GetBannerDto {
  @ApiPropertyOptional({
    enum: BannerPosition,
    isArray: true,
    example: [BannerPosition.HOME, BannerPosition.PRODUCT],
    description: 'موقعیت‌های موردنظر برای دریافت بنر. چند مقدار با تکرار پارامتر یا کاما قابل ارسال است.',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (Array.isArray(value)) {
      return value.flatMap((item) =>
        typeof item === 'string' ? item.split(',').map((v) => v.trim()).filter(Boolean) : [],
      );
    }

    if (typeof value === 'string') {
      return value.split(',').map((v) => v.trim()).filter(Boolean);
    }

    return [];
  })
  @IsArray()
  @IsEnum(BannerPosition, { each: true })
  positions?: BannerPosition[];
}