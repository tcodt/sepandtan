import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module.js';
import { OffersController } from './offers.controller.js';
import { OffersService } from './offers.service.js';


@Module({
  imports: [ProductsModule],
  controllers: [OffersController],
  providers: [OffersService],
  exports: [OffersService],
})
export class OffersModule {}
