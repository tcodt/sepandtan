import { Controller, Get, Post, Put, Delete, Body, Param, Query, Patch, HttpCode, HttpStatus, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProductsService } from './products.service.js';
import { CreateProductDto, UpdateProductDto, ProductFilterDto } from './dto/product.dto.js';
import { Public, StaffOnly, StoreOnly } from '../../common/decorators/authed.decorattors.js';
import { ProductSearchDto } from './dto/product.search.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import  type { AuthUser } from '../../common/types/auth-user.js';
import { CountersService } from '../counters/counters.service.js';
import { StatusProduct } from '../../generated/prisma/enums.js';
import { ClientFingerprint } from '../../common/utils/client-fingerprint.decorator.js';


@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService, private readonly counters: CountersService) {}

  @Get()
  @ApiOperation({ summary: 'لیست محصولات با فیلتر (عمومی)' })
  findAll(@Query() filters: ProductFilterDto) {
    return this.productsService.findAll(filters);
  }

  // ── مسیرهای ثابت باید قبل از :slug بیایند ──
  @Get('admin')
  @StoreOnly()
  @ApiOperation({ summary: 'لیست محصولات پنل (ادمین: همه، فروشنده: مربوط به خودش)' })
  getProducts(@Query() query: ProductSearchDto, @CurrentUser() user: AuthUser) {
    return this.productsService.getProducts(query, user);
  }

  @Patch('admin/:id/approve')
  @StaffOnly()
  @ApiOperation({ summary: 'تأیید محصول' })
  approve(@Param('id') id: string) {
    return this.productsService.approveProduct(id);
  }

  @Patch('admin/:id/status')
  @StaffOnly()
  @ApiOperation({ summary: 'تغییر وضعیت محصول' })
  setStatus(@Param('id') id: string, @Body('status') status: StatusProduct) {
    return this.productsService.setStatus(id, status);
  }

  @Patch('admin/:id/feature')
  @StaffOnly()
  @ApiOperation({ summary: 'ویژه کردن / خارج کردن' })
  feature(@Param('id') id: string) {
    return this.productsService.featureProduct(id);
  }

  @Get('admin/:id')
  @StoreOnly()
  @ApiOperation({ summary: 'جزئیات محصول برای پنل' })
  getProductAdmin(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.productsService.findOne(id, user);
  }

  @Public()
  @Post('view/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'ثبت بازدید (عمومی)' })
  trackView(@Param('id', ParseUUIDPipe) id: string, @ClientFingerprint() fp: string | null): void {
    void this.counters.trackProductView(id, fp);
  }

  @Public()
  @Get(':slug/related')
  @ApiOperation({ summary: 'محصولات مرتبط' })
  getRelated(@Param('slug') slug: string) {
    return this.productsService.getRelatedBySlug(slug);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'جزئیات محصول (عمومی)' })
  findBySlug(@Param('slug') slug: string) {
    return this.productsService.findBySlug(slug);
  }

  @Post()
  @StoreOnly()
  @ApiOperation({ summary: 'ثبت محصول جدید در کاتالوگ (pending تا تأیید ادمین)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProductDto) {
    return this.productsService.create(user, dto);
  }

  @Put(':id')
  @StoreOnly()
  @ApiOperation({ summary: 'ویرایش محصول' })
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(user, id, dto);
  }

  @Delete(':id')
  @StoreOnly()
  @ApiOperation({ summary: 'حذف محصول' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.productsService.delete(user, id);
  }
}
