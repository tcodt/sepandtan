import type { TicketPriority, TicketStatus } from "@/features/tickets/types";

export const STATUS_FA: Record<string, string> = {
  PENDING: "در انتظار",
  WAITING: "در حال بررسی",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته‌شده",
};

export const PRIORITY_FA: Record<string, string> = {
  LOW: "کم",
  MEDIUM: "متوسط",
  HIGH: "بالا",
  URGENT: "فوری",
  CRITICAL: "اضطراری",
};

export function statusLabel(s: TicketStatus | string): string {
  return STATUS_FA[s] ?? s;
}

export function priorityLabel(p: TicketPriority | string): string {
  return PRIORITY_FA[p] ?? p;
}

export function statusClass(s: string): string {
  switch (s) {
    case "RESOLVED":
      return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300";
    case "CLOSED":
      return "bg-muted text-muted-foreground ring-border";
    case "WAITING":
      return "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300";
    case "PENDING":
    default:
      return "bg-amber-500/10 text-amber-800 ring-amber-500/25 dark:text-amber-300";
  }
}
