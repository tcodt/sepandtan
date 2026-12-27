import { Global, Module } from '@nestjs/common';
import { EmailService } from './email.service.js';
import { AuthModule } from '../auth/auth.module.js';

@Global()
@Module({
  imports: [AuthModule],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule { }
