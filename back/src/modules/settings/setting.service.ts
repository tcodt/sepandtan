import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    CreateSiteSettingDto,
    GetAllGroupAdminDto,
    UpdateSiteSettingDto,
} from './dto/setting.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class SettingService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly configService: ConfigService,
    ) { }
    // دریافت تنظیمات یک گروه در پنل مدیریت
    async getAllAdmin(query: GetAllGroupAdminDto) {
        const { detail = true, group } = query;

        const where: Prisma.SiteSettingWhereInput = {
            ...(group && { group }),
        };

        return this.prisma.siteSetting.findMany({
            where,
            select: {
                id: true,
                key: true,
                group: true,
                isPublic: true,
                updatedAt: true,
                ...(detail && { value: true }),
            },
            orderBy: {
                key: 'asc',
            },
        });
    }

    // دریافت یک تنظیم در پنل مدیریت
    async getKeyAdmin(key: string) {
        const setting = await this.prisma.siteSetting.findUnique({
            where: { key },
        });

        if (!setting) {
            throw new NotFoundException('تنظیم موردنظر یافت نشد');
        }

        return setting;
    }

    // ایجاد یا ویرایش تنظیم
    async upsert(dto: CreateSiteSettingDto) {
        return this.prisma.siteSetting.upsert({
            where: {
                key: dto.key,
            },
            create: {
                key: dto.key,
                group: dto.group ?? 'general',
                value: dto.value,
                isPublic: dto.isPublic ?? true,
            },
            update: {
                value: dto.value,
                ...(dto.group !== undefined && { group: dto.group }),
                ...(dto.isPublic !== undefined && { isPublic: dto.isPublic }),
            },
        });
    }

    // دریافت تنظیمات عمومی یک گروه
    async getPublicByGroups(group: string) {
        const items = await this.prisma.siteSetting.findMany({
            where: {
                group,
                isPublic: true,
            },
            select: {
                key: true,
                value: true,
            },
            orderBy: {
                key: 'asc',
            },
        });

        return items.reduce((acc, item) => {
            acc[item.key] = item.value;
            return acc;
        }, {} as Record<string, any>);
    }

    // دریافت یک تنظیم عمومی با کلید
    async getPublicKey(key: string) {
        const setting = await this.prisma.siteSetting.findFirst({
            where: {
                key,
                isPublic: true,
            },
            select: {
                key: true,
                value: true,
            },
        });

        if (!setting) {
            throw new NotFoundException('تنظیم عمومی موردنظر یافت نشد');
        }

        return setting;
    }

    async getByKey(key: string) {
        const setting = await this.prisma.siteSetting.findUnique({ where: { key } });
        if (!setting) throw new NotFoundException('تنظیمات یافت نشد');
        return setting;
    }

    async delete(key: string) {
        await this.getByKey(key);
        return this.prisma.siteSetting.delete({ where: { key } });
    }
}