import { Module } from '@nestjs/common';
import { CountersModule } from '../counters/counters.module.js';
import { SettingController } from './setting.controller.js';
import { BannerController } from './banner.controller.js';
import { SeoController } from './seo.controller.js';
import { SeoService } from './seo.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { BannersService } from './banner.service.js';
import { SettingService } from './setting.service.js';


@Module({
    imports: [CountersModule],
    controllers: [SettingController, BannerController, SeoController],
    providers: [SettingService, BannersService, PrismaService, SeoService],
    exports: [SettingService, BannersService, SeoService],
})
export class SettingModule { }