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
  @ApiOperation({ summary: 'ثبت سفارش (هدر اختیاری Idempotency-Key) (User)' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCheckoutDto, @Headers('idempotency-key') idemKey?: string) {
    return this.orders.createCheckout(userId, dto, idemKey?.slice(0, 100));
  }

  @Post('preview')
  @ApiOperation({ summary: 'پیش‌نمایش قیمت نهایی با تخفیف و ارسال (چیزی ثبت نمی‌شود)  (User)' })
  preview(@CurrentUser('id') userId: string, @Body() dto: CreateCheckoutDto) {
    return this.orders.preview(userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'سفارش‌های من (ALL Role)' })
  my(@CurrentUser('id') userId: string, @Query() q: SearchCheckouts) {
    return this.orders.getMyCheckouts(userId, q);
  }

  // ── مسیرهای ثابت قبل از :id ──
  @Get('admin')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'لیست تسویه حساب (Admin)' })
  adminCheckouts(@Query() q: SearchCheckouts) {
    return this.orders.getAdminCheckouts(q);
  }

  @Get('admin/order')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'لیست سفارش‌های فروشگاه‌ها (Admin)' })
  adminOrders(@Query() q: SearchOrders) {
    return this.orders.getAdminOrders(q);
  }

  @Patch('admin/mark-paid/:id')
  @Roles('ADMIN', 'SUPERADMIN')
  @ApiOperation({ summary: 'ثبت پرداخت کارت‌ به‌کارت یا نقدی (Admin)' })
  markPaid(@Param('id') id: string, @Body() dto: AdminMarkPaymentDto) {
    return this.orders.adminMarkPayment(id, dto);
  }

  @Get('store/:id')
  @Roles('ADMIN', 'SUPERADMIN', 'STORE')
  @ApiOperation({ summary: 'سفارش‌های فروشگاه (Admin & Store)' })
  storeOrders(@Param('id') storeId: string, @Query() q: SearchOrders) {
    return this.orders.getStoreOrders(storeId, q);
  }

  @Get('id/:id')
  @ApiOperation({ summary: 'جزئیات checkout (مالک یا ادمین) (Admin & User)' })
  checkoutDetail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.getCheckoutDetail(user, id);
  }

  @Get('order/:id')
  @ApiOperation({ summary: 'جزئیات سفارش فروشگاه (خریدار، فروشنده‌ی همان سفارش، ادمین) (Admin & Store)' })
  orderDetail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.getOrderDetail(user, id);
  }

  @Put('edit/:id')
  @Roles('ADMIN', 'SUPERADMIN', 'STORE')
  @ApiOperation({ summary: 'تغییر وضعیت سفارش فروشگاه (processing → shipped → delivered) (Admin & Store)' })
  updateStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.updateOrderStatus(user, id, dto);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'لغو سفارش پرداخت‌ نشده (All Role)' })
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.cancelCheckout(user, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'ویرایش آدرس تحویل (All Role)' })
  updateShipping(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCheckoutDto) {
    return this.orders.updateCheckoutShipping(user, id, dto);
  }
}
