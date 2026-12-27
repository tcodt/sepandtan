import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateProductDto, ProductFilterDto, SetStatusDto, UpdateProductDto } from './dto/product.dto.js';
import { Prisma, ProductCondition, StatusProduct } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthUser, isStaff } from '../../common/types/auth-user.js';
import pagination from '../../common/utils/pagination.js';
import { ProductSearchDto } from './dto/product.search.dto.js';


export const productSelector: Prisma.ProductSelect = {
  id: true, title: true, categoryId: true, slug: true,
  condition: true, status: true, updatedAt: true,
  isFeatured: true, viewCount: true, saleCount: true, rating: true,
  reviewCount: true, brandId: true,
  originalPrice: true, minPrice: true, discountPercent: true,
  inStock: true, offerCount: true,
  brand: { select: { name: true, slug: true } },
  images: { select: { alt: true, sortOrder: true, url: true }, take: 1, orderBy: { sortOrder: 'asc' } },
  category: { select: { name: true, icon: true, slug: true } },
};

export interface BreadcrumbItem { id: string; name: string; slug: string }

const SORT_ADMIN: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  'saleCount-up': { saleCount: 'desc' }, 'saleCount-down': { saleCount: 'asc' },
  'rating-up': { rating: 'desc' }, 'rating-down': { rating: 'asc' },
  'reviewCount-up': { reviewCount: 'desc' }, 'reviewCount-down': { reviewCount: 'asc' },
  updatedAt: { updatedAt: 'desc' },
};

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService, private readonly configService: ConfigService) { }

  private async ownStoreId(user: AuthUser): Promise<string> {
    const result = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { store: { select: { id: true } } },
    });
    const storeId = result?.store?.id;
    if (!storeId) throw new ForbiddenException('شما فروشگاه ندارید');
    return storeId;
  }

  private limitOf(limit?: number | string) {
    return Math.min(Number(limit) || Number(this.configService.get('limit.product')) || 10, 100);
  }

  /** لیست عمومی. فقط approved؛ فیلتر status از کلاینت پذیرفته نمی‌شود */
  async findAll(filters: ProductFilterDto) {
    const page = Math.max(Number(filters.page) || 1, 1);
    const limitPage = this.limitOf(filters.limit);
    const where: Prisma.ProductWhereInput = { status: 'ACTIVE' };

    if (filters.category) where.categoryId = filters.category;
    if (filters.seller) where.offers = { some: { storeId: filters.seller, status: 'ACTIVE', quantity: { gt: 0 } } };
    if (filters.inStock === 'true') where.inStock = true;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.minPrice = {
        ...(filters.minPrice !== undefined && { gte: filters.minPrice }),
        ...(filters.maxPrice !== undefined && { lte: filters.maxPrice }),
      };
    }

    const sortMap: Record<string, Prisma.ProductOrderByWithRelationInput> = {
      price_asc: { minPrice: 'asc' }, price_desc: { minPrice: 'desc' },
      newest: { createdAt: 'desc' }, oldest: { createdAt: 'asc' },
      popular: { saleCount: 'desc' }, rating: { rating: 'desc' },
    };
    const orderBy = (filters.sort && sortMap[filters.sort]) || { createdAt: 'desc' as const };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({ where, select: productSelector, skip: (page - 1) * limitPage, take: limitPage, orderBy }),
      this.prisma.product.count({ where }),
    ]);
    return { products, pagination: pagination(total, page, limitPage) };
  }

  /** لیست پنل: ادمین همه؛ فروشنده فقط محصولاتی که پیشنهاد یا ثبت اولیه‌شان مال خودش است */
  async getProducts(params: ProductSearchDto, user: AuthUser) {
    const { brandId, categoryId, condition, featured, sort, search, discountId, maxPrice, minPrice, status } = params;
    const page = Math.max(Number(params.page) || 1, 1);
    const limitPage = this.limitOf(params.limit);

    let mineId: string | undefined;
    if (isStaff(user)) mineId = params.sellerId || undefined;
    else {
      mineId = await this.ownStoreId(user);
      if (!mineId) throw new ForbiddenException('شما فروشگاه ندارید');
    }

    const and: Prisma.ProductWhereInput[] = [];
    if (mineId) and.push({ OR: [{ offers: { some: { storeId: mineId } } }, { createdByStoreId: mineId }] });
    if (search) and.push({ title: { contains: search, mode: 'insensitive' } });
    if (discountId === 'true') and.push({ discountPercent: { not: null, notIn: ['', '0'] } });
    else if (discountId && discountId !== 'all' && discountId !== 'undefined') and.push({ offers: { some: { discountId } } });
    if (minPrice !== undefined || maxPrice !== undefined) {
      and.push({
        minPrice: {
          ...(minPrice !== undefined && { gte: Number(minPrice) }),
          ...(maxPrice !== undefined && { lte: Number(maxPrice) }),
        },
      });
    }

    const where: Prisma.ProductWhereInput = {
      ...(brandId && { brandId }),
      ...(categoryId && { categoryId }),
      ...(condition && condition !== 'ALL' && { condition: condition as ProductCondition }),
      ...(status && status !== 'ALL' && { status: status as StatusProduct }),
      ...(featured === 'true' && { isFeatured: true }),
      AND: and,
    };
    const orderBy = (sort && SORT_ADMIN[sort]) || { createdAt: 'desc' as const };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where, orderBy, skip: (page - 1) * limitPage, take: limitPage,
        select: {
          id: true, title: true, slug: true, gtin: true, categoryId: true, condition: true, status: true,
          createdAt: true, updatedAt: true, isFeatured: true, viewCount: true, saleCount: true,
          rating: true, reviewCount: true, originalPrice: true, minPrice: true, discountPercent: true,
          offerCount: true, inStock: true, createdByStoreId: true,
          images: { take: 1, orderBy: { sortOrder: 'asc' }, select: { id: true, alt: true, url: true } },
          category: { select: { id: true, name: true, slug: true, parentId: true } },
          store: { select: { id: true, name: true } }, // ثبت‌کننده‌ی اولیه
          // پیشنهادهای خودِ فروشنده (برای ادمین بدون فیلتر فروشگاه: چیزی نمی‌آید)
          ...(mineId && {
            offers: {
              where: { storeId: mineId }, take: 20,
              select: { id: true, variantId: true, price: true, effectivePrice: true, quantity: true, status: true, discountId: true },
            },
          }),
        },
      }),
      this.prisma.product.count({ where }),
    ]);
    return { products, pagination: pagination(total, page, limitPage) };
  }

  async approveProduct(id: string) {
    try {
      await this.prisma.product.update({ where: { id }, data: { status: 'ACTIVE' } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw new NotFoundException('محصول یافت نشد');
      throw e;
    }
    return { message: 'محصول تأیید شد' };
  }

  async setStatus(id: string, body: SetStatusDto) {
    const { status } = body
    try {
      await this.prisma.product.update({ where: { id }, data: { status } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw new NotFoundException('محصول یافت نشد');
      throw e;
    }
    return { success: true };
  }

  async featureProduct(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id }, select: { isFeatured: true, status: true } });
    if (!product) throw new NotFoundException('محصول یافت نشد');
    const updated = await this.prisma.product.update({
      where: { id },
      data: { isFeatured: !product.isFeatured, status: product.isFeatured ? product.status : 'ACTIVE' },
      select: { isFeatured: true },
    });
    return { message: updated.isFeatured ? 'محصول ویژه شد' : 'محصول از ویژه خارج شد' };
  }

  /**
   * فیلدهای denormalized محصول (minPrice، inStock، offerCount، bestOfferId، saleCount) را
   * با یک UPDATE تجمعی برای N محصول دوباره حساب می‌کند.
   * داخل تراکنش فروشنده یا از صف صدا زده می‌شود. روی Offer فروشگاه غیرفعال حساب نمی‌شود.
   */
  async recomputeProducts(ids: string[], db: Prisma.TransactionClient | PrismaService = this.prisma) {
    if (!ids.length) return;
    await db.$executeRaw`
      UPDATE products p SET
        min_price        = COALESCE(a.min_price, p.min_price),
        original_price   = COALESCE(a.orig, p.original_price),
        discount_percent = a.pct,
        offer_count      = a.cnt,
        in_stock         = a.cnt > 0,
        best_offer_id    = a.best_id,
        sale_count       = a.sales
      FROM (
        SELECT p2.id,
               COALESCE(x.cnt, 0)::int AS cnt,
               x.min_price, x.orig, x.pct, x.best_id,
               COALESCE((SELECT SUM(o3.sale_count) FROM offers o3 WHERE o3.product_id = p2.id), 0)::int AS sales
        FROM products p2
        LEFT JOIN LATERAL (
          SELECT COUNT(*) OVER () AS cnt,
                 o.effective_price AS min_price,
                 o.price AS orig,
                 CASE WHEN o.price > 0 AND o.effective_price < o.price
                      THEN round((o.price - o.effective_price) * 100 / o.price)::int::text END AS pct,
                 o.id AS best_id
          FROM offers o
          JOIN stores s ON s.id = o.store_id AND s.is_active
          WHERE o.product_id = p2.id AND o.status = 'ACTIVE' AND o.quantity > 0
          ORDER BY o.effective_price ASC, o.sale_count DESC
          LIMIT 1
        ) x ON TRUE
        WHERE p2.id = ANY(${ids}::text[])
      ) a
      WHERE p.id = a.id`;
  }

  /** صفحه‌ی محصول: یک کوئری؛ برای هر تنوع ۱۰ پیشنهاد ارزان‌تر */
  async findBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, status: 'ACTIVE' },
      select: {
        id: true, slug: true, title: true, metaTitle: true, description: true, content: true, productTable: true,
        condition: true, isDigital: true, isFeatured: true, gtin: true,
        rating: true, reviewCount: true, saleCount: true, viewCount: true,
        minPrice: true, originalPrice: true, discountPercent: true,
        inStock: true, offerCount: true, bestOfferId: true,
        brand: { select: { name: true, slug: true } },
        images: { select: { alt: true, url: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
        reviews: {
          select: { body: true, answerReview: true, rating: true, createdAt: true, user: { select: { id: true, name: true } } },
          where: { isApproved: true }, take: 3, orderBy: { createdAt: 'desc' },
        },
        category: { select: { id: true, name: true, slug: true, ancestorIds: true } },
        variants: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true, name: true, image: true, colorId: true,
            color: { select: { hexCode: true, name: true } },
            attributes: { select: { value: true, attribute: { select: { key: true, label: true } } } },
            offers: {
              where: { status: 'ACTIVE', quantity: { gt: 0 }, store: { isActive: true } },
              orderBy: [{ effectivePrice: 'asc' }, { saleCount: 'desc' }],
              take: 10,
              select: {
                id: true, price: true, effectivePrice: true, quantity: true,
                discount: { select: { endsAt: true } },
                store: { select: { id: true, name: true, slug: true, isVerified: true } },
              },
            },
          },
        },
        _count: { select: { reviews: { where: { isApproved: true } } } },
      },
    });
    if (!product) throw new NotFoundException('محصول یافت نشد');

    let breadcrumbs: BreadcrumbItem[] = [];
    if (product.category) {
      const { ancestorIds } = product.category;
      const parents = await this.prisma.category.findMany({
        where: { id: { in: ancestorIds } }, select: { id: true, name: true, slug: true },
      });
      const map = new Map(parents.map((c) => [c.id, c]));
      breadcrumbs = [
        ...ancestorIds.map((i) => map.get(i)).filter((x): x is BreadcrumbItem => Boolean(x)),
        { id: product.category.id, name: product.category.name, slug: product.category.slug },
      ];
    }
    return { ...product, breadcrumbs };
  }

  /** جزئیات برای پنل. فروشنده فقط پیشنهادهای خودش را می‌بیند (قیمت/موجودی رقبا لو نمی‌رود) */
  async findOne(id: string, user: AuthUser) {
    const mine = isStaff(user) ? undefined : await this.ownStoreId(user) ?? '-';
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: 'asc' }, select: { id: true, url: true, alt: true, sortOrder: true } },
        category: { select: { id: true, name: true, icon: true, slug: true } },
        brand: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
        variants: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true, name: true, image: true, colorId: true, variantKey: true,
            color: { select: { id: true, name: true, hexCode: true } },
            attributes: { select: { id: true, value: true, attributeId: true, attribute: { select: { id: true, key: true, label: true } } } },
            offers: {
              where: mine ? { storeId: mine } : undefined,
              orderBy: { effectivePrice: 'asc' },
              select: {
                id: true, storeId: true, price: true, effectivePrice: true, quantity: true, status: true, discountId: true,
                store: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('محصول یافت نشد');
    return product;
  }

  async create(user: AuthUser, dto: CreateProductDto) {
    const staff = isStaff(user);
    let createdByStoreId: string | null;
    if (staff) createdByStoreId = dto.storeId ?? null;
    else {
      const s = await this.prisma.user.findUnique({ where: { id: user.id }, select: { store: { select: { id: true, isActive: true, status: true } } } })
      if (!s || !s.store || s.store.status !== 'APPROVED' || !s.store.isActive) throw new ForbiddenException('فروشگاه شما هنوز تأیید یا فعال نشده است');
      createdByStoreId = s.store.id;
    }

    const dup = await this.prisma.product.findFirst({
      where: { OR: [{ slug: dto.slug }, ...(dto.gtin ? [{ gtin: dto.gtin }] : [])] },
      select: { id: true, slug: true },
    });
    if (dup) {
      throw new ConflictException({
        message: 'این محصول قبلاً در کاتالوگ ثبت شده است؛ فقط پیشنهاد فروش خودتان را ثبت کنید',
        existingProductId: dup.id, existingSlug: dup.slug,
      });
    }

    try {
      return await this.prisma.product.create({
        data: {
          title: dto.title, slug: dto.slug, description: dto.description, categoryId: dto.categoryId,
          brandId: dto.brandId ?? null, gtin: dto.gtin ?? null,
          condition: dto.condition ?? 'NEW', metaTitle: dto.metaTitle ?? null,
          ...(dto.content !== undefined && { content: dto.content }),
          ...(dto.productTable !== undefined && { productTable: dto.productTable }),
          createdByStoreId,
          status: staff ? 'ACTIVE' : 'PENDING',
          ...(dto.images?.length && { images: { connect: dto.images.map((url) => ({ url })) } }),
        },
        select: { id: true, slug: true, status: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new ConflictException('اسلاگ یا بارکد تکراری است');
        if (e.code === 'P2025') throw new BadRequestException('یکی از عکس‌های انتخاب‌شده یافت نشد');
        if (e.code === 'P2003') throw new BadRequestException('دسته‌بندی یا برند نامعتبر است');
      }
      throw e;
    }
  }

  /** محتوای کاتالوگ مشترک است: فروشنده فقط تا قبل از تأیید و فقط ثبت‌کننده‌ی اولیه می‌تواند ویرایش کند */
  async update(user: AuthUser, id: string, dto: UpdateProductDto) {
    const staff = isStaff(user);
    const storeId = await this.ownStoreId(user)
    const cur = await this.prisma.product.findUnique({ where: { id }, select: { id: true, status: true, createdByStoreId: true } });
    if (!cur) throw new NotFoundException('محصول یافت نشد');
    if (!staff && !(storeId && cur.createdByStoreId === storeId && cur.status === 'PENDING')) {
      throw new ForbiddenException('ویرایش محتوای کاتالوگ فقط توسط ادمین (یا سازنده قبل از تأیید) ممکن است');
    }

    const data: Prisma.ProductUncheckedUpdateInput = {
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
      ...(dto.brandId !== undefined && { brandId: dto.brandId }),
      ...(dto.condition !== undefined && { condition: dto.condition }),
      ...(dto.metaTitle !== undefined && { metaTitle: dto.metaTitle }),
      ...(dto.content !== undefined && { content: dto.content }),
      ...(dto.productTable !== undefined && { productTable: dto.productTable }),
      ...(staff && dto.slug !== undefined && { slug: dto.slug }),
      ...(staff && dto.gtin !== undefined && { gtin: dto.gtin }),
      ...(dto.images !== undefined && { images: { set: dto.images.map((url) => ({ url })) } }),
      status: 'PENDING',
    };
    try {
      return await this.prisma.product.update({ where: { id }, data, select: { id: true, slug: true, status: true } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new ConflictException('اسلاگ یا بارکد تکراری است');
        if (e.code === 'P2025') throw new BadRequestException('یکی از عکس‌های انتخاب‌شده یافت نشد');
      }
      throw e;
    }
  }

  async delete(user: AuthUser, id: string) {
    const cur = await this.prisma.product.findUnique({ where: { id }, select: { id: true, status: true, createdByStoreId: true } });
    if (!cur) throw new NotFoundException('محصول یافت نشد');
    if (!isStaff(user)) {
      const sid = await this.ownStoreId(user);
      if (!sid || cur.createdByStoreId !== sid || cur.status !== 'PENDING') throw new ForbiddenException('اجازه‌ی حذف ندارید');
      const others = await this.prisma.offer.count({ where: { productId: id, storeId: { not: sid } } });
      if (others) throw new ConflictException('فروشندگان دیگر روی این محصول پیشنهاد دارند');
    }
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003')
        throw new BadRequestException('این محصول در سفارش‌ها ثبت شده؛ به‌جای حذف، غیرفعالش کنید');
      throw e;
    }
    return { success: true };
  }

  async getRelatedBySlug(slug: string, limit = 6) {
    const p = await this.prisma.product.findFirst({ where: { slug, status: 'ACTIVE' }, select: { id: true, categoryId: true } });
    if (!p) throw new NotFoundException('محصول یافت نشد');
    return this.prisma.product.findMany({
      where: { categoryId: p.categoryId, id: { not: p.id }, status: 'ACTIVE' },
      select: productSelector, take: limit, orderBy: { saleCount: 'desc' },
    });
  }
}
