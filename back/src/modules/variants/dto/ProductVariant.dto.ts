// dto/ProductVariant.dto.ts

import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  ArrayMaxSize,
  MaxLength,
  IsUUID,
  IsNotEmpty,
} from 'class-validator';

import { Transform, Type } from 'class-transformer';

import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
  OmitType,
} from '@nestjs/swagger';

// مقدار یک ویژگی برای تنوع
export class CreateAttributeValueDto {
  @ApiProperty({
    example: 'uuid-attribute-size',
    description: 'شناسه تعریف ویژگی؛ مانند شناسه ویژگی سایز',
  })
  @IsString()
  @IsNotEmpty()
  attributeId!: string;

  @ApiProperty({
    example: 'XL',
    description: 'مقدار ویژگی؛ مانند XL، قرمز یا چرم',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  value!: string;
}

// ساخت تنوع محصول
export class CreateProductVariantDto {
  @ApiProperty({
    example: 'مشکی - XL',
    description: 'نام نمایشی تنوع محصول',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @ApiProperty({
    example: 'uuid-product',
    description: 'شناسه محصولی که این تنوع برای آن ساخته می‌شود',
  })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiPropertyOptional({
    example: 'uuid-color',
    nullable: true,
    description: 'شناسه رنگ انتخاب‌شده؛ در صورت نداشتن رنگ null ارسال شود.',
  })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  colorId?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/variant-black.jpg',
    description: 'تصویر اختصاصی این تنوع',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    type: [CreateAttributeValueDto],
    example: [
      {
        attributeId: 'uuid-size',
        value: 'XL',
      },
      {
        attributeId: 'uuid-material',
        value: 'Cotton',
      },
    ],
    description: 'ویژگی‌های این تنوع؛ هر attributeId فقط یک بار مجاز است. حداکثر ۱۰ ویژگی.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CreateAttributeValueDto)
  attributes?: CreateAttributeValueDto[];
}

// ویرایش تنوع
export class UpdateProductVariantDto extends PartialType(
  OmitType(CreateProductVariantDto, ['productId'] as const),
) {}