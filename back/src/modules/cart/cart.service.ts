import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { AddToCartDto, UpdateCartItemDto } from './dto/cart.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /** یک کوئری. قیمت همیشه از Offer می‌آید (effectivePrice)؛ جمع‌ها با Decimal */
  async getCart(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, quantity: true, createdAt: true, offerId: true,
        offer: {
          select: {
            id: true, price: true, effectivePrice: true, quantity: true, status: true, storeId: true,
            discount: { select: { endsAt: true } },
            store: { select: { id: true, name: true, slug: true, commissionRate: true, isActive: true } },
            product: {
              select: {
                id: true, title: true, slug: true, status: true,
                images: { select: { alt: true, url: true }, take: 1, orderBy: { sortOrder: 'asc' } },
              },
            },
            variant: {
              select: {
                id: true, name: true, image: true,
                color: { select: { name: true, hexCode: true } },
                attributes: { select: { value: true, attribute: { select: { key: true, label: true } } }, take: 2 },
              },
            },
          },
        },
      },
    });

    const stores = new Map<string, any>();
    let totalItems = 0;
    let totalPrice = new Prisma.Decimal(0);

    for (const it of items) {
      const o = it.offer;
      const available = o.status === 'ACTIVE' && o.quantity > 0 && o.store.isActive && o.product.status === 'ACTIVE';
      const unit = new Prisma.Decimal(o.effectivePrice);
      const line = unit.mul(it.quantity);
      const lineDiscount = new Prisma.Decimal(o.price).sub(unit).mul(it.quantity);

      if (available) {
        totalItems += it.quantity;
        totalPrice = totalPrice.add(line);
      }
      if (!stores.has(o.storeId)) {
        stores.set(o.storeId, {
          storeId: o.store.id, storeName: o.store.name, storeSlug: o.store.slug,
          commissionRate: Number(o.store.commissionRate), carts: [],
        });
      }
      stores.get(o.storeId).carts.push({
        id: it.id, offerId: it.offerId, quantity: it.quantity, createdAt: it.createdAt,
        available, maxQuantity: o.quantity,
        unitPrice: unit.toNumber(), originalPrice: Number(o.price),
        totalPrice: line.toNumber(), totalDiscount: lineDiscount.toNumber(),
        discountEndsAt: o.discount?.endsAt ?? null,
        product: o.product, variant: o.variant,
      });
    }
    return { totalItems, totalPrice: totalPrice.toNumber(), stores: [...stores.values()] };
  }

  /** upsert اتمیک + سقف موجودی در یک کوئری (بدون P2002 در درخواست همزمان) */
  async addItem(userId: string, dto: AddToCartDto) {
    const qty = dto.quantity ?? 1;
    const offer = await this.prisma.offer.findFirst({
      where: {
        id: dto.offerId, status: 'ACTIVE', quantity: { gt: 0 },
        product: { status: 'ACTIVE' }, store: { isActive: true },
      },
      select: { id: true, quantity: true },
    });
    if (!offer) throw new NotFoundException('این پیشنهاد در دسترس نیست');

    await this.prisma.$executeRaw`
      INSERT INTO cart_items (id, user_id, offer_id, quantity, created_at, updated_at)
      VALUES (gen_random_uuid()::text, ${userId}, ${offer.id}, LEAST(${qty}::int, ${offer.quantity}::int), now(), now())
      ON CONFLICT (user_id, offer_id)
      DO UPDATE SET quantity = LEAST(cart_items.quantity + ${qty}::int, ${offer.quantity}::int), updated_at = now()`;
    return { success: true };
  }

  async updateItem(userId: string, id: string, dto: UpdateCartItemDto) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id, userId }, // مالکیت داخل where
      select: { id: true, offer: { select: { quantity: true, status: true } } },
    });
    if (!item) throw new NotFoundException('آیتم در سبد خرید یافت نشد');

    if (dto.quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id } });
      return { success: true };
    }
    if (item.offer.status !== 'ACTIVE') throw new BadRequestException('این پیشنهاد دیگر فعال نیست');
    if (dto.quantity > item.offer.quantity) throw new BadRequestException(`موجودی کافی نیست. موجودی فعلی: ${item.offer.quantity}`);

    await this.prisma.cartItem.update({ where: { id }, data: { quantity: dto.quantity } });
    return { success: true };
  }

  async removeItem(userId: string, id: string) {
    const r = await this.prisma.cartItem.deleteMany({ where: { id, userId } });
    if (!r.count) throw new NotFoundException('آیتم یافت نشد');
    return { success: true };
  }

  async clearCart(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { userId } });
    return { success: true };
  }

  async getCartCount(userId: string) {
    const r = await this.prisma.cartItem.aggregate({ where: { userId }, _sum: { quantity: true } });
    return { count: r._sum.quantity || 0 };
  }
}
