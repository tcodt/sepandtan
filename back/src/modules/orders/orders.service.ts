import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';
import {
  AdminMarkPaymentDto, CreateCheckoutDto, SearchCheckouts, SearchOrders, UpdateCheckoutDto, UpdateOrderStatusDto,
} from './dto/order.dto.js';
import { restoreOfferStock, rollbackDiscountUsage, trackingCode } from './order-stock.util.js';
import { OrderStatus, PaymentMethod, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ProductsService } from '../products/products.service.js';
import { AuthUser, isStaff } from '../../common/types/auth-user.js';
import pagination from '../../common/utils/pagination.js';
import { priceWithDiscount } from '../../common/utils/pricing.util.js';
import { cap, D, Dec, R } from '../../common/utils/discount-calc.js';
import { checkoutStatusOf } from '../../common/utils/checkout-status.util.js';

type Tx = Prisma.TransactionClient;

/** سفارش قابل پرداخت نیست (لغو شده / قبلاً پرداخت شده). PaymentsService این را می‌شناسد */
export class CheckoutNotPayableError extends ConflictException {
  constructor() {
    super({ code: 'CHECKOUT_NOT_PAYABLE', message: 'سفارش قابل پرداخت نیست (لغو یا قبلاً پرداخت شده است)' });
  }
}

const DISCOUNT_SELECT = {
  id: true, code: true, type: true, status: true, value: true, minOrderAmount: true, maxDiscount: true,
  usageLimit: true, usedCount: true, perUserLimit: true, startsAt: true, endsAt: true, isActive: true,
  discountCodeStores: { select: { storeId: true } },
} satisfies Prisma.DiscountCodeSelect;

