import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateDiscountDto, SearchDiscountDto, UpdateDiscountDto } from './dto/discount.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DiscountType, Prisma, StatusDiscount } from '../../generated/prisma/client.js';
import { DiscountQueueService } from '../queues/discount/discount-queue.service.js';
import { OffersService } from '../offers/offers.service.js';
import { AuthUser, isStaff } from '../../common/types/auth-user.js';
import { ValidateDiscountDto } from './dto/validate.discount.dto.js';
import pagination from '../../common/utils/pagination.js';


type Decimal = Prisma.Decimal;

@Injectable()
export class DiscountsService {
  private readonly logger = new Logger(DiscountsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: DiscountQueueService,
    private readonly offers: OffersService,
    private readonly configService: ConfigService,
  ) { }

  // ───────────── helpers ─────────────
  /** فروشنده فقط تخفیف‌های فروشگاه خودش را می‌بیند/تغییر می‌دهد */

  private async ownerWhere(user: AuthUser): Promise<Prisma.DiscountCodeWhereInput> {
    if (isStaff(user)) return {};
    const storeId = await this.prisma.user.findUnique({ where: { id: user.id }, select: { store: { select: { id: true } } } })
    if (!storeId?.store?.id) throw new ForbiddenException('شما فروشگاه ندارید');
    return { storeId: storeId?.store?.id };
  }

  private async ownStoreId(user: AuthUser): Promise<string> {
    const storeId = await this.prisma.user.findUnique({ where: { id: user.id }, select: { store: { select: { id: true } } } })
    if (!storeId?.store?.id) throw new ForbiddenException('شما فروشگاه ندارید');
    return storeId?.store?.id;
  }

  /** خطای Redis نباید درخواست را fail کند؛ reconcile هر ۱۰ دقیقه جبران می‌کند */
  private async safeQueue(fn: () => Promise<unknown>) {
    try { await fn(); } catch (e) { this.logger.error(`queue op failed: ${(e as Error).message}`); }
  }

  private assertRules(a: { startsAt: Date; endsAt: Date; type: DiscountType; value: number; status: StatusDiscount }) {
    if (!(a.endsAt > a.startsAt)) throw new BadRequestException('تاریخ پایان باید بعد از تاریخ شروع باشد');
    if (a.value <= 0) throw new BadRequestException('مقدار تخفیف باید بیشتر از صفر باشد');
    if (a.type === 'PERCENTAGE' && a.value > 100) throw new BadRequestException('درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد');
    if (a.status === 'COMMISSION' && a.type !== 'PERCENTAGE') throw new BadRequestException('تخفیف کمیسیون فقط باید درصدی باشد');
  }

  private async scheduleJobs(d: { id: string; startsAt: Date; endsAt: Date }) {
    await this.safeQueue(async () => {
      await this.queue.cancelJobs(d.id);
      await this.queue.scheduleExpire(d.id, d.endsAt);
      if (d.startsAt > new Date()) await this.queue.scheduleActivate(d.id, d.startsAt);
    });
  }

