import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CreateSeoDto,
  GetSeoDto,
  SearchSeoDto,
  UpdateSeoDto,
} from './dto/seo.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import pagination from '../../common/utils/pagination.js';

@Injectable()
export class SeoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private normalizePath(path: string): string {
    if (!path) return '/';
    const p = path.trim().toLowerCase().replace(/\/+$/, '');
    return p === '' ? '/' : p;
  }

  async getAll(query: SearchSeoDto) {
    const { limit, order, page = 1, search, noIndex, noFollow, isPublished, showInFooter } = query;
    const limitPage = Number(limit) || Number(this.configService.get('limit.setting'));
    const skip = (page - 1) * limitPage;

    const where: Prisma.SeoMetadataWhereInput = {};

    if (noIndex !== undefined) where.noIndex = noIndex;
    if (noFollow !== undefined) where.noFollow = noFollow;
    if (isPublished !== undefined) where.isPublished = isPublished;
    if (showInFooter !== undefined) where.showInFooter = showInFooter;

    if (search) {
      where.OR = [
        { pagePath: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { pageTitle: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.seoMetadata.findMany({
        where,
        skip,
        take: limitPage,
        select:{
          id:true,
          createdAt:true,description:true,isPublished:true,noFollow:true,noIndex:true,pagePath:true,pageTitle:true,title:true,updatedAt:true,showInFooter:true,sortOrder:true,
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: order }],
      }),
      this.prisma.seoMetadata.count({ where }),
    ]);

    return { items, pagination: pagination(total, page, limitPage) };
  }

  async get(dto: string) {
    const pagePath = this.normalizePath(dto);

    const seo = await this.prisma.seoMetadata.findUnique({
      where: { pagePath },
      select: {
        pagePath: true,
        pageTitle: true,
        content: true,
        isPublished: true,
        showInFooter: true,
        sortOrder: true,
        title: true,
        description: true,
        keywords: true,
        ogTitle: true,
        ogDescription: true,
        ogImage: true,
        canonical: true,
        jsonLd: true,
        noIndex: true,
        noFollow: true,
      },
    });

    if (!seo || !seo.isPublished) {
      return {
        pagePath,
        pageTitle: null,
        content: null,
        isPublished: false,
        showInFooter: false,
        sortOrder: 0,
        title: null,
        description: null,
        keywords: null,
        ogTitle: null,
        ogDescription: null,
        ogImage: null,
        canonical: null,
        jsonLd: null,
        noIndex: false,
        noFollow: false,
      };
    }

    return seo;
  }

  async getById(id: string) {
    const seo = await this.prisma.seoMetadata.findUnique({ where: { id } });
    if (!seo) throw new NotFoundException('اطلاعات سئو یافت نشد');
    return seo;
  }

  async create(dto: CreateSeoDto) {
    const pagePath = this.normalizePath(dto.pagePath);

    const exists = await this.prisma.seoMetadata.findUnique({ where: { pagePath } });
    if (exists) {
      throw new BadRequestException('برای این مسیر قبلاً سئو ثبت شده است');
    }

    return this.prisma.seoMetadata.create({
      data: { ...dto, pagePath },
    });
  }

  async update(id: string, dto: UpdateSeoDto) {
    await this.getById(id);

    const data: Prisma.SeoMetadataUpdateInput = { ...dto };
    if (dto.pagePath) {
      data.pagePath = this.normalizePath(dto.pagePath);

      const exists = await this.prisma.seoMetadata.findFirst({
        where: { pagePath: data.pagePath as string, NOT: { id } },
      });
      if (exists) {
        throw new BadRequestException('این مسیر قبلاً ثبت شده است');
      }
    }

    return this.prisma.seoMetadata.update({
      where: { id },
      data,
    });
  }

  async upsertByPath(dto: CreateSeoDto) {
    const pagePath = this.normalizePath(dto.pagePath);
    return this.prisma.seoMetadata.upsert({
      where: { pagePath },
      create: { ...dto, pagePath },
      update: { ...dto, pagePath },
    });
  }

  async delete(id: string) {
    await this.getById(id);
    return this.prisma.seoMetadata.delete({ where: { id } });
  }
}