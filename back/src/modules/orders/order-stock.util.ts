import { randomInt } from 'crypto';
import { Prisma } from '../../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const seg = (n: number) => Array.from({ length: n }, () => CHARS[randomInt(CHARS.length)]).join('');
export const trackingCode = (prefix = 'TXN') => `${prefix}-${seg(4)}-${seg(4)}-${seg(4)}`;

/** برگشت موجودی Offerها با یک UPDATE دسته‌ای */
export async function restoreOfferStock(tx: Tx, items: { offerId: string | null; quantity: number }[]) {
  const by = new Map<string, number>();
  for (const it of items) if (it.offerId) by.set(it.offerId, (by.get(it.offerId) ?? 0) + it.quantity);
  if (!by.size) return;
  const ids = [...by.keys()];
  const qtys = ids.map((i) => by.get(i)!);
  await tx.$executeRaw`
    UPDATE offers o
       SET quantity = o.quantity + v.qty,
           sale_count = GREATEST(o.sale_count - v.qty, 0),
           updated_at = now()
      FROM (SELECT unnest(${ids}::text[]) AS id, unnest(${qtys}::int[]) AS qty) v
     WHERE o.id = v.id`;
}

/** برگشت مصرف کد تخفیف برای چند checkout (لغو/انقضا) در یک statement */
export async function rollbackDiscountUsage(tx: Tx, checkoutIds: string[]) {
  if (!checkoutIds.length) return;
  await tx.$executeRaw`
    WITH del AS (
      DELETE FROM discount_code_usages WHERE checkout_id = ANY(${checkoutIds}::text[]) RETURNING discount_code_id
    ), c AS (
      SELECT discount_code_id, count(*)::int AS cnt FROM del GROUP BY discount_code_id
    )
    UPDATE discount_codes d SET used_count = GREATEST(d.used_count - c.cnt, 0)
      FROM c WHERE d.id = c.discount_code_id`;
}
