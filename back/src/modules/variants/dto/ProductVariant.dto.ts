import { IsString, IsOptional, IsArray, ValidateNested, ArrayMaxSize, MaxLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType, OmitType } from '@nestjs/swagger';

export class CreateAttributeValueDto {
  @ApiProperty({ description: 'شناسه ویژگی' })
  @IsString()
  attributeId!: string;

  @ApiProperty({ description: 'مقدار ویژگی', example: 'XL' })
  @IsString()
  @MaxLength(100)
  value!: string;
}

/** تنوع = هویت کاتالوگی (رنگ + ویژگی‌ها). قیمت و موجودی در Offer است، نه اینجا */
export class CreateProductVariantDto {
  @ApiProperty({ example: 'مشکی - XL' })
  @IsString()
  @MaxLength(200)
  name!: string;

  @ApiProperty({ description: 'شناسه محصول' })
  @IsString()
  productId!: string;

  @ApiPropertyOptional({ description: 'شناسه رنگ', example: 'id-qwd154-...' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  colorId?: string | null;

  @ApiPropertyOptional({ description: 'آدرس تصویر' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ type: [CreateAttributeValueDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CreateAttributeValueDto)
  attributes?: CreateAttributeValueDto[];
}

export class UpdateProductVariantDto extends PartialType(OmitType(CreateProductVariantDto, ['productId'] as const)) { }
