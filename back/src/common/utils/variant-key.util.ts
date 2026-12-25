import { createHash } from 'crypto';

/**
 * کلید یکتای تنوع: رنگ + ویژگی‌ها (مرتب). دو فروشنده‌ای که «قرمز / XL» را وارد کنند
 * به یک variant می‌رسند و فقط Offerشان جدا می‌ماند.
 */
export function buildVariantKey(
  colorId: string | null | undefined,
  attrs: { attributeId: string; value: string }[] = [],
): string {
  const parts = attrs
    .map((a) => `${a.attributeId}=${a.value.trim().toLowerCase()}`)
    .sort()
    .join(';');
  return createHash('md5').update(`${colorId ?? ''}|${parts}`).digest('hex');
}
