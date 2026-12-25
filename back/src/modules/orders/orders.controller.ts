import { Body, Controller, Get, Headers, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service.js';
import {
  AdminMarkPaymentDto, CreateCheckoutDto, SearchCheckouts, SearchOrders, UpdateCheckoutDto, UpdateOrderStatusDto,
} from './dto/order.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AccessTokenGuard } from '../auth/guard/access-token.guard.js';
import type { AuthUser } from '../../common/types/auth-user.js';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(AccessTokenGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) { }

  @Post()
  @ApiOperation({ summary: 'ثبت سفارش (هدر اختیاری Idempotency-Key)' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCheckoutDto, @Headers('idempotency-key') idemKey?: string) {
    return this.orders.createCheckout(userId, dto, idemKey?.slice(0, 100));
  }

  @Post('preview')
  @ApiOperation({ summary: 'پیش‌نمایش قیمت نهایی با تخفیف و ارسال (چیزی ثبت نمی‌شود)' })
  preview(@CurrentUser('id') userId: string, @Body() dto: CreateCheckoutDto) {
    return this.orders.preview(userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'سفارش‌های من' })
  my(@CurrentUser('id') userId: string, @Query() q: SearchCheckouts) {
    return this.orders.getMyCheckouts(userId, q);
  }

  // ── مسیرهای ثابت قبل از :id ──
  @Get('admin')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'لیست checkoutها (ادمین)' })
  adminCheckouts(@Query() q: SearchCheckouts) {
    return this.orders.getAdminCheckouts(q);
  }

  @Get('admin/order')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'لیست سفارش‌های فروشگاه‌ها (ادمین)' })
  adminOrders(@Query() q: SearchOrders) {
    return this.orders.getAdminOrders(q);
  }

  @Patch('admin/mark-paid/:id')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'ادمین: ثبت پرداخت کارت‌به‌کارت یا نقدی' })
  markPaid(@Param('id') id: string, @Body() dto: AdminMarkPaymentDto) {
    return this.orders.adminMarkPayment(id, dto);
  }

  @Get('store/:id')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'سفارش‌های فروشگاه (فقط فروشگاه خودت)' })
  storeOrders(@Param('id') storeId: string, @Query() q: SearchOrders) {
    return this.orders.getStoreOrders(storeId, q);
  }

  @Get('id/:id')
  @ApiOperation({ summary: 'جزئیات checkout (مالک یا ادمین)' })
  checkoutDetail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.getCheckoutDetail(user, id);
  }

  @Get('order/:id')
  @ApiOperation({ summary: 'جزئیات سفارش فروشگاه (خریدار، فروشنده‌ی همان سفارش، ادمین)' })
  orderDetail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.getOrderDetail(user, id);
  }

  @Put('edit/:id')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'تغییر وضعیت سفارش فروشگاه (processing → shipped → delivered)' })
  updateStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.updateOrderStatus(user, id, dto);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'لغو سفارش پرداخت‌نشده' })
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.cancelCheckout(user, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'ویرایش آدرس تحویل' })
  updateShipping(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCheckoutDto) {
    return this.orders.updateCheckoutShipping(user, id, dto);
  }
}
