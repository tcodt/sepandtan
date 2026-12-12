"use client";

import { useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2, Send, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  useAddTicketMessage,
  useMarkTicketRead,
  useTicketDetail,
} from "@/features/tickets/hooks";
import { useUserStore } from "@/lib/store/user-store";
import { cn } from "@/lib/utils";
import { priorityLabel, statusClass, statusLabel } from "./support-labels";

const replySchema = z.object({
  content: z.string().min(1, "پیام خالی است").max(4000),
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

type Props = { ticketId: string };

export function SupportTicketDetail({ ticketId }: Props) {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const { data, isLoading, isError, error, refetch } =
    useTicketDetail(ticketId);
  const markRead = useMarkTicketRead();
  const addMessage = useAddTicketMessage(ticketId);
  const replyId = useId();

  const form = useForm<ReplyForm>({
    resolver: zodResolver(replySchema),
    defaultValues: { content: "" },
  });

  useEffect(() => {
    if (!data?.id || data.isUserRead) return;
    markRead.mutate(data.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id, data?.isUserRead]);

  const onReply = form.handleSubmit(async (values) => {
    await addMessage.mutateAsync({ content: values.content.trim() });
    form.reset({ content: "" });
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "تیکت پیدا نشد"}
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            تلاش دوباره
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => router.replace("/support")}
          >
            بازگشت
          </Button>
        </div>
      </div>
    );
  }

  const closed = data.status === "CLOSED" || data.status === "RESOLVED";
  const messages = data.ticketMessages ?? [];

  return (
    <div
      dir="rtl"
      className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:px-6 sm:py-6"
    >
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ms-2 h-9 gap-1.5 rounded-xl"
          onClick={() => router.replace("/support")}
        >
          <ArrowRight className="size-4" />
          تیکت‌ها
        </Button>
      </div>

      <header className="space-y-3 rounded-2xl border border-border/70 bg-card/90 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-lg font-bold leading-snug text-foreground">
            {data.title}
          </h1>
          <Badge
            className={cn(
              "rounded-full border-0 text-[11px] ring-1",
              statusClass(data.status),
            )}
          >
            {statusLabel(data.status)}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>اولویت: {priorityLabel(data.priority)}</span>
          {data.trackingCode ? (
            <span dir="ltr" className="font-mono">
              کد: {data.trackingCode}
            </span>
          ) : null}
          <span>{formatFaDate(data.createdAt)}</span>
        </div>
      </header>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">گفتگو</h2>
        {messages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">
            هنوز پیامی ثبت نشده است.
          </p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => {
              const mine = m.senderId === user?.id || m.sender.role === "USER";
              return (
                <li
                  key={m.id}
                  className={cn("flex", mine ? "justify-start" : "justify-end")}
                >
                  <div
                    className={cn(
                      "max-w-[90%] rounded-2xl border px-3.5 py-2.5 sm:max-w-[80%]",
                      mine
                        ? "border-primary/20 bg-primary/10"
                        : "border-border bg-muted/50",
                    )}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <UserRound className="size-3" />
                      <span>
                        {m.sender.name || (mine ? "شما" : "پشتیبانی")}
                      </span>
                      <span>·</span>
                      <span>{formatFaDate(m.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {m.content}
                    </p>
                    {m.images?.length ? (
                      <ul className="mt-2 space-y-1">
                        {m.images.map((img) => (
                          <li key={img.id}>
                            <a
                              href={img.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-primary underline-offset-2 hover:underline"
                              dir="ltr"
                            >
                              تصویر پیوست
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!closed ? (
        <form
          onSubmit={onReply}
          className="space-y-2 rounded-2xl border border-border/70 bg-card p-4"
        >
          <Label htmlFor={replyId}>پاسخ شما</Label>
          <textarea
            id={replyId}
            rows={3}
            className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
            placeholder="پیام خود را بنویسید…"
            disabled={addMessage.isPending}
            {...form.register("content")}
          />
          {form.formState.errors.content ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.content.message}
            </p>
          ) : null}
          <Button
            type="submit"
            className="h-10 w-full rounded-xl gap-2 sm:w-auto"
            disabled={addMessage.isPending}
          >
            {addMessage.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
            ارسال پاسخ
          </Button>
        </form>
      ) : (
        <p className="text-center text-xs text-muted-foreground">
          این تیکت {statusLabel(data.status)} است و امکان ارسال پیام جدید ندارد.
        </p>
      )}
    </div>
  );
}
