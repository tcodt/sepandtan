import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum, IsOptional, IsString, IsUUID, IsNumber, IsInt,
  Min, Max, MaxLength, IsArray, ArrayMinSize, ArrayMaxSize,
  ValidateNested,
} from 'class-validator';
import { OfferStatus } from '../../../generated/prisma/enums.js';
import { CreateAttributeValueDto } from '../../variants/dto/ProductVariant.dto.js';

const emptyToNull = Transform(({ value }) => (value === '' ? null : value));

export class CreateOfferDto {
  @ApiProperty({ description: 'شناسه تنوع (variant) کاتالوگ', example: 'a1b2c3d4-...' })
  @IsUUID()
  variantId!: string;

  @ApiProperty({ description: 'قیمت فروشنده (تومان)', example: 250000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(9_999_999_999)
  price!: number;

  @ApiProperty({ description: 'موجودی', example: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  quantity!: number;

  @ApiPropertyOptional({
    description: 'شناسه تخفیف محصول (فقط تخفیف PRODUCT متعلق به همین فروشگاه)',
    nullable: true,
  })
  @IsOptional()
  @emptyToNull
  @IsUUID()
  discountId?: string | null;

  @ApiPropertyOptional({ enum: OfferStatus, description: 'وضعیت Offer (پیش‌فرض ACTIVE)' })
  @IsOptional()
  @IsEnum(OfferStatus)
  status?: OfferStatus;

  @ApiPropertyOptional({ description: 'فقط ادمین: فروشگاه هدف' })
  @IsOptional()
  @IsString()
  storeId?: string;
}

export class UpdateOfferDto {
  @ApiPropertyOptional({ description: 'قیمت جدید (تومان)', example: 240000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(9_999_999_999)
  price?: number;

  @ApiPropertyOptional({ description: 'موجودی جدید', example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  quantity?: number;

  @ApiPropertyOptional({ description: 'کد داخلی فروشنده' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  sellerSku?: string;

  @ApiPropertyOptional({
    description: 'شناسه تخفیف جدید (null برای حذف تخفیف)',
    nullable: true,
  })
  @IsOptional()
  @emptyToNull
  @IsUUID()
  discountId?: string | null;

  @ApiPropertyOptional({ enum: OfferStatus, description: 'وضعیت جدید (SUSPENDED فقط برای ادمین)' })
  @IsOptional()
  @IsEnum(OfferStatus)
  status?: OfferStatus;
}

export class SearchMyOffersDto {
  @ApiPropertyOptional({ description: 'شماره صفحه', example: 1, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;

  @ApiPropertyOptional({ description: 'تعداد در هر صفحه', example: 20, default: 20, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;

  @ApiPropertyOptional({ enum: OfferStatus, description: 'فیلتر وضعیت' })
  @IsOptional() @IsEnum(OfferStatus) status?: OfferStatus;

  @ApiPropertyOptional({ description: 'جستجو در عنوان محصول' })
  @IsOptional() @IsString() search?: string;

  @ApiPropertyOptional({ description: 'فیلتر بر اساس شناسه محصول' })
  @IsOptional() @IsString() productId?: string;

  @ApiPropertyOptional({ description: 'فقط ادمین: فروشگاه هدف' })
  @IsOptional() @IsString() storeId?: string;
}

export class CatalogSearchDto {
  @ApiPropertyOptional({ description: 'عنوان محصول (حداقل ۲ حرف)', example: 'گوشی سامسونگ' })
  @IsOptional() @IsString() q?: string;

  @ApiPropertyOptional({ description: 'بارکد محصول', example: '1234567890123' })
  @IsOptional() @IsString() gtin?: string;

  @ApiPropertyOptional({ description: 'شناسه دسته‌بندی' })
  @IsOptional() @IsString() categoryId?: string;

  @ApiPropertyOptional({ description: 'حداکثر تعداد نتایج', example: 10, default: 10, maximum: 20 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20) limit?: number;

  @ApiPropertyOptional({ description: 'فقط ادمین: فروشگاه هدف' })
  @IsOptional() @IsString() storeId?: string;
}

export class SellItemDto {
  @ApiPropertyOptional({
    description: 'اگر تنوع از قبل در کاتالوگ وجود دارد، شناسه آن را بدهید',
    example: 'variant-uuid',
  })
  @IsOptional() @IsUUID() variantId?: string;

  @ApiPropertyOptional({
    description: 'شناسه رنگ (اگر تنوع جدید ساخته می‌شود)',
    nullable: true,
  })
  @IsOptional() @emptyToNull @IsString() colorId?: string | null;

  @ApiPropertyOptional({
    description: 'ویژگی‌های تنوع (اگر تنوع جدید ساخته می‌شود)',
    type: [CreateAttributeValueDto],
  })
  @IsOptional() @IsArray() @ArrayMaxSize(10)
  @ValidateNested({ each: true }) @Type(() => CreateAttributeValueDto)
  attributes?: CreateAttributeValueDto[];

  @ApiPropertyOptional({ description: 'نام تنوع (اختیاری، اگر ساخته شود)', example: 'مشکی - 128GB' })
  @IsOptional() @IsString() @MaxLength(200) name?: string;

  @ApiProperty({ description: 'قیمت فروشنده (تومان)', example: 250000 })
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(1) @Max(9_999_999_999)
  price!: number;

  @ApiProperty({ description: 'موجودی', example: 10 })
  @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000)
  quantity!: number;

  @ApiPropertyOptional({ description: 'کد داخلی فروشنده' })
  @IsOptional() @IsString() @MaxLength(64) sellerSku?: string;

  // ✅ تخفیف مخصوص همین آیتم
  @ApiPropertyOptional({
    description: 'شناسه تخفیف محصول (PRODUCT) همین فروشگاه برای این آیتم (اختیاری، می‌تواند با آیتم‌های دیگر متفاوت باشد)',
    nullable: true,
  })
  @IsOptional() @emptyToNull @IsUUID() discountId?: string | null;
}

export class SellOnProductDto {
  @ApiProperty({ description: 'شناسه محصول', example: 'product-uuid' })
  @IsUUID() productId!: string;

  @ApiPropertyOptional({
    description: 'فقط ادمین: فروشگاه هدف',
  })
  @IsOptional() @IsString() storeId?: string;

  @ApiProperty({
    description: 'لیست آیتم‌ها (هر آیتم یک تنوع با قیمت، موجودی و اختیاری تخفیف مخصوص خودش)',
    type: [SellItemDto],
  })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20)
  @ValidateNested({ each: true }) @Type(() => SellItemDto)
  items!: SellItemDto[];
}