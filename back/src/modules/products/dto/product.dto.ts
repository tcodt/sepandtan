import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsNumber, IsObject, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ProductCondition, StatusProduct } from '../../../generated/prisma/enums.js';
import { Prisma } from '../../../generated/prisma/client.js';
const emptyToUndefined = Transform(({ value }) => (value === '' ? undefined : value));

export class CreateProductDto {
  @ApiPropertyOptional({ description: 'آدرس عکس‌های آپلودشده', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiProperty() @IsString() @MaxLength(300) title!: string;
  @ApiProperty() @IsString() @MaxLength(200) slug!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() categoryId!: string;

  @ApiPropertyOptional() @IsOptional() @emptyToUndefined @IsString() brandId?: string;

  @ApiPropertyOptional({ description: 'بارکد ۸ تا ۱۴ رقمی؛ ضد تکرار محصول' })
  @IsOptional()
  @emptyToUndefined
  @Matches(/^\d{8,14}$/, { message: 'بارکد باید ۸ تا ۱۴ رقم باشد' })
  gtin?: string;

  @ApiPropertyOptional({ enum: ProductCondition })
  @IsOptional()
  @IsEnum(ProductCondition)
  condition?: ProductCondition;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) metaTitle?: string;

  @ApiPropertyOptional({ description: 'محتوای JSON' })
  @IsOptional()
  content?: Prisma.InputJsonValue;

  @ApiPropertyOptional({ example: { headers: ['ویژگی', 'مقدار'], rows: [['رنگ', 'مشکی']] } })
  @IsOptional()
  @IsObject()
  productTable?: Prisma.InputJsonValue;

  @ApiPropertyOptional({ description: 'فقط ادمین: فروشگاه ثبت‌کننده' })
  @IsOptional()
  @IsString()
  storeId?: string;

  @ApiPropertyOptional({ description: 'محصول به صورت دیجیتال است یا خیر' })
  @IsOptional()
  @IsBoolean()
  isDigital?: boolean;

  @ApiPropertyOptional({ description: 'لینک فایل' })
  @IsOptional()
  @IsString()
  digitalFile?: string;

  @ApiPropertyOptional({ description: 'آیدی کشور سازنده محصول' })
  @IsOptional()
  @IsString()
  countriesId?: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) { }

export class ProductFilterDto {
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional({ description: 'شناسه فروشگاه' }) @IsOptional() @IsString() seller?: string;
  @ApiPropertyOptional({ description: 'فقط موجودها: true' }) @IsOptional() @IsString() inStock?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() minPrice?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() maxPrice?: number;
  @ApiPropertyOptional({ enum: ['price_asc', 'price_desc', 'newest', 'oldest', 'popular', 'rating'] })
  @IsOptional() @IsString() sort?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsNumber() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 12 }) @IsOptional() @Type(() => Number) @IsNumber() @Min(1) limit?: number;
}

export class SetStatusDto {
  @ApiPropertyOptional({ enum: StatusProduct })
  @IsOptional()
  @IsEnum(StatusProduct)
  status!: StatusProduct;
}