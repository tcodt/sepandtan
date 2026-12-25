import { OrderStatus } from "../../generated/prisma/enums.js";

export function checkoutStatusOf(statuses: OrderStatus[]): OrderStatus {
    const active = statuses.filter((s) => s !== 'CANCELLED' && s !== 'RETURNED');
    if (!active.length) return statuses.every((s) => s === 'CANCELLED') ? 'CANCELLED' : 'RETURNED';
    const rank: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
    return active.reduce((min, s) => (rank.indexOf(s) < rank.indexOf(min) ? s : min));
}