import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBannerDto, GetBannerDto, SearchBannerDto, UpdateBannerDto } from './dto/banner.dto.js';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import pagination from '../../common/utils/pagination.js';

@Injectable()
export class BannersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly configService: ConfigService,
    ) { }

    async getAll(query: SearchBannerDto) {
        const { isActive, limit, order, page = 1, search } = query
        const limitPage = Number(limit) || Number(this.configService.get('limit.setting'));
        const skip = (page - 1) * limitPage;
        const where: Prisma.BannerWhereInput = {};

        if (isActive || isActive !== undefined) where.isActive = isActive;
        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { subtitle: { contains: search, mode: 'insensitive' } },
            ]
        }
        const [banners, total] = await Promise.all([
            this.prisma.banner.findMany({
                where,
                skip, take: limitPage, orderBy: { createdAt: order },
            }),
            this.prisma.banner.count({ where }),
        ]);

        return { banners, pagination: pagination(total, page, limitPage) };
    }

    async get(position: GetBannerDto) {
        const { positions } = position
        const now = new Date();
        if (!positions || positions.length === 0) {
            return [];
        }
        return this.prisma.banner.findMany({
            where: {
                position: {
                    hasSome: positions,
                },
                isActive: true,
                AND: [
                    { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
                    { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
                ],
            },
            select: {
                id: true, image: true, imageMobile: true, title: true, sortOrder: true, link: true, ctaBg: true, ctaColor: true, ctaText: true, subtitle: true,
                startsAt: true, endsAt: true,
            },
            orderBy: [
                { sortOrder: 'asc' },
                { createdAt: 'desc' },
            ],
        });
    }

    async delete(bannerId: string) {
        return this.prisma.banner.delete({ where: { id: bannerId } })
    }

    async create(dto: CreateBannerDto) {
        if (dto.startsAt && dto.endsAt) {
            if (new Date(dto.endsAt) <= new Date(dto.startsAt)) {
                throw new BadRequestException('تاریخ پایان باید بعد از تاریخ شروع باشد');
            }
        }
        return this.prisma.banner.create({
            data: dto,
        });
    }

    async update(bannerId: string, dto: UpdateBannerDto) {
        const current = await this.prisma.banner.findUnique({
            where: { id: bannerId },
            select: {
                startsAt: true,
                endsAt: true,
            },
        });

        if (!current) {
            throw new NotFoundException('بنر موردنظر یافت نشد');
        }

        const startsAt = dto.startsAt !== undefined
            ? new Date(dto.startsAt)
            : current.startsAt;

        const endsAt = dto.endsAt !== undefined
            ? new Date(dto.endsAt)
            : current.endsAt;

        if (startsAt && endsAt && endsAt <= startsAt) {
            throw new BadRequestException('تاریخ پایان باید بعد از تاریخ شروع باشد');
        }

        return this.prisma.banner.update({
            where: { id: bannerId },
            data: dto,
        });
    }
}