/** ماشین‌حالت وضعیت سفارش فروشگاه (لغو جداگانه و در سطح checkout است) */
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  CONFIRMED: ['PROCESSING'],
  PROCESSING: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
};

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly products: ProductsService,
  ) { }

  private number(): string {
    return `${Date.now()}${randomInt(1000, 9999)}`;
  }

  private limitOf(limit?: number | string) {
    return Math.min(Number(limit) || Number(this.config.get('limit.orders')) || 10, 100);
  }

  private async ownStoreId(user: AuthUser): Promise<string> {
    const result = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { store: { select: { id: true } } },
    });
    const storeId = result?.store?.id;
    if (!storeId) throw new ForbiddenException('شما فروشگاه ندارید');
    return storeId;
  }

  // ════════════════════════════════════════════════════════════
  // محاسبه‌ی سفارش (همه‌چیز سروری؛ هیچ مبلغی از کلاینت نمی‌آید)
  // ════════════════════════════════════════════════════════════
  async calculate(userId: string, dto: CreateCheckoutDto) {
    const storeIds = dto.orders.map((o) => o.storeId);
    if (new Set(storeIds).size !== storeIds.length) throw new BadRequestException('فروشگاه تکراری است');

    const code = dto.discountCode?.trim().toUpperCase() || null;
    const discountQuery = code
      ? this.prisma.discountCode.findUnique({ where: { code }, select: DISCOUNT_SELECT })
      : dto.discountId
        ? this.prisma.discountCode.findUnique({ where: { id: dto.discountId }, select: DISCOUNT_SELECT })
        : Promise.resolve(null);

    const [address, stores, cartItems, discount] = await Promise.all([
      this.prisma.address.findFirst({
        where: { id: dto.addressId, userId },
        select: {
          id: true, fullName: true, phone: true, address: true, postalCode: true, provinceId: true,
          city: { select: { name: true } }, province: { select: { name: true } },
        },
      }),
      this.prisma.store.findMany({
        where: { id: { in: storeIds } },
        select: { id: true, name: true, commissionRate: true, taxRate: true, isActive: true, status: true },
      }),
      this.prisma.cartItem.findMany({
        where: { userId, offer: { storeId: { in: storeIds } } },
        select: {
          quantity: true,
          offer: {
            select: {
              id: true, price: true, quantity: true, status: true, storeId: true, sellerSku: true,
              discount: { select: { isActive: true, type: true, value: true, startsAt: true, endsAt: true } },
              product: { select: { id: true, title: true, status: true } },
              variant: {
                select: {
                  id: true, name: true,
                  color: { select: { name: true, hexCode: true } },
                  attributes: { select: { value: true, attribute: { select: { key: true, label: true } } } },
                },
              },
            },
          },
        },
      }),
      discountQuery,
    ]);

    if (!address) throw new BadRequestException('آدرس نامعتبر است');
    if (stores.length !== storeIds.length) throw new BadRequestException('فروشگاه نامعتبر است');
    for (const s of stores) {
      if (s.status !== 'APPROVED' || !s.isActive) throw new BadRequestException(`فروشگاه «${s.name}» در حال حاضر سفارش نمی‌پذیرد`);
    }
    if (!cartItems.length) throw new BadRequestException('سبد خرید خالی است');

    // ── کد تخفیف ──
    if ((code || dto.discountId) && !discount) throw new BadRequestException('کد تخفیف یافت نشد');
    if (discount) {
      const now = new Date();
      if (discount.status === 'PRODUCT' || discount.status === 'COACH' || discount.status === 'PLAN') throw new BadRequestException('این کد در سبد قابل استفاده نیست');
      if (!discount.isActive || discount.startsAt > now || discount.endsAt < now) throw new BadRequestException('کد تخفیف معتبر نیست یا منقضی شده است');
      if (discount.usageLimit > 0 && discount.usedCount >= discount.usageLimit) throw new BadRequestException('ظرفیت استفاده از این کد تکمیل شده است');
      if (discount.perUserLimit > 0) {
        const used = await this.prisma.discountCodeUsage.count({ where: { discountCodeId: discount.id, userId } });
        if (used >= discount.perUserLimit) throw new BadRequestException('سقف استفاده‌ی شما از این کد تکمیل شده است');
      }
    }

    // ── هزینه‌ی ارسال: فقط از دیتابیس ──
    const methods = await this.prisma.storeShippingMethod.findMany({
      where: {
        id: { in: dto.orders.map((o) => o.shippingId) }, storeId: { in: storeIds },
        isActive: true, shippingMethod: { isActive: true },
      },
      select: {
        id: true, storeId: true, defaultPrice: true, maxDays: true,
        shippingMethod: { select: { isFreeMethod: true, name: true } },
        rates: { where: { provinceId: address.provinceId }, take: 1, select: { price: true, deliveryMaxDays: true } },
      },
    });

    // ── گروه‌بندی آیتم‌ها بر اساس فروشگاه ──
    const grouped = new Map<string, { original: Dec; productDiscount: Dec; items: any[] }>();
    const lines: { offerId: string; qty: number; price: string }[] = [];
    const productIds = new Set<string>();

    for (const it of cartItems) {
      const o = it.offer;
      if (!o) throw new BadRequestException('با خطا در سمت سرور روبرو شدیم');
      if (o.status !== 'ACTIVE' || o.product.status !== 'ACTIVE') throw new BadRequestException(`«${o.product.title}» دیگر در دسترس نیست`);
      if (o.quantity < it.quantity) throw new ConflictException(`موجودی «${o.product.title}» کافی نیست (موجود: ${o.quantity})`);

      const { price: unit } = priceWithDiscount(o.price, o.discount); // قیمت لحظه‌ای؛ منبع حقیقت
      const g = grouped.get(o.storeId) ?? { original: D(0), productDiscount: D(0), items: [] };
      g.original = g.original.add(D(o.price).mul(it.quantity));
      g.productDiscount = g.productDiscount.add(D(o.price).sub(unit).mul(it.quantity));
      g.items.push({
        offerId: o.id, sku: o.sellerSku || o.id.slice(0, 8), name: o.product.title,
        price: unit, originalPrice: D(o.price), total: unit.mul(it.quantity), quantity: it.quantity, returnedQty: 0,
        attributes: o.variant.attributes.map((a) => ({ key: a.attribute.key, label: a.attribute.label, value: a.value })),
        productId: o.product.id, storeId: o.storeId, variantId: o.variant.id,
        colorName: o.variant.color?.name ?? null, colorHex: o.variant.color?.hexCode ?? null,
      });
      grouped.set(o.storeId, g);
      lines.push({ offerId: o.id, qty: it.quantity, price: D(o.price).toString() });
      productIds.add(o.product.id);
    }
    if (storeIds.some((id) => !grouped.has(id))) throw new BadRequestException('برای بعضی فروشگاه‌ها آیتمی در سبد نیست');

    // ── تخفیف سطح سبد ──
    const subtotalOf = (id: string) => grouped.get(id)!.original.sub(grouped.get(id)!.productDiscount);
    const minOrder = D(discount?.minOrderAmount);
    const maxDisc = discount?.maxDiscount != null && D(discount.maxDiscount).gt(0) ? D(discount.maxDiscount) : null;
    const value = D(discount?.value);
    const allowed = new Set(discount?.discountCodeStores.map((x) => x.storeId) ?? []);

    if (discount?.status === 'STORE' && !storeIds.some((id) => allowed.has(id))) {
      throw new BadRequestException('این کد تخفیف شامل فروشگاه‌های سبد شما نمی‌شود');
    }
    const codeDiscountOf = (id: string): Dec => {
      if (!discount) return D(0);

      const subtotal = subtotalOf(id);

      // حداقل مبلغ برای هر فروشگاه جداگانه
      if (subtotal.lt(minOrder)) return D(0);

      // جشنواره سراسری: تمام فروشگاه‌های سفارش
      if (discount.status === 'PLATFORM') {
        return cap(subtotal, discount.type, value, maxDisc);
      }

      // تخفیف فروشگاهی: فقط فروشگاه‌های متصل به کد
      if (discount.status === 'STORE') {
        if (!allowed.has(id)) return D(0);

        return cap(subtotal, discount.type, value, maxDisc);
      }

      return D(0);
    };

    // ── محاسبه‌ی هر فروشگاه. اجزا اول رند می‌شوند و بقیه از آن‌ها ساخته می‌شود:
    //    paid = net − cd + shipping | payout = net + shipping − commission − tax | platform = commission − cd + tax
    //    ⇒ paid == payout + platform (دقیق) ──
    let anyCodeDiscount = D(0);
    const storesResult = dto.orders.map((order) => {
      const storeId = order.storeId;
      const store = stores.find((s) => s.id === storeId)!;
      const g = grouped.get(storeId)!;

      const m = methods.find((x) => x.id === order.shippingId && x.storeId === storeId);
      if (!m) throw new BadRequestException(`روش ارسال فروشگاه «${store.name}» نامعتبر است`);
      const rate = m.rates[0];
      const shippingRaw = m.shippingMethod.isFreeMethod ? D(0) : rate?.price ?? m.defaultPrice;
      if (shippingRaw == null) throw new BadRequestException(`ارسال فروشگاه «${store.name}» به این استان ممکن نیست`);
      const shipping = R(D(shippingRaw));
      const estimatedDays = rate?.deliveryMaxDays ?? m.maxDays;

      const subtotal = subtotalOf(storeId);
      const codeDiscount = codeDiscountOf(storeId);
      const totalDiscount = g.productDiscount.add(codeDiscount);
      const net = R(g.original.sub(totalDiscount));
      const tax = R(net.mul(D(store.taxRate)).div(100));
      const base = net.sub(tax);
      const commissionRate = D(store.commissionRate);
      const commission = R(base.mul(commissionRate).div(100));

      let cd = D(0); // تخفیف کمیسیون (از جیب پلتفرم)
      if (discount?.status === 'COMMISSION') {
        if (discount.type !== 'PERCENTAGE') throw new BadRequestException('تخفیف کمیسیون فقط باید درصدی باشد');
        if (subtotal.gte(minOrder)) {
          cd = base.mul(Prisma.Decimal.min(commissionRate, value)).div(100);
          if (maxDisc) cd = Prisma.Decimal.min(cd, maxDisc);
          cd = Prisma.Decimal.min(R(cd), commission);
        }
      }

      const totalPrice = net.sub(cd).add(shipping);
      const payout = net.add(shipping).sub(commission).sub(tax);
      const platform = commission.sub(cd).add(tax);
      if (payout.lt(0) || totalPrice.lt(0) || !totalPrice.eq(payout.add(platform))) {
        throw new BadRequestException(`محاسبه‌ی مالی فروشگاه «${store.name}» معتبر نیست`);
      }
      anyCodeDiscount = anyCodeDiscount.add(codeDiscount).add(cd);

      return {
        storeId, storeName: store.name, shippingId: order.shippingId, shippingName: m.shippingMethod.name,
        shippingCost: shipping, estimatedDays, note: order.note ?? null,
        originalPrice: R(g.original), subtotal: R(subtotal), taxAmount: tax,
        commissionRate: commissionRate.toDecimalPlaces(2), commissionAmount: commission, commissionDiscountAmount: cd,
        discountAmount: R(totalDiscount).add(cd), // آنچه خریدار نسبت به قیمت اصلی کم می‌دهد
        totalPrice, payoutAmount: payout,
        discountCodeId: codeDiscount.gt(0) || cd.gt(0) ? discount!.id : null,
        orderItems: g.items,
      };
    });
    if (discount && anyCodeDiscount.lte(0)) throw new BadRequestException('کد تخفیف روی این سبد اعمال نمی‌شود (حداقل مبلغ سفارش؟)');

    const sum = (f: (x: (typeof storesResult)[number]) => Dec) => storesResult.reduce((s, x) => s.add(f(x)), D(0));
    const commissionAmount = sum((x) => x.commissionAmount);
    const commissionDiscount = sum((x) => x.commissionDiscountAmount);
    return {
      address, stores: storesResult, lines, productIds: [...productIds],
      discount: discount ? { id: discount.id, perUserLimit: discount.perUserLimit } : null,
      checkout: {
        totalOriginal: sum((x) => x.originalPrice),
        totalAmount: sum((x) => x.totalPrice),
        discountAmount: sum((x) => x.discountAmount),
        codeDiscountAmount: anyCodeDiscount,
        commissionAmount, commissionDiscountAmount: commissionDiscount,
        taxAmount: sum((x) => x.taxAmount),
        salesProfit: commissionAmount.sub(commissionDiscount),
        discountType: discount?.status ?? null,
        discountCodeId: discount?.id ?? null,
      },
    };
  }

  /** پیش‌نمایش (جایگزین POST /discounts/validate که قیمت را از کلاینت می‌گرفت). چیزی در DB نمی‌نویسد */
  async preview(userId: string, dto: CreateCheckoutDto) {
    const c = await this.calculate(userId, dto);
    return {
      checkout: c.checkout,
      stores: c.stores.map(({ orderItems, ...s }) => ({ ...s, items: orderItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, total: i.total })) })),
    };
  }

  // ════════════════════════════════════════════════════════════
  // رزرو موجودی و مصرف تخفیف (اتمیک)
  // ════════════════════════════════════════════════════════════
  private async reserveStock(tx: Tx, lines: { offerId: string; qty: number; price: string }[]) {
    const s = [...lines].sort((a, b) => a.offerId.localeCompare(b.offerId)); // ترتیب ثابت قفل → بدون deadlock
    const ids = s.map((l) => l.offerId);
    const qty = s.map((l) => l.qty);
    const prices = s.map((l) => l.price);
    const done = await tx.$queryRaw<{ id: string }[]>`
      WITH locked AS (SELECT id FROM offers WHERE id = ANY(${ids}::text[]) ORDER BY id FOR UPDATE)
      UPDATE offers o
         SET quantity = o.quantity - v.qty, sale_count = o.sale_count + v.qty, updated_at = now()
        FROM (SELECT unnest(${ids}::text[]) AS id, unnest(${qty}::int[]) AS qty,
                     unnest(${prices}::numeric[]) AS price) v, locked
       WHERE o.id = v.id AND o.id = locked.id
         AND o.status = 'ACTIVE' AND o.quantity >= v.qty
         AND o.price = v.price
      RETURNING o.id`;
    if (done.length !== s.length) {
      throw new ConflictException({ code: 'STOCK_OR_PRICE_CHANGED', message: 'موجودی یا قیمت تغییر کرده است؛ سبد خرید را بازبینی کنید' });
    }
  }

  private async consumeDiscount(tx: Tx, d: { id: string; perUserLimit: number }, userId: string, checkoutId: string, amount: Dec) {
    // UPDATE شرطی = چک ظرفیت + قفل ردیف تا پایان تراکنش (شمارش per-user بدون race)
    const n = await tx.$executeRaw`
      UPDATE discount_codes SET used_count = used_count + 1
       WHERE id = ${d.id}
        AND is_active
        AND starts_at <= now()
        AND ends_at >= now()
        AND (usage_limit = 0 OR used_count < usage_limit)`;
    if (!n) throw new BadRequestException('ظرفیت کد تخفیف تمام شد');
    if (d.perUserLimit > 0) {
      const used = await tx.discountCodeUsage.count({ where: { discountCodeId: d.id, userId } });
      if (used >= d.perUserLimit) throw new BadRequestException('سقف استفاده‌ی شما از این کد تمام شده است');
    }
    await tx.discountCodeUsage.create({ data: { discountCodeId: d.id, userId, checkoutId, amount } });
  }

  // ════════════════════════════════════════════════════════════
  // ثبت سفارش
  // ════════════════════════════════════════════════════════════
  async createCheckout(userId: string, dto: CreateCheckoutDto, idemKey?: string) {
    const replay = async () => {
      const ex = await this.prisma.checkout.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey: idemKey! } },
        select: { id: true, checkoutNumber: true, totalAmount: true, paymentMethod: true, paymentStatus: true },
      });
      return ex ? { success: true, replay: true, checkout: ex } : null;
    };
    if (idemKey) {
      const r = await replay();
      if (r) return r;
    }

    const calc = await this.calculate(userId, dto);
    const checkoutNumber = this.number();
    const cod = dto.paymentMethod === 'COD'; // COD: سفارش فوراً تأیید می‌شود (پرداخت در تحویل)؛ ledger با mark-paid
    const initialStatus: OrderStatus = cod ? 'CONFIRMED' : 'PENDING';

    try {
      const checkout = await this.prisma.$transaction(
        async (tx) => {
          const { address, checkout: c } = calc;
          const created = await tx.checkout.create({
            data: {
              checkoutNumber, userId, addressId: address.id, idempotencyKey: idemKey ?? null,
              status: initialStatus, paymentMethod: dto.paymentMethod,
              totalAmount: c.totalAmount, discountAmount: c.discountAmount, taxAmount: c.taxAmount,
              commissionAmount: c.commissionAmount, salesProfit: c.salesProfit,
              discountStatus: c.discountType, discountId: c.discountCodeId,
              shippingName: address.fullName, shippingPhone: address.phone,
              shippingProvince: address.province.name, shippingCity: address.city.name,
              shippingAddress: address.address, shippingPostal: address.postalCode || '',
            },
            select: { id: true, checkoutNumber: true, totalAmount: true, paymentMethod: true, paymentStatus: true },
          });

          let i = 0;
          for (const st of calc.stores) {
            i++;
            await tx.order.create({
              data: {
                orderNumber: `${checkoutNumber}-${i}`, status: initialStatus,
                checkoutId: created.id, storeId: st.storeId, userId, storeName: st.storeName,
                storeShippingMethodId: st.shippingId, shippingName: st.shippingName, shippingCost: st.shippingCost,
                commission: st.commissionRate, commissionAmount: st.commissionAmount,
                subtotal: st.subtotal, discountAmount: st.discountAmount, taxAmount: st.taxAmount,
                totalPrice: st.totalPrice, payoutAmount: st.payoutAmount,
                note: st.note, discountCodeId: st.discountCodeId,
                items: {
                  create: st.orderItems.map((x) => ({
                    offerId: x.offerId, sku: x.sku, name: x.name, price: x.price, originalPrice: x.originalPrice,
                    total: x.total, quantity: x.quantity, returnedQty: 0,
                    attributes: x.attributes as Prisma.InputJsonValue, colorName: x.colorName, colorHex: x.colorHex,
                    productId: x.productId, storeId: x.storeId, variantId: x.variantId,
                  })),
                },
              },
            });
          }

          await this.reserveStock(tx, calc.lines); // قفل‌ها تا آخر نگه داشته نمی‌شوند: بعد از insertها، نزدیک commit
          if (calc.discount) await this.consumeDiscount(tx, calc.discount, userId, created.id, c.codeDiscountAmount);
          // فقط آیتم‌های همین فروشگاه‌ها (نه کل سبد)
          await tx.cartItem.deleteMany({ where: { userId, offerId: { in: calc.lines.map((l) => l.offerId) } } });
          return created;
        },
        { timeout: 15_000 },
      );

      // بعد از commit و بدون معطل کردن پاسخ؛ فیلدهای لیست محصول
      void this.products.recomputeProducts(calc.productIds).catch((e) => this.logger.warn(`recompute failed: ${e.message}`));
      return { success: true, checkout };
    } catch (e) {
      // دو درخواست همزمان با یک Idempotency-Key: تراکنش دومی rollback شده، همان اولی را برگردان
      if (idemKey && e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const r = await replay();
        if (r) return r;
      }
      throw e;
    }
  }

  // ════════════════════════════════════════════════════════════
  // پرداخت موفق: pending → paid + ledger + تسویه‌ی در انتظار. فقط داخل $transaction
  // ════════════════════════════════════════════════════════════
  async finalizePaid(tx: Tx, checkoutId: string, p: { method: PaymentMethod; paymentId?: string; ref?: string | null }) {
    let checkout;
    try {
      // قفل اتمیک و idempotent: فقط یک بار pending → paid، و فقط اگر لغو نشده (رفع race با job آزادسازی)
      checkout = await tx.checkout.update({
        where: { id: checkoutId, paymentStatus: 'PENDING', status: { notIn: ['CANCELLED', 'RETURNED'] } },
        data: { paymentStatus: 'PAID', paymentMethod: p.method, paymentRef: p.ref ?? null },
        select: {
          id: true, checkoutNumber: true, taxAmount: true, salesProfit: true, totalAmount: true,
          orders: {
            select: {
              id: true, returnDeadline: true, payoutAmount: true, commissionAmount: true, taxAmount: true,
              store: { select: { id: true, ownerId: true } },
              items: { select: { quantity: true } },
            },
          },
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw new CheckoutNotPayableError();
      throw e;
    }
    if (!checkout.orders.length) throw new BadRequestException('سفارشی برای این پرداخت پیدا نشد');

    const platform = await tx.wallet.findFirst({ where: { isPlatform: true }, select: { id: true, userId: true } });
    if (!platform) throw new ServiceUnavailableException('کیف پول پلتفرم تنظیم نشده است');
    const platformUserId = platform.userId ?? (await tx.user.findFirst({ where: { role: 'SUPERADMIN' }, select: { id: true } }))?.id;
    if (!platformUserId) throw new ServiceUnavailableException('کاربر مدیر اصلی یافت نشد');

    const rows: Prisma.WalletTransactionCreateManyInput[] = [];
    for (const order of checkout.orders) {
      const ownerId = order.store.ownerId;
      const payout = D(order.payoutAmount); // مبلغ خالص ذخیره‌شده؛ نه total − commission − tax
      const commission = D(order.commissionAmount);
      const tax = D(order.taxAmount);
      const qty = order.items.reduce((s, x) => s + x.quantity, 0);

      // کیف فروشنده اگر نبود ساخته می‌شود (پرداخت وسط راه fail نمی‌شود)
      const wallet = await tx.wallet.upsert({
        where: { userId: ownerId },
        update: payout.gt(0) ? { pendingBalance: { increment: payout } } : {},
        create: { userId: ownerId, pendingBalance: payout.gt(0) ? payout : 0 },
        select: { id: true },
      });
      await tx.storeRating.updateMany({ where: { storeId: order.store.id }, data: { saleCount: { increment: qty } } });

      // تسویه به balance فقط بعد از تحویل + مهلت مرجوعی (settlementDate در delivered پر می‌شود)
      rows.push({ type: 'SALE_SETTLEMENT', status: 'PENDING', amount: payout, trackingCode: trackingCode('SET'), userId: ownerId, walletId: wallet.id, orderId: order.id, settlementDate: order.returnDeadline });
      if (commission.gt(0)) rows.push({ type: 'COMMISSION', status: 'COMPLETED', amount: commission, trackingCode: trackingCode('COM'), userId: ownerId, walletId: wallet.id, orderId: order.id });
      if (tax.gt(0)) rows.push({ type: 'TAX', status: 'COMPLETED', amount: tax, trackingCode: trackingCode('TAX'), userId: ownerId, walletId: wallet.id, orderId: order.id });
    }

    const profit = D(checkout.salesProfit);
    const taxTotal = D(checkout.taxAmount);
    if (profit.gt(0)) rows.push({ type: 'DEPOSIT', status: 'COMPLETED', amount: profit, trackingCode: trackingCode('DES'), userId: platformUserId, walletId: platform.id, description: `سود سفارش ${checkout.checkoutNumber}` });
    if (taxTotal.gt(0)) rows.push({ type: 'TAX', status: 'COMPLETED', amount: taxTotal, trackingCode: trackingCode('TAX'), userId: platformUserId, walletId: platform.id, description: `مالیات سفارش ${checkout.checkoutNumber}` });
    await tx.walletTransaction.createMany({ data: rows });

    // رفتار فعلی کیف پلتفرم: balance = کمیسیون خالص، pendingBalance = مالیات
    await tx.wallet.update({ where: { id: platform.id }, data: { balance: { increment: profit }, pendingBalance: { increment: taxTotal } } });

    if (p.paymentId) {
      await tx.payment.update({ where: { id: p.paymentId }, data: { status: 'PAID', paidAt: new Date(), gatewayRef: p.ref ?? null } });
    } else {
      await tx.payment.create({ data: { amount: checkout.totalAmount, method: p.method, status: 'PAID', gatewayRef: p.ref ?? null, checkoutId, paidAt: new Date() } });
    }

    // سفارش‌های pending تأیید می‌شوند (COD از قبل confirmed است؛ وضعیت پیشرفته عقب نمی‌رود)
    await tx.checkout.updateMany({ where: { id: checkoutId, status: 'PENDING' }, data: { status: 'CONFIRMED' } });
    await tx.order.updateMany({ where: { checkoutId, status: 'PENDING' }, data: { status: 'CONFIRMED' } });
    return checkout;
  }

  /** ادمین: ثبت پرداخت کارت‌به‌کارت یا دریافت نقدی COD */
  async adminMarkPayment(checkoutId: string, dto: AdminMarkPaymentDto) {
    await this.prisma.$transaction((tx) => this.finalizePaid(tx, checkoutId, { method: dto.method, ref: dto.paymentRef ?? null }), { timeout: 15_000 });
    return { success: true };
  }

  // ════════════════════════════════════════════════════════════
  // لغو (فقط پرداخت‌نشده). لغو سفارش پرداخت‌شده نیاز به workflow بازگشت وجه دارد
  // ════════════════════════════════════════════════════════════
  async cancelCheckout(user: AuthUser, checkoutId: string) {
    const productIds = await this.prisma.$transaction(async (tx) => {
      const c = await tx.checkout.findFirst({
        where: { id: checkoutId, ...(isStaff(user) ? {} : { userId: user.id }) },
        select: { id: true, status: true, paymentStatus: true },
      });
      if (!c) throw new NotFoundException('سفارش یافت نشد');
      if (c.status === 'CANCELLED') return null; // idempotent
      if (c.paymentStatus !== 'PENDING') throw new BadRequestException('سفارش پرداخت‌شده قابل لغو مستقیم نیست؛ از بخش مرجوعی/پشتیبانی اقدام کنید');

      const orders = await tx.order.findMany({ where: { checkoutId }, select: { status: true } });
      if (orders.some((o) => o.status !== 'PENDING' && o.status !== 'CONFIRMED')) {
        throw new BadRequestException('سفارش در مرحله‌ی ارسال است و قابل لغو نیست');
      }
      // قفل انتقال وضعیت (دو لغو همزمان = یک برگشت موجودی)
      const lock = await tx.checkout.updateMany({
        where: { id: checkoutId, paymentStatus: 'PENDING', status: { in: ['PENDING', 'CONFIRMED'] } },
        data: { status: 'CANCELLED' },
      });
      if (!lock.count) throw new ConflictException('وضعیت سفارش تغییر کرده است');

      const items = await tx.orderItem.findMany({ where: { order: { checkoutId } }, select: { offerId: true, quantity: true, productId: true } });
      await tx.order.updateMany({ where: { checkoutId, status: { in: ['PENDING', 'CONFIRMED'] } }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
      await restoreOfferStock(tx, items);
      await rollbackDiscountUsage(tx, [checkoutId]);
      return [...new Set(items.map((i) => i.productId))];
    });
    if (productIds?.length) void this.products.recomputeProducts(productIds).catch((e) => this.logger.warn(e.message));
    return { success: true };
  }

  // ════════════════════════════════════════════════════════════
  // وضعیت سفارش فروشگاه (ارسال/تحویل)
  // ════════════════════════════════════════════════════════════

  async updateOrderStatus(user: AuthUser, orderId: string, dto: UpdateOrderStatusDto) {
    const staff = isStaff(user);
    const storeScope = staff ? undefined : await this.ownStoreId(user);
    if (!staff && !storeScope) throw new ForbiddenException('شما فروشگاه ندارید');

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, ...(storeScope && { storeId: storeScope }) }, // مالکیت داخل where
        select: { id: true, status: true, checkoutId: true },
      });
      if (!order) throw new NotFoundException('سفارش یافت نشد');
      if (!NEXT_STATUS[order.status]?.includes(dto.status)) {
        throw new BadRequestException(`تغییر وضعیت از «${order.status}» به «${dto.status}» مجاز نیست`);
      }

      const now = new Date();
      const graceDays = Number(this.config.get('return.returnGraceDefualt')) || 7;
      const deadline = new Date(now.getTime() + 5_000);
      // const deadline = new Date(now.getTime() + graceDays * 86_400_000);

      // قفل خوش‌بینانه: اگر همزمان کسی وضعیت را عوض کرد، count=0
      const r = await tx.order.updateMany({
        where: { id: orderId, status: order.status },
        data: {
          status: dto.status,
          ...(dto.status === 'SHIPPED' && dto.trackingCode && { trackingCode: dto.trackingCode }),
          ...(dto.status === 'DELIVERED' && { deliveredAt: now, returnDeadline: deadline }),
        },
      });
      if (!r.count) throw new ConflictException('وضعیت سفارش همزمان تغییر کرد؛ دوباره تلاش کنید');

      if (dto.status === 'DELIVERED') {
        // سررسید تسویه از «تحویل» حساب می‌شود، نه از ثبت سفارش
        await tx.walletTransaction.updateMany({
          where: { orderId, type: 'SALE_SETTLEMENT', status: 'PENDING' },
          data: { settlementDate: deadline },
        });
      }

      const all = await tx.order.findMany({ where: { checkoutId: order.checkoutId }, select: { status: true } });
      await tx.checkout.update({ where: { id: order.checkoutId }, data: { status: checkoutStatusOf(all.map((x) => x.status)) } });
      return { success: true };
    });
  }

  // ════════════════════════════════════════════════════════════
  // ویرایش آدرس تحویل (مالک یا ادمین؛ قبل از ارسال)
  // ════════════════════════════════════════════════════════════
  async updateCheckoutShipping(user: AuthUser, id: string, dto: UpdateCheckoutDto) {
    const r = await this.prisma.checkout.updateMany({
      where: { id, status: { in: ['PENDING', 'CONFIRMED'] }, ...(isStaff(user) ? {} : { userId: user.id }) },
      data: {
        ...(dto.shippingName !== undefined && { shippingName: dto.shippingName }),
        ...(dto.shippingPhone !== undefined && { shippingPhone: dto.shippingPhone }),
        ...(dto.shippingProvince !== undefined && { shippingProvince: dto.shippingProvince }),
        ...(dto.shippingCity !== undefined && { shippingCity: dto.shippingCity }),
        ...(dto.shippingAddress !== undefined && { shippingAddress: dto.shippingAddress }),
        ...(dto.shippingPostal !== undefined && { shippingPostal: dto.shippingPostal }),
      },
    });
    if (!r.count) throw new NotFoundException('سفارش یافت نشد یا دیگر قابل ویرایش نیست');
    return { success: true };
  }

  // ════════════════════════════════════════════════════════════
  // خواندن
  // ════════════════════════════════════════════════════════════
  async getMyCheckouts(userId: string, q: SearchCheckouts) {
    const page = Math.max(Number(q.page) || 1, 1);
    const limit = this.limitOf(q.limit);
    const where: Prisma.CheckoutWhereInput = {
      userId,
      ...(q.status && q.status !== 'All' && { status: q.status }),
      ...(q.paymentStatus && q.paymentStatus !== 'All' && { paymentStatus: q.paymentStatus }),
      ...(q.checkoutNumber && { checkoutNumber: q.checkoutNumber }),
      ...(q.id && { id: q.id }),
    };
    const [checkouts, total] = await this.prisma.$transaction([
      this.prisma.checkout.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: q.order || 'desc' },
        select: { id: true, checkoutNumber: true, createdAt: true, discountAmount: true, paymentMethod: true, paymentStatus: true, status: true, paymentRef: true, totalAmount: true },
      }),
      this.prisma.checkout.count({ where }),
    ]);
    return { checkouts, pagination: pagination(total, page, limit) };
  }

  async getAdminCheckouts(q: SearchCheckouts) {
    const page = Math.max(Number(q.page) || 1, 1);
    const limit = this.limitOf(q.limit);
    const where: Prisma.CheckoutWhereInput = {
      ...(q.paymentStatus && q.paymentStatus !== 'All' && { paymentStatus: q.paymentStatus }),
      ...(q.status && q.status !== 'All' && { status: q.status }),
      ...(q.discountStatus && q.discountStatus !== 'All' && { discountStatus: q.discountStatus }),
      ...(q.paymentMethod && q.paymentMethod !== 'All' && { paymentMethod: q.paymentMethod }),
      ...(q.userId && { userId: q.userId }),
      ...(q.paymentRef && { paymentRef: q.paymentRef }),
      ...(q.discountId && { discountId: q.discountId }),
      ...(q.checkoutNumber && { checkoutNumber: q.checkoutNumber }),
      ...(q.id && { id: q.id }),
    };
    const [checkouts, total] = await this.prisma.$transaction([
      this.prisma.checkout.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: q.order || 'desc' } }),
      this.prisma.checkout.count({ where }),
    ]);
    return { checkouts, pagination: pagination(total, page, limit) };
  }

  private async listOrders(where: Prisma.OrderWhereInput, q: SearchOrders) {
    const page = Math.max(Number(q.page) || 1, 1);
    const limit = this.limitOf(q.limit);
    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: q.order || 'desc' } }),
      this.prisma.order.count({ where }), // count با همان where (قبلاً فقط storeId بود)
    ]);
    return { orders, pagination: pagination(total, page, limit) };
  }

  getAdminOrders(q: SearchOrders) {
    return this.listOrders(
      {
        ...(q.status && q.status !== 'All' && { status: q.status }),
        ...(q.storeId && { storeId: q.storeId }),
        ...(q.checkoutId && { checkoutId: q.checkoutId }),
        ...(q.orderId && { id: q.orderId }),
        ...(q.discountCodeId && { discountCodeId: q.discountCodeId }),
        ...(q.storeName && { storeName: q.storeName }),
        ...(q.trackingCode && { trackingCode: q.trackingCode }),
        ...(q.orderNumber && { orderNumber: q.orderNumber }),
        ...(q.userId && { userId: q.userId }),
      },
      q,
    );
  }

  getStoreOrders(storeId: string, q: SearchOrders) {
    return this.listOrders(
      {
        storeId,
        ...(q.status && q.status !== 'All' && { status: q.status }),
        ...(q.discountCodeId && { discountCodeId: q.discountCodeId }),
        ...(q.trackingCode && { trackingCode: q.trackingCode }),
        ...(q.orderId && { id: q.orderId }),
        ...(q.orderNumber && { orderNumber: q.orderNumber }),
      },
      q,
    );
  }

  /** جزئیات checkout: فقط مالک یا ادمین */
  async getCheckoutDetail(user: AuthUser, id: string) {
    const data = await this.prisma.checkout.findFirst({
      where: { id, ...(isStaff(user) ? {} : { userId: user.id }) },
      include: {
        orders: {
          include: {
            items: {
              select: { sku: true, name: true, price: true, originalPrice: true, total: true, quantity: true, returnedQty: true, attributes: true, colorName: true, colorHex: true, productId: true },
            },
          },
        },
      },
    });
    if (!data) throw new NotFoundException('سفارش یافت نشد');
    return data;
  }

  /** جزئیات یک سفارش فروشگاه: خریدار، همان فروشنده، یا ادمین */
  async getOrderDetail(user: AuthUser, id: string) {
    const storeid = isStaff(user) ? null : await this.ownStoreId(user);
    const data = await this.prisma.order.findFirst({
      where: {
        id,
        ...(!isStaff(user) && { OR: [{ userId: user.id }, ...(storeid ? [{ storeId: storeid }] : [])] }),
      },
      include: {
        items: true,
        checkout: {
          select: {
            checkoutNumber: true, paymentStatus: true, paymentMethod: true, shippingName: true, shippingPhone: true,
            shippingProvince: true, shippingCity: true, shippingAddress: true, shippingPostal: true,
          },
        },
      },
    });
    if (!data) throw new NotFoundException('سفارش یافت نشد');
    return data;
  }
}