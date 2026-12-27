import { Module } from '@nestjs/common';
import { OffersModule } from '../offers/offers.module.js';
import { DiscountQueueModule } from '../queues/discount/discount-queue.module.js';
import { DiscountsController } from './discounts.controller.js';
import { DiscountsService } from './discounts.service.js';
import { AuthModule } from '../auth/auth.module.js';


@Module({
  imports: [DiscountQueueModule, OffersModule, AuthModule],
  controllers: [DiscountsController],
  providers: [DiscountsService],
  exports: [DiscountsService],
})
export class DiscountsModule { }