  // ───────────── CRUD ─────────────
  async findAll(user: AuthUser, query: SearchDiscountDto) {
    const { code, status, type, isActive, limit, order, page, userId } = query;
    const pageNum = Math.max(Number(page) || 1, 1);
    const limitPage = Math.min(Number(limit) || Number(this.configService.get('limit.discounts')) || 10, 100);
    const where: Prisma.DiscountCodeWhereInput = {
      ...(await this.ownerWhere(user)),
      ...(code && { code: { contains: code, mode: 'insensitive' } }),
      ...(status && status !== 'All' && { status }),
      ...(isActive !== undefined && { isActive }),
      ...(userId && isStaff(user) && { userId }),
      ...(type && { type }),
    };
    const [discounts, total] = await Promise.all([
      this.prisma.discountCode.findMany({
        where, skip: (pageNum - 1) * limitPage, take: limitPage, orderBy: { createdAt: order || 'desc' },
        include: {
          store: { select: { id: true, name: true, slug: true } },
          user: { select: { id: true, username: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.discountCode.count({ where }),
    ]);
    return { discounts, pagination: pagination(total, pageNum, limitPage) };
  }

  /** لیست سبک برای سلکتور تخفیف در فرم Offer */
  async listDiscount(user: AuthUser) {
    return this.prisma.discountCode.findMany({
      where: { status: 'PRODUCT', ...(await this.ownerWhere(user)) },
      select: { id: true, code: true, isActive: true, type: true, value: true, storeId: true, startsAt: true, endsAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async create(user: AuthUser, dto: CreateDiscountDto) {
    const staff = isStaff(user);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    const storeId = staff ? null : await this.ownStoreId(user);
    this.assertRules({ startsAt, endsAt, type: dto.type, value: dto.value, status: dto.status });

    let ownerStoreId: string | null = null;
    let storeIds: string[] = [];
    if (!staff) {
      if (dto.status !== 'PRODUCT' && dto.status !== 'STORE')
        throw new ForbiddenException('فروشنده فقط می‌تواند تخفیف «محصول» یا «فروشگاه» بسازد');
      ownerStoreId = storeId!;
      storeIds = [ownerStoreId];
    } else {
      storeIds = dto.storeIds ?? [];
      if (dto.status === 'PRODUCT') {
        if (!storeIds[0]) throw new BadRequestException('برای تخفیف محصول، فروشگاه مالک را مشخص کنید');
        ownerStoreId = storeIds[0];
      }
      if (dto.status === 'STORE' && !storeIds.length) throw new BadRequestException('حداقل یک فروشگاه انتخاب کنید');
      if (dto.status === 'COACH' && !dto.coachIds?.length) {
        throw new BadRequestException('حداقل یک مربی برای این تخفیف انتخاب کنید');
      }
    }

    try {
      const discount = await this.prisma.$transaction(async (tx) => {
        const d = await tx.discountCode.create({
          data: {
            code: dto.code.toUpperCase(), type: dto.type, status: dto.status, value: dto.value,
            minOrderAmount: dto.minOrderAmount ?? 0, maxDiscount: dto.maxDiscount ?? null,
            usageLimit: dto.usageLimit ?? 0, perUserLimit: dto.perUserLimit ?? 0,
            description: dto.description ?? null, isActive: dto.isActive ?? true,
            startsAt, endsAt, userId: user.id, storeId: ownerStoreId,
          },
          select: { id: true, startsAt: true, endsAt: true },
        });
        if (dto.status === 'STORE') {
          await tx.discountCodeStore.createMany({
            data: storeIds.map((storeId) => ({ discountCodeId: d.id, storeId })), skipDuplicates: true,
          });
        }
        if (dto.status === 'COACH') {
          await tx.discountCodeCoach.createMany({
            data: (dto.coachIds ?? []).map((coachId) => ({ discountCodeId: d.id, coachId })),
            skipDuplicates: true,
          });
        }
        return d;
      });
      await this.scheduleJobs(discount);
      return { success: true, id: discount.id };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new BadRequestException('این کد تخفیف قبلاً ثبت شده است');
        if (e.code === 'P2003') throw new BadRequestException('فروشگاه انتخاب‌شده معتبر نیست');
      }
      throw e;
    }
  }

  async update(user: AuthUser, discountId: string, dto: UpdateDiscountDto) {
    const existing = await this.prisma.discountCode.findFirst({
      where: { id: discountId, ...(await this.ownerWhere(user)) },
      select: { id: true, status: true, type: true, value: true, startsAt: true, endsAt: true },
    });
    if (!existing) throw new NotFoundException('کد تخفیف یافت نشد');

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : existing.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : existing.endsAt;
    this.assertRules({
      startsAt, endsAt,
      type: dto.type ?? existing.type,
      value: dto.value ?? Number(existing.value),
      status: existing.status, // نوع (status) بعد از ساخت قابل تغییر نیست
    });

    const data: Prisma.DiscountCodeUpdateInput = {
      ...(dto.code && { code: dto.code.toUpperCase() }),
      ...(dto.type && { type: dto.type }),
      ...(dto.value !== undefined && { value: dto.value }),
      ...(dto.minOrderAmount !== undefined && { minOrderAmount: dto.minOrderAmount }),
      ...(dto.maxDiscount !== undefined && { maxDiscount: dto.maxDiscount }),
      ...(dto.usageLimit !== undefined && { usageLimit: dto.usageLimit }),
      ...(dto.perUserLimit !== undefined && { perUserLimit: dto.perUserLimit }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      startsAt, endsAt,
    };

    try {
      await this.prisma.$transaction(async (tx) => {
        if (isStaff(user) && existing.status === 'COACH' && dto.coachIds) {
          if (!dto.coachIds.length) throw new BadRequestException('حداقل یک مربی برای این تخفیف انتخاب کنید');
          await tx.discountCodeCoach.deleteMany({ where: { discountCodeId: discountId } });
          await tx.discountCodeCoach.createMany({
            data: dto.coachIds.map((coachId) => ({ discountCodeId: discountId, coachId })),
            skipDuplicates: true,
          });
        }
        await tx.discountCode.update({ where: { id: discountId }, data });

        if (isStaff(user) && existing.status === 'STORE' && dto.storeIds) {
          if (!dto.storeIds.length) throw new BadRequestException('حداقل یک فروشگاه انتخاب کنید');
          await tx.discountCodeStore.deleteMany({ where: { discountCodeId: discountId } });
          await tx.discountCodeStore.createMany({
            data: dto.storeIds.map((storeId) => ({ discountCodeId: discountId, storeId })), skipDuplicates: true,
          });
        }
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new BadRequestException('این کد تخفیف قبلاً ثبت شده است');
        if (e.code === 'P2003') throw new BadRequestException('فروشگاه انتخاب‌شده معتبر نیست');
      }
      throw e;
    }

    if (existing.status === 'PRODUCT') await this.safeQueue(() => this.queue.enqueueImmediateSync(discountId));
    await this.scheduleJobs({ id: discountId, startsAt, endsAt });
    return { success: true };
  }

  async delete(user: AuthUser, id: string) {
    const d = await this.prisma.discountCode.findFirst({
      where: { id, ...(await this.ownerWhere(user)) }, select: { id: true, status: true, usedCount: true },
    });
    if (!d) throw new NotFoundException('کد تخفیف یافت نشد');
    if (d.usedCount > 0) throw new BadRequestException('این کد قبلاً استفاده شده و قابل حذف نیست؛ غیرفعالش کنید');

    await this.safeQueue(() => this.queue.cancelJobs(id));
    let productIds: string[] = [];
    if (d.status === 'PRODUCT') productIds = await this.offers.detachDiscount(id); // قیمت Offerها به حالت اصلی
    await this.prisma.discountCode.delete({ where: { id } });
    if (productIds.length) await this.safeQueue(() => this.queue.enqueueSyncForProducts(productIds));
    return { success: true };
  }

  async toggleActive(user: AuthUser, id: string) {
    const d = await this.prisma.discountCode.findFirst({
      where: { id, ...(await this.ownerWhere(user)) }, select: { id: true, status: true, isActive: true },
    });
    if (!d) throw new NotFoundException('کد تخفیف یافت نشد');
    await this.prisma.discountCode.update({ where: { id }, data: { isActive: !d.isActive } });
    if (d.status === 'PRODUCT') await this.safeQueue(() => this.queue.enqueueImmediateSync(id));
    return { success: true };
  }

  // ───────────── validate (فعلاً بدون تغییر منطق؛ مرحله‌ی Orders اصلاح می‌شود) ─────────────
  async validate(body: ValidateDiscountDto, userId: string) {
    const code = body.code?.trim().toUpperCase();
    const stores = body.stores || [];
    if (!code) throw new BadRequestException('کد تخفیف را وارد کنید');
    if (!stores.length) throw new BadRequestException('سبد خرید خالی است');

    const discount = await this.prisma.discountCode.findUnique({
      where: { code },
      select: {
        id: true, code: true, type: true, status: true, value: true,
        minOrderAmount: true, maxDiscount: true, usageLimit: true, usedCount: true,
        perUserLimit: true, startsAt: true, endsAt: true, isActive: true,
        discountCodeStores: { select: { storeId: true } },
      },
    });
    if (discount?.status === StatusDiscount.COACH || discount?.status === StatusDiscount.PLAN) {
      throw new BadRequestException('این کد برای خرید پلن یا خدمات مربی است و باید در مرحله پرداخت خدمات اعمال شود');
    }
    if (!discount) throw new BadRequestException('کد تخفیف یافت نشد');
    if (discount.status === StatusDiscount.PRODUCT) throw new BadRequestException('تخفیف محصول کد تخفیف ندارد و باید از خود Offer اعمال شود');

    const now = Date.now();
    if (!discount.isActive) throw new BadRequestException('کد تخفیف غیرفعال است');
    if (now < discount.startsAt.getTime()) throw new BadRequestException('کد تخفیف هنوز فعال نشده است');
    if (now > discount.endsAt.getTime()) throw new BadRequestException('کد تخفیف منقضی شده است');
    if (discount.usageLimit > 0 && discount.usedCount >= discount.usageLimit) throw new BadRequestException('ظرفیت استفاده از این کد تخفیف تکمیل شده است');
    if (discount.perUserLimit > 0) {
      const used = await this.prisma.discountCodeUsage.count({ where: { discountCodeId: discount.id, userId } });
      if (used >= discount.perUserLimit) throw new BadRequestException('شما بیش از حد مجاز از این کد تخفیف استفاده کرده‌اید');
    }

    const D = (v: any) => new Prisma.Decimal(v || 0);
    const R = (v: Decimal) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);
    const isPercent = (t: any) => String(t).toLowerCase() === 'PERCENTAGE';
    const cap = (base: Decimal, type: any, value: Decimal, max: Decimal | null) => {
      if (base.lte(0)) return D(0);
      let amount = isPercent(type) ? base.mul(value).div(100) : value;
      if (max?.gt(0)) amount = Prisma.Decimal.min(amount, max);
      return Prisma.Decimal.min(Prisma.Decimal.max(amount, D(0)), base).toDecimalPlaces(0, Prisma.Decimal.ROUND_FLOOR);
    };
    const allocate = (total: Decimal, bases: Decimal[]) => {
      if (!bases.length || total.lte(0)) return bases.map(() => D(0));
      const sum = bases.reduce((s, b) => s.add(b), D(0));
      if (sum.lte(0)) return bases.map(() => D(0));
      let remain = total;
      return bases.map((b, i) => {
        const share = i === bases.length - 1 ? remain : Prisma.Decimal.min(remain, b, total.mul(b).div(sum).toDecimalPlaces(0, Prisma.Decimal.ROUND_FLOOR));
        remain = remain.sub(share);
        return Prisma.Decimal.max(share, D(0));
      });
    };

    const prepared = stores.map((store) => {
      const carts = (store.carts || []).map((cart) => ({ cart, price: D(cart.totalPrice), productDiscount: D(cart.totalDiscount) }));
      return {
        store,
        subtotal: carts.reduce((s, c) => s.add(c.price), D(0)),
        commissionRate: D(store.commissionRate ?? store.carts?.[0]?.product?.store?.commissionRate),
        taxRate: D((store as any).taxRate ?? 10),
        carts,
      };
    });
    const subtotal = prepared.reduce((s, x) => s.add(x.subtotal), D(0));
    const minOrder = D(discount.minOrderAmount);
    const maxDiscount = discount.maxDiscount == null ? null : D(discount.maxDiscount);
    const value = D(discount.value);
    const isCommission = discount.status === StatusDiscount.COMMISSION;

    const cartsOf = (p: (typeof prepared)[number], coupon: Decimal) => {
      const shares = coupon.gt(0) ? allocate(coupon, p.carts.map((c) => c.price)) : p.carts.map(() => D(0));
      return p.carts.map((c, i) => ({
        ...c.cart,
        discountAmount: c.productDiscount.add(shares[i]),
        totalAfterDiscount: c.price.sub(shares[i]),
      }));
    };
    const storeOf = (p: (typeof prepared)[number], coupon: Decimal, takeFromPrice: boolean) => ({
      storeId: p.store.storeId,
      storeName: p.store.storeName,
      storeSlug: p.store.storeSlug,
      subtotal: R(p.subtotal),
      discountAmount: R(coupon),
      totalAfterDiscount: R(takeFromPrice ? Prisma.Decimal.max(D(0), p.subtotal.sub(coupon)) : p.subtotal),
      carts: cartsOf(p, takeFromPrice ? coupon : D(0)),
    });
    const result = (eligible: boolean, amount: Decimal, list: ReturnType<typeof storeOf>[]) => ({
      eligible,
      discountId: discount.id,
      code: discount.code,
      type: discount.type,
      status: discount.status,
      subtotal: R(subtotal),
      discountAmount: R(amount),
      totalAfterDiscount: R(eligible ? Prisma.Decimal.max(D(0), subtotal.sub(amount)) : subtotal),
      minOrderAmount: R(minOrder),
      maxDiscount,
      stores: list,
    });
    const untouched = () => prepared.map((p) => storeOf(p, D(0), false));

    if (discount.status === StatusDiscount.PLATFORM) {
      const shares = prepared.map((p) => {
        if (p.subtotal.lt(minOrder)) return D(0);

        return cap(
          p.subtotal,
          discount.type,
          value,
          maxDiscount
        );
      });

      const amount = shares.reduce(
        (sum, share) => sum.add(share),
        D(0)
      );

      if (amount.lte(0)) {
        return result(false, D(0), untouched());
      }

      return result(
        true,
        amount,
        prepared.map((p, i) => storeOf(p, shares[i], true))
      );
    }

    if (discount.status === StatusDiscount.STORE) {
      const allowed = new Set(discount.discountCodeStores.map((x) => x.storeId));
      if (!prepared.some((p) => allowed.has(p.store.storeId))) throw new BadRequestException('این کد تخفیف شامل فروشگاه‌های سبد خرید شما نمی‌شود');
      const shares = prepared.map((p) => (!allowed.has(p.store.storeId) || p.subtotal.lt(minOrder) ? D(0) : cap(p.subtotal, discount.type, value, maxDiscount)));
      const amount = shares.reduce((s, x) => s.add(x), D(0));
      if (amount.lte(0)) return result(false, D(0), untouched());
      return result(true, amount, prepared.map((p, i) => storeOf(p, shares[i], true)));
    }

    if (isCommission) {
      if (discount.type !== DiscountType.PERCENTAGE) throw new BadRequestException('تخفیف کمیسیون فقط باید درصدی باشد');
      const shares = prepared.map((p) => {
        if (p.subtotal.lt(minOrder)) return D(0);
        const base = p.subtotal.sub(p.subtotal.mul(p.taxRate).div(100));
        let raw = base.mul(Prisma.Decimal.min(p.commissionRate, value)).div(100);
        if (maxDiscount?.gt(0)) raw = Prisma.Decimal.min(raw, maxDiscount);
        return Prisma.Decimal.max(R(raw), D(0));
      });
      const amount = shares.reduce((s, x) => s.add(x), D(0));
      if (amount.lte(0)) return result(false, D(0), untouched());
      return result(true, amount, prepared.map((p, i) => storeOf(p, shares[i], true)));
    }

    throw new BadRequestException('نوع تخفیف نامعتبر است');
  }
}
