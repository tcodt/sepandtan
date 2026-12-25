import { Module } from '@nestjs/common';
import { VariantsController } from './variants.controller.js';
import { VariantsService } from './variants.service.js';
import { ProductsModule } from '../products/products.module.js';

@Module({
  imports: [ProductsModule],
  controllers: [VariantsController],
  providers: [VariantsService],
  exports: [VariantsService],
})
export class VariantsModule {}
