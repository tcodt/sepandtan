/**
 * ProductsModule - ماژول مدیریت محصولات
 */
import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { CountersModule } from '../counters/counters.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [CountersModule, AuthModule],
  controllers: [ProductsController,],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule { }
