import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductsService } from '../products/products.service.js';
import { CreateProductVariantDto, UpdateProductVariantDto } from './dto/ProductVariant.dto.js';
import { AttributeDefinitionDto, AttributeDefinitionSearch } from './dto/AttributeDefinition.dto.js';
import { Prisma, StatusProduct } from '../../generated/prisma/client.js';
import { AuthUser, isStaff } from '../../common/types/auth-user.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { buildVariantKey } from '../../common/utils/variant-key.util.js';

const VARIANT_SELECT = {
  id: true, productId: true, name: true, image: true, colorId: true,
  color: { select: { id: true, name: true, hexCode: true } },
  attributes: { select: { id: true, value: true, attributeId: true, attribute: { select: { id: true, key: true, label: true } } } },
} satisfies Prisma.ProductVariantSelect;

@Injectable()
export class VariantsService {
  constructor(private readonly prisma: PrismaService, private readonly products: ProductsService) { }

  private async ownStoreId(user: AuthUser): Promise<string> {
    const storeId = await this.prisma.user.findUnique({ where: { id: user.id }, select: { store: { select: { id: true } } } })
    if (!storeId?.store?.id) throw new ForbiddenException('شما فروشگاه ندارید');
    return storeId?.store?.id;
  }

  private assertUniqueAttrs(attrs: { attributeId: string }[]) {
    if (new Set(attrs.map((a) => a.attributeId)).size !== attrs.length) throw new BadRequestException('ویژگی تکراری ارسال شده است');
  }

  private async assertCanEditCatalog(user: AuthUser, p: { status: StatusProduct; createdByStoreId: string | null }) {
    if (isStaff(user)) return;
    const storeId = await this.ownStoreId(user)
    if (storeId && p.createdByStoreId === storeId && p.status === 'PENDING') return;
    throw new ForbiddenException('ویرایش/حذف تنوع فقط توسط ادمین (یا سازنده‌ی محصول قبل از تأیید) ممکن است');
  }

