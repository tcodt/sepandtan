import { Prisma } from "../../generated/prisma/client.js";
type DecimalInput = string | number | Prisma.Decimal;

// common/utils/pricing.util.ts  — به‌جای ۳ کپی در cart/variants/orders
const D = (v: DecimalInput | null | undefined) => new Prisma.Decimal(v ?? 0);

export function priceWithDiscount(
  price: DecimalInput,
  d?: { isActive: boolean; type: string; value: DecimalInput; startsAt: Date; endsAt: Date } | null,
  now = new Date(),
) {
  const base = D(price);
  if (!d || !d.isActive || d.startsAt > now || d.endsAt < now) return { price: base, percent: 0 };
  const raw = d.type === 'percentage' ? base.mul(D(d.value)).div(100) : D(d.value);
  const off = Prisma.Decimal.min(raw, base).toDecimalPlaces(0, Prisma.Decimal.ROUND_FLOOR); // floor مثل cap() فعلی
  return { price: base.sub(off), percent: base.gt(0) ? off.div(base).mul(100).round().toNumber() : 0 };
}