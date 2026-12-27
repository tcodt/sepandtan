// seo.dto.ts

import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  IsObject,
  Min,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
} from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { ToBoolean } from '../../store/dto/store.dto.js';
import { QueryDefaultDto } from '../../../common/dtos/query.defualt.dto.js';

export class CreateSeoDto {
  @ApiProperty({
    example: '/products/mobile',
    description: 'مسیر یکتای صفحه؛ با / شروع شود.',
  })
  @IsString()
  pagePath!: string;

  // محتوای صفحه
  @ApiPropertyOptional({
    example: 'فروشگاه مارکتینو | خرید آنلاین موبایل',
    description: 'عنوان نمایشی صفحه',
  })
  @IsOptional()
  @IsString()
  pageTitle?: string;

  @ApiPropertyOptional({
    example: '## خرید موبایل\n\nمشاهده جدیدترین گوشی‌ها...',
    description: 'محتوای اصلی صفحه با فرمت Markdown',
  })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'آیا صفحه منتشر شده و برای عموم قابل مشاهده باشد؟',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'آیا لینک صفحه در فوتر سایت نمایش داده شود؟',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  showInFooter?: boolean;

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    description: 'ترتیب نمایش صفحه در فوتر؛ عدد کمتر زودتر نمایش داده می‌شود.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  // اطلاعات SEO
  @ApiPropertyOptional({
    example: 'خرید موبایل | مارکتینو',
    description: 'عنوان صفحه برای موتورهای جستجو (Title Tag)',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: 'خرید انواع گوشی موبایل با بهترین قیمت و ارسال سریع.',
    description: 'توضیحات متا (Meta Description)',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'خرید موبایل, گوشی, سامسونگ, اپل',
    description: 'کلمات کلیدی صفحه',
  })
  @IsOptional()
  @IsString()
  keywords?: string;

  @ApiPropertyOptional({
    example: 'خرید موبایل از مارکتینو',
    description: 'عنوان هنگام اشتراک‌گذاری در شبکه‌های اجتماعی',
  })
  @IsOptional()
  @IsString()
  ogTitle?: string;

  @ApiPropertyOptional({
    example: 'جدیدترین گوشی‌های بازار را در مارکتینو ببینید.',
    description: 'توضیحات هنگام اشتراک‌گذاری در شبکه‌های اجتماعی',
  })
  @IsOptional()
  @IsString()
  ogDescription?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/seo/mobile.jpg',
    description: 'تصویر اشتراک‌گذاری صفحه (Open Graph Image)',
  })
  @IsOptional()
  @IsString()
  ogImage?: string;

  @ApiPropertyOptional({
    example: 'https://marketino.com/products/mobile',
    description: 'آدرس اصلی و ترجیحی صفحه (Canonical URL)',
  })
  @IsOptional()
  @IsString()
  canonical?: string;

  @ApiPropertyOptional({
    example: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'خرید موبایل',
    },
    description: 'اطلاعات ساختاریافته صفحه با فرمت JSON-LD',
    type: Object,
  })
  @IsOptional()
  @IsObject()
  jsonLd?: Record<string, any>;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'در صورت true بودن، صفحه نباید توسط موتورهای جستجو ایندکس شود.',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  noIndex?: boolean;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'در صورت true بودن، موتورهای جستجو نباید لینک‌های صفحه را دنبال کنند.',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  noFollow?: boolean;
}

export class UpdateSeoDto extends PartialType(CreateSeoDto) {}

export class SearchSeoDto extends QueryDefaultDto {
  @ApiPropertyOptional({
    example: 'mobile',
    description: 'جستجو در مسیر، عنوان صفحه و توضیحات',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: false, description: 'فیلتر صفحات دارای noIndex' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  noIndex?: boolean;

  @ApiPropertyOptional({ example: false, description: 'فیلتر صفحات دارای noFollow' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  noFollow?: boolean;

  @ApiPropertyOptional({ example: true, description: 'فیلتر وضعیت انتشار صفحه' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ example: true, description: 'فیلتر نمایش در فوتر' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  showInFooter?: boolean;
}

export class GetSeoDto {
  @ApiProperty({
    example: '/products/mobile',
    description: 'مسیر کامل صفحه‌ای که اطلاعات SEO آن درخواست شده است.',
  })
  @IsString()
  pagePath!: string;
}