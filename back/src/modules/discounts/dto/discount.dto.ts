import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsDateString, Min, MaxLength, IsEnum, IsBoolean, IsArray, IsIn, IsInt, Matches } from 'class-validator';
import { Type } from 'class-transformer';

import { QueryDefaultDto } from '../../../common/dtos/query.defualt.dto.js';
import { DiscountType, StatusDiscount } from '../../../generated/prisma/enums.js';
import { ToBoolean } from '../../store/dto/store.dto.js';

export class CreateDiscountDto {
  @ApiProperty({ description: 'کد تخفیف' })
  @IsString()
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9_-]{3,50}$/, { message: 'کد فقط حروف انگلیسی، عدد، - و _ (حداقل ۳ کاراکتر)' })
  code!: string;

  @ApiProperty({ enum: DiscountType })
  @IsEnum(DiscountType, { message: 'نوع تخفیف نامعتبر است' })
  type!: DiscountType;

  @ApiProperty({ description: 'مقدار (درصد یا تومان)' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value!: number;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxDiscount?: number;
  @ApiPropertyOptional({ description: '۰ = نامحدود' }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) usageLimit?: number;
  @ApiPropertyOptional({ description: '۰ = نامحدود' }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) perUserLimit?: number;

  @ApiProperty() @IsDateString() startsAt!: string;
  @ApiProperty() @IsDateString() endsAt!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;

  @ApiProperty({ enum: StatusDiscount })
  @IsEnum(StatusDiscount, { message: 'نوع تخفیف نامعتبر است' })
  status!: StatusDiscount;

  /** قبلاً storeId بود. فروشنده نیازی به ارسال ندارد؛ ادمین برای STORE/PRODUCT می‌فرستد */
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  storeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  coachIds?: string[];
}

export class UpdateDiscountDto extends PartialType(CreateDiscountDto) { }

export class SearchDiscountDto extends QueryDefaultDto {
  @IsOptional() @ApiProperty({ required: false }) @IsString() code?: string;
  @IsOptional() @IsEnum(DiscountType) type?: DiscountType;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'PRODUCT' })
  @IsOptional()
  @IsIn([...Object.values(StatusDiscount), 'All'], { message: 'نوع تخفیف نامعتبر است' })
  status?: StatusDiscount | 'All';

  @ApiPropertyOptional() @IsOptional() @IsString() userId?: string;
}
