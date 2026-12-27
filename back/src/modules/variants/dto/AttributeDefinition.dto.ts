// dto/AttributeDefinition.dto.ts

import {
  IsString,
  IsOptional,
  IsArray,
  IsBoolean,
  IsNotEmpty,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

// ساخت یا ویرایش تعریف ویژگی
export class AttributeDefinitionDto {
  @ApiProperty({
    example: 'size',
    description: 'کلید انگلیسی و یکتای ویژگی؛ برای استفاده در سیستم',
  })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiProperty({
    example: 'سایز',
    description: 'عنوان قابل نمایش ویژگی در پنل و فرانت',
  })
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiPropertyOptional({
    example: ['uuid-category-1', 'uuid-category-2'],
    type: [String],
    description: 'شناسه دسته‌بندی‌هایی که این ویژگی برای آن‌ها قابل استفاده است.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[];
}

// فیلتر دریافت تعریف ویژگی‌ها
export class AttributeDefinitionSearch {
  @ApiPropertyOptional({
    example: ['uuid-category-1', 'uuid-category-2'],
    type: [String],
    description: `
      فیلتر بر اساس شناسه دسته‌بندی.
      امکان ارسال چند مقدار با کاما یا تکرار پارامتر وجود دارد.
    `,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (Array.isArray(value)) {
      return value.flatMap((item) =>
        typeof item === 'string'
          ? item.split(',').map((id) => id.trim()).filter(Boolean)
          : [],
      );
    }

    if (typeof value === 'string') {
      return value.split(',').map((id) => id.trim()).filter(Boolean);
    }

    return undefined;
  })
  @IsArray()
  @IsString({ each: true })
  categoryId?: string[];

  @ApiPropertyOptional({
    example: 'سایز',
    description: 'جستجو در نام فارسی و کلید انگلیسی ویژگی',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'اگر true باشد فقط اطلاعات اصلی ویژگی‌ها بدون اطلاعات دسته‌بندی برمی‌گردد.',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  noDetail?: boolean;
}