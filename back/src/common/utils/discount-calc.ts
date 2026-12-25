import { Prisma } from "../../generated/prisma/client.js";

export type Dec = Prisma.Decimal;
type DecimalInput = string | number | Prisma.Decimal;

export const D = (v: DecimalInput | null | undefined) => new Prisma.Decimal(v ?? 0);
export const R = (v: Dec) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);

/** سقف‌دار کردن تخفیف: هیچ‌وقت منفی یا بیشتر از مبنا نمی‌شود؛ به پایین گرد می‌شود */
export function cap(base: Dec, type: string, value: Dec, max: Dec | null): Dec {
  if (base.lte(0)) return D(0);
  let amount = String(type).toLowerCase() === 'percentage' ? base.mul(value).div(100) : value;
  if (max?.gt(0)) amount = Prisma.Decimal.min(amount, max);
  return Prisma.Decimal.min(Prisma.Decimal.max(amount, D(0)), base).toDecimalPlaces(0, Prisma.Decimal.ROUND_FLOOR);
}

/** تقسیم یک مبلغ بین چند فروشگاه به نسبت مبنا؛ آخری باقی‌مانده را می‌گیرد پس جمع دقیقاً برابر است */
export function allocate(total: Dec, bases: Dec[]): Dec[] {
  if (!bases.length || total.lte(0)) return bases.map(() => D(0));
  const sum = bases.reduce((s, b) => s.add(b), D(0));
  if (sum.lte(0)) return bases.map(() => D(0));
  let remain = total;
  return bases.map((b, i) => {
    const share =
      i === bases.length - 1
        ? Prisma.Decimal.min(remain, b)
        : Prisma.Decimal.min(remain, b, total.mul(b).div(sum).toDecimalPlaces(0, Prisma.Decimal.ROUND_FLOOR));
    remain = remain.sub(share);
    return Prisma.Decimal.max(share, D(0));
  });
}
