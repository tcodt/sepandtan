import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModules } from './common/config/config.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UserModule } from './modules/user/user.module.js';
import { BankAccountModule } from './modules/bankAccount/bank_account.module.js';
import { BrandsModule } from './modules/brand/brand.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { ColorsModule } from './modules/colors/colors.module.js';
import { DiscountsModule } from './modules/discounts/discounts.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { ProvinceModule } from './modules/province/province.module.js';
import { ReportModule } from './modules/report/report.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { ShippingModule } from './modules/shipping/shipping.module.js';
import { StoreModule } from './modules/store/store.module.js';
import { TicketModule } from './modules/tickets/ticket.module.js';
import { VariantsModule } from './modules/variants/variants.module.js';
import { WalletModule } from './modules/wallet/wallet.module.js';
import { WishlistModule } from './modules/wishlist/wishlist.module.js';
import { RedisModules } from './modules/redis/redis.module.js';
import { DiscountQueueModule } from './modules/queues/discount/discount-queue.module.js';
import { AddressesModule } from './modules/addresse/addresses.module.js';
import { CountryModule } from './modules/country/country.module.js';
import { AdminsModule } from './modules/admin/admin.module.js';
import { CoachModule } from './modules/coach/coach.module.js';
import { DietModule } from './modules/diet/diet.module.js';
import { WorkoutModule } from './modules/workout/workout.module.js';
import { SubscriptionModule } from './modules/subscription/subscription.module.js';
import { LogModule } from './modules/log/log.module.js';
import { SettlementQueueModule } from './modules/queues/settlement/settlement-queue.module.js';
import { ServiceOrderModule } from './modules/service-order/service-order.module.js';
import { PlanRequestModule } from './modules/request/plan-request.module.js';
import { ThrottlerModule, seconds } from '@nestjs/throttler';
import { RedisThrottlerStorage } from '@nestjs-redis/throttler-storage';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  RedisModule as ThrottlerRedisModule,
  RedisToken,
} from '@nestjs-redis/client';

import {
  RedisModule as IoredisRedisModule,
} from '@songkeys/nestjs-redis';
import { SettingModule } from './modules/settings/setting.module.js';
@Module({
  imports: [
    IoredisRedisModule.forRoot({
      readyLog: true,
      errorLog: true,
      config: {
        url: process.env.REDIS_URL ?? 'redis://localhost:6379',
        maxRetriesPerRequest: 2,
        retryStrategy: (times: number) =>
          Math.min(times * 500, 5000),
      },
    }),
    ThrottlerModule.forRootAsync({
      imports: [
        ThrottlerRedisModule.forRoot({
          options: {
            url: process.env.REDIS_URL ?? 'redis://localhost:6379',
          },
        }),
      ],
      inject: [RedisToken()],
      useFactory: (redis) => ({
        throttlers: [{ name: 'default', ttl: seconds(60), limit: 120 }],
        storage: new RedisThrottlerStorage(redis),
      }),
    }),
    PrismaModule,
    RedisModules,
    ConfigModules,
    DiscountQueueModule,
    SettlementQueueModule,
    SubscriptionModule,
    SettingModule,
    AuthModule, // ورود
    UserModule, // کاربران
    AddressesModule, // آدرس
    StoreModule, // فروشنده
    CategoriesModule, // دسته
    ColorsModule, // رنگ
    BrandsModule, // برند
    ProvinceModule, // شهر
    MediaModule, // رسانه
    DiscountsModule, // تخفیف
    WalletModule, // کیف پول
    BankAccountModule, // بانک
    ShippingModule, // ارسال کالا
    ProductsModule, // محصولات
    VariantsModule, // تنوع محصولات
    WishlistModule, // علاقه مندی
    CartModule, // سبد خرید
    OrdersModule, // ثبت سفارش
    TicketModule, // ثبت تیکت پشتیبانی
    ReviewsModule, // نظرات
    ReportModule, // گزارشات
    CountryModule, //  کشور ها
    AdminsModule,
    CoachModule,
    SubscriptionModule,
    WorkoutModule,
    DietModule,
    PlanRequestModule,
    LogModule,
    ServiceOrderModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard, // روی تقریباً همه endpointها اعمال می‌شود
    },
  ],
})
export class AppModule { }
