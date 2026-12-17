/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useId, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2, Send, Trash2, UserRound } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useDeleteTicket,
  useReplyTicket,
  useTicketDetail,
  useUpdateTicket,
} from "@/features/admin/tickets/hooks/use-admin-tickets";
import type {
  TicketPriority,
  TicketStatus,
} from "@/features/admin/tickets/types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  WAITING: "در حال بررسی",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};

const PRIORITY_LABEL: Record<string, string> = {
  LOW: "کم",
  MEDIUM: "متوسط",
  HIGH: "زیاد",
  URGENT: "فوری",
  CRITICAL: "بحرانی",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400",
  WAITING: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-400",
  RESOLVED:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400",
  CLOSED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-400",
};

const replySchema = z.object({
  content: z.string().min(1, "متن پیام خالی است").max(4000),
});

type ReplyForm = z.infer<typeof replySchema>;

function formatFaDate(iso: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function AdminTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = String(params?.id ?? "");

  const { data, isLoading, isError, error, refetch } =
    useTicketDetail(ticketId);
  const updateMutation = useUpdateTicket();
  const replyMutation = useReplyTicket();
  const deleteMutation = useDeleteTicket();

  const [status, setStatus] = useState<TicketStatus>("PENDING");
  const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
  const replyId = useId();

  const form = useForm<ReplyForm>({
    resolver: zodResolver(replySchema),
    defaultValues: { content: "" },
  });

  useEffect(() => {
    if (!data) return;
    setStatus((data.status as TicketStatus) || "PENDING");
    setPriority((data.priority as TicketPriority) || "MEDIUM");
  }, [data]);

  const onSaveMeta = async () => {
    if (!ticketId) return;
    await updateMutation.mutateAsync({
      id: ticketId,
      input: {
        status,
        priority,
        isUserRead: data?.isUserRead ?? false,
      },
    });
  };

  const onReply = form.handleSubmit(async (values) => {
    await replyMutation.mutateAsync({
      id: ticketId,
      content: values.content.trim(),
    });
    form.reset({ content: "" });
  });

  const onDelete = async () => {
    if (!ticketId) return;
    await deleteMutation.mutateAsync(ticketId);
    router.replace("/admin/tickets");
  };

  if (!ticketId) {
    return (
      <div className="p-6 text-sm text-muted-foreground">شناسه نامعتبر است</div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-6 text-center">
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "تیکت پیدا نشد"}
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            تلاش دوباره
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => router.replace("/admin/tickets")}
          >
            لیست تیکت‌ها
          </Button>
        </div>
      </div>
    );
  }

  const messages = data.messages ?? [];
  const busy =
    updateMutation.isPending ||
    replyMutation.isPending ||
    deleteMutation.isPending;

  return (
    <div dir="rtl" className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ms-2 h-9 gap-1.5 rounded-xl"
          onClick={() => router.replace("/admin/tickets")}
        >
          <ArrowRight className="size-4" />
          تیکت‌ها
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-xl text-destructive hover:text-destructive"
              disabled={busy}
            >
              <Trash2 className="size-3.5" />
              حذف
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف تیکت</AlertDialogTitle>
              <AlertDialogDescription>
                آیا از حذف این تیکت مطمئن هستید؟ این عملیات قابل بازگشت نیست.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>انصراف</AlertDialogCancel>
              <AlertDialogAction
                disabled={busy}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => void onDelete()}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                حذف
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <header className="space-y-4 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-lg font-bold leading-snug text-foreground sm:text-xl">
            {data.title}
          </h1>
          <Badge
            variant="outline"
            className={cn(
              "rounded-full text-[11px]",
              STATUS_STYLES[data.status] ?? STATUS_STYLES.PENDING,
            )}
          >
            {STATUS_LABEL[data.status] ?? data.status}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {data.userName ? (
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3.5" />
              {data.userName}
            </span>
          ) : null}
          {data.trackingCode ? (
            <span className="font-mono" dir="ltr">
              {data.trackingCode}
            </span>
          ) : null}
          <span>{formatFaDate(data.createdAt)}</span>
          {data.orderNumber ? <span>سفارش {data.orderNumber}</span> : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">وضعیت</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as TicketStatus)}
              disabled={busy}
            >
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(STATUS_LABEL) as TicketStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">اولویت</Label>
            <Select
              value={priority}
              onValueChange={(v) => setPriority(v as TicketPriority)}
              disabled={busy}
            >
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PRIORITY_LABEL) as TicketPriority[]).map((p) => (
                  <SelectItem key={p} value={p}>
                    {PRIORITY_LABEL[p]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="h-9 rounded-xl"
          disabled={busy}
          onClick={() => void onSaveMeta()}
        >
          {updateMutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : null}
          ذخیره وضعیت
        </Button>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">گفتگو</h2>
        {messages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">
            هنوز پیامی ثبت نشده است.
          </p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => {
              const isStaff =
                (m.senderRole ?? "").toUpperCase().includes("ADMIN") ||
                (m.senderRole ?? "").toUpperCase() === "SUPERADMIN";
              return (
                <li
                  key={m.id}
                  className={cn(
                    "flex",
                    isStaff ? "justify-end" : "justify-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[92%] rounded-2xl border px-3.5 py-2.5 sm:max-w-[85%]",
                      isStaff
                        ? "border-primary/25 bg-primary/10"
                        : "border-border bg-muted/40",
                    )}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>
                        {m.senderName || (isStaff ? "پشتیبانی" : "کاربر")}
                      </span>
                      <span>·</span>
                      <span>{formatFaDate(m.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {m.content}
                    </p>
                    {m.images?.length ? (
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {m.images.map((img, idx) => {
                          const src = typeof img === "string" ? img : img.url;
                          return (
                            <li
                              key={
                                typeof img === "string"
                                  ? `${m.id}-${idx}`
                                  : img.id || `${m.id}-${idx}`
                              }
                            >
                              <a
                                href={src}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden rounded-lg border border-border"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={src}
                                  alt=""
                                  className="h-20 w-20 object-cover"
                                />
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form
        onSubmit={onReply}
        className="space-y-2 rounded-2xl border border-border/70 bg-card p-4"
      >
        <Label htmlFor={replyId}>پاسخ پشتیبانی</Label>
        <textarea
          id={replyId}
          rows={4}
          className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
          placeholder="پاسخ به کاربر…"
          disabled={busy}
          {...form.register("content")}
        />
        {form.formState.errors.content ? (
          <p className="text-xs text-destructive">
            {form.formState.errors.content.message}
          </p>
        ) : null}
        <Button type="submit" className="h-10 gap-2 rounded-xl" disabled={busy}>
          {replyMutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          ارسال پاسخ
        </Button>
      </form>
    </div>
  );
}
