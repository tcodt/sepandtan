import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CreateProductVariantDto, UpdateProductVariantDto } from './dto/ProductVariant.dto.js';
import { VariantsService } from './variants.service.js';
import { AttributeDefinitionDto, AttributeDefinitionSearch } from './dto/AttributeDefinition.dto.js';
import  type { AuthUser } from '../../common/types/auth-user.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { StoreOnly } from '../../common/decorators/authed.decorattors.js';

@ApiTags('Variants')
@Controller('variants')
export class VariantsController {
  constructor(private readonly variantsService: VariantsService) {}

  @Post()
  @StoreOnly()
  @ApiOperation({ summary: 'ساخت تنوع (اگر وجود داشته باشد همان برگردانده می‌شود)' })
  createVariant(@CurrentUser() user: AuthUser, @Body() dto: CreateProductVariantDto) {
    return this.variantsService.createVariant(user, dto);
  }

  // مسیرهای ثابت قبل از :id
  @Get('attribute-definition')
  @StoreOnly()
  getAttributeDefinition(@Query() query: AttributeDefinitionSearch) {
    return this.variantsService.getAttributeDefinition(query);
  }

  @Post('attribute-definition')
  @StoreOnly()
  createAttributeDefinition(@Body() body: AttributeDefinitionDto) {
    return this.variantsService.createAttributeDefinition(body);
  }

  @Put('attribute-definition/:id')
  @StoreOnly()
  updateAttributeDefinition(@Param('id') id: string, @Body() body: AttributeDefinitionDto) {
    return this.variantsService.updateAttributeDefinition(id, body);
  }

  @Delete('attribute-definition/:id')
  @StoreOnly()
  deleteAttributeDefinition(@Param('id') id: string) {
    return this.variantsService.deleteAttributeDefinition(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'تنوع‌های یک محصول (بدون قیمت؛ قیمت در /offers/product/:id)' })
  getVariants(@Param('id') id: string) {
    return this.variantsService.getVariants(id);
  }

  @Put(':variantId')
  @StoreOnly()
  updateVariant(@CurrentUser() user: AuthUser, @Param('variantId') variantId: string, @Body() dto: UpdateProductVariantDto) {
    return this.variantsService.updateVariant(user, variantId, dto);
  }

  @Delete(':variantId')
  @StoreOnly()
  deleteVariant(@CurrentUser() user: AuthUser, @Param('variantId') variantId: string) {
    return this.variantsService.deleteVariant(user, variantId);
  }
}