  /**
   * اگر تنوعی با همین رنگ و ویژگی‌ها از قبل باشد همان را برمی‌گرداند (created:false)
   * پس دو فروشنده هیچ‌وقت تنوع تکراری نمی‌سازند؛ فقط Offerشان جدا می‌شود.
   */
  async createVariant(user: AuthUser, dto: CreateProductVariantDto) {
    const store = await this.prisma.user.findUnique({ where: { id: user.id }, select: { store: { select: { id: true, isActive: true, status: true } } } })
    if (!isStaff(user) && (store?.store?.status !== 'APPROVED' || !store.store.isActive))
      throw new ForbiddenException('فروشگاه شما هنوز تأیید یا فعال نشده است');

    const product = await this.prisma.product.findUnique({ where: { id: dto.productId }, select: { id: true, status: true } });
    if (!product || product.status === 'INACTIVE') throw new NotFoundException('محصول یافت نشد');

    const attrs = (dto.attributes ?? []).map((a) => ({ attributeId: a.attributeId, value: a.value.trim() }));
    this.assertUniqueAttrs(attrs);
    const colorId = dto.colorId || null;
    const variantKey = buildVariantKey(colorId, attrs);

    const find = () =>
      this.prisma.productVariant.findUnique({ where: { productId_variantKey: { productId: dto.productId, variantKey } }, select: VARIANT_SELECT });

    const existing = await find();
    if (existing) return { variant: existing, created: false };

    try {
      const variant = await this.prisma.productVariant.create({
        data: {
          productId: dto.productId, name: dto.name, colorId, image: dto.image ?? null, variantKey,
          ...(attrs.length && { attributes: { create: attrs.map((a) => ({ attributeId: a.attributeId, value: a.value })) } }),
        },
        select: VARIANT_SELECT,
      });
      return { variant, created: true };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') {           // دو فروشنده همزمان
          const again = await find();
          if (again) return { variant: again, created: false };
        }
        if (e.code === 'P2003') throw new BadRequestException('رنگ یا ویژگی انتخاب‌شده معتبر نیست');
      }
      throw e;
    }
  }

  async getVariants(productId: string) {
    const variants = await this.prisma.productVariant.findMany({
      where: { productId }, orderBy: { createdAt: 'asc' },
      select: { ...VARIANT_SELECT, _count: { select: { offers: true } } },
    });
    return variants;
  }

  async updateVariant(user: AuthUser, variantId: string, dto: UpdateProductVariantDto) {
    const cur = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      select: {
        id: true, colorId: true,
        attributes: { select: { attributeId: true, value: true } },
        product: { select: { status: true, createdByStoreId: true } },
      },
    });
    if (!cur) throw new NotFoundException('تنوع محصول یافت نشد');
    await this.assertCanEditCatalog(user, cur.product);

    const colorId = dto.colorId !== undefined ? dto.colorId || null : cur.colorId;
    const attrs = dto.attributes ? dto.attributes.map((a) => ({ attributeId: a.attributeId, value: a.value.trim() })) : cur.attributes;
    this.assertUniqueAttrs(attrs);

    try {
      return await this.prisma.productVariant.update({
        where: { id: variantId },
        data: {
          variantKey: buildVariantKey(colorId, attrs),
          colorId,
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.image !== undefined && { image: dto.image || null }),
          ...(dto.attributes !== undefined && {
            attributes: { deleteMany: {}, create: attrs.map((a) => ({ attributeId: a.attributeId, value: a.value })) },
          }),
        },
        select: VARIANT_SELECT,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new ConflictException('تنوعی با همین رنگ و ویژگی‌ها قبلاً وجود دارد');
        if (e.code === 'P2003') throw new BadRequestException('رنگ یا ویژگی انتخاب‌شده معتبر نیست');
      }
      throw e;
    }
  }

  async deleteVariant(user: AuthUser, variantId: string) {
    const cur = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { id: true, productId: true, product: { select: { status: true, createdByStoreId: true } } },
    });
    if (!cur) throw new NotFoundException('تنوع محصول یافت نشد');
    await this.assertCanEditCatalog(user, cur.product);

    return this.prisma.$transaction(async (tx) => {
      try {
        await tx.productVariant.delete({ where: { id: variantId } }); // offer و ویژگی‌ها cascade
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003')
          throw new BadRequestException('این تنوع در سفارش‌های قبلی ثبت شده و قابل حذف نیست');
        throw e;
      }
      await this.products.recomputeProducts([cur.productId], tx);
      return { success: true };
    });
  }

  /** ############### AttributeDefinition ############### */

  async getAttributeDefinition(query: AttributeDefinitionSearch) {
    const { categoryId, search, noDetail } = query;
    const where: Prisma.AttributeDefinitionWhereInput = {
      ...(categoryId && categoryId.length > 0 && { category: { some: { id: { in: categoryId } } } }),
      ...(search && { OR: [{ label: { contains: search, mode: 'insensitive' } }, { key: { contains: search, mode: 'insensitive' } }] }),
    };
    const data = await this.prisma.attributeDefinition.findMany({
      where,
      ...(noDetail !== true && {
        include: {
          category: {
            select: {
              name: true,
              id: true,
            },
          },
        },
      }),
    });
    return { data };
  }

  async createAttributeDefinition(body: AttributeDefinitionDto) {
    const { categoryIds, ...rest } = body;
    try {
      await this.prisma.attributeDefinition.create({
        data: { ...rest, ...(categoryIds?.length && { category: { connect: categoryIds.map((id) => ({ id })) } }) },
      });
      return { success: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') throw new BadRequestException('این کلید (key) قبلاً استفاده شده است');
        if (error.code === 'P2025') throw new BadRequestException('یکی از دسته‌بندی‌های انتخابی معتبر نیست');
      }
      throw error;
    }
  }

async updateAttributeDefinition(
  id: string,
  body: AttributeDefinitionDto,
) {
  const { categoryIds, ...rest } = body;

  try {
    await this.prisma.attributeDefinition.update({
      where: { id },
      data: {
        ...rest,
        ...(categoryIds !== undefined && {
          category: {
            set: categoryIds.map((id) => ({ id })),
          },
        }),
      },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new BadRequestException('این کلید (key) قبلاً استفاده شده است');
      }

      if (error.code === 'P2025') {
        throw new BadRequestException('رکورد موردنظر یا یکی از دسته‌بندی‌ها یافت نشد');
      }
    }

    throw error;
  }
}

  async deleteAttributeDefinition(id: string) {
    try {
      await this.prisma.attributeDefinition.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') throw new NotFoundException('ویژگی یافت نشد');
        if (error.code === 'P2003' || error.code === 'P2014') throw new BadRequestException('این ویژگی در حال استفاده است و قابل حذف نیست');
      }
      throw error;
    }
  }
}
