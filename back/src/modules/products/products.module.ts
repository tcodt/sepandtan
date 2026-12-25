/**
 * ProductsModule - ماژول مدیریت محصولات
 */
import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { CountersModule } from '../counters/counters.module.js';

@Module({
  imports: [CountersModule],
  controllers: [ProductsController,],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule { }
