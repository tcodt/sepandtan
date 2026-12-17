"use client";

import { useEffect, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2, Send } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

function formatTime(iso: string) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatDay(iso: string) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      weekday: "short",
      month: "short",
      day: "numeric",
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
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const form = useForm<ReplyForm>({
    resolver: zodResolver(replySchema),
    defaultValues: { content: "" },
  });

  const { ref: registerRef, ...contentReg } = form.register("content");

  useEffect(() => {
    if (!data?.id || data.isUserRead) return;
    markRead.mutate(data.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id, data?.isUserRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.ticketMessages?.length]);

  const onReply = form.handleSubmit(async (values) => {
    const text = values.content.trim();
    if (!text) return;
    await addMessage.mutateAsync({ content: text });
    form.reset({ content: "" });
  });

  // const handleReply = async (event: React.FormEvent<HTMLFormElement>) => {
  //   await onReply(event);
  //   if (textareaRef.current) {
  //     textareaRef.current.style.height = "auto";
  //   }
  // };

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "تیکت پیدا نشد"}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => router.replace("/support")}
          >
            فهرست تیکت‌ها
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
      className="flex min-h-dvh flex-col bg-muted/40 dark:bg-background"
    >
      {/* Sticky header — Telegram style */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-3 py-2.5 sm:px-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full"
            onClick={() => router.replace("/support")}
            aria-label="بازگشت"
          >
            <ArrowRight className="size-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold sm:text-base">
              {data.title}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {statusLabel(data.status)}
              {data.trackingCode ? (
                <>
                  {" · "}
                  <span dir="ltr" className="font-mono">
                    {data.trackingCode}
                  </span>
                </>
              ) : null}
              {" · "}
              {priorityLabel(data.priority)}
            </p>
          </div>
          <Badge
            className={cn(
              "hidden shrink-0 rounded-full border-0 text-[10px] sm:inline-flex",
              statusClass(data.status),
            )}
          >
            {statusLabel(data.status)}
          </Badge>
        </div>
      </header>

      {/* Messages */}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-2 sm:px-4">
        <div
          className={cn(
            "flex flex-1 flex-col gap-1.5 overflow-y-auto py-3",
            "min-h-[50vh] sm:min-h-[60vh]",
          )}
        >
          {messages.length === 0 ? (
            <p className="my-auto px-4 py-16 text-center text-sm text-muted-foreground">
              هنوز پیامی در این گفتگو نیست. اولین پیام را بنویس.
            </p>
          ) : (
            messages.map((m, idx) => {
              const mine =
                m.senderId === user?.id ||
                (m.sender?.role || "").toUpperCase() === "USER";
              const prev = messages[idx - 1];
              const showDay =
                !prev || formatDay(prev.createdAt) !== formatDay(m.createdAt);

              return (
                <div key={m.id} className="contents">
                  {showDay ? (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-muted/80 px-3 py-0.5 text-[11px] text-muted-foreground shadow-sm">
                        {formatDay(m.createdAt)}
                      </span>
                    </div>
                  ) : null}
                  <div
                    className={cn(
                      "flex w-full",
                      mine ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "relative max-w-[min(88%,28rem)] px-3 py-2 text-sm leading-relaxed shadow-sm",
                        mine
                          ? "rounded-2xl rounded-ee-md bg-primary text-primary-foreground"
                          : "rounded-2xl rounded-ss-md border border-border/60 bg-card text-card-foreground",
                      )}
                    >
                      {!mine && m.sender?.name ? (
                        <p className="mb-0.5 text-[11px] font-semibold text-primary">
                          {m.sender.name}
                        </p>
                      ) : null}
                      <p className="whitespace-pre-wrap break-words">
                        {m.content}
                      </p>
                      {m.images?.length ? (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {m.images.map((img) => (
                            <li key={img.id}>
                              <a
                                href={img.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden rounded-lg"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={img.url}
                                  alt=""
                                  className="max-h-40 max-w-full object-cover"
                                />
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <span
                        className={cn(
                          "mt-1 block text-end text-[10px] tabular-nums opacity-70",
                          mine
                            ? "text-primary-foreground/80"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatTime(m.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="sticky bottom-0 z-20 border-t border-border/80 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto w-full max-w-3xl px-2 py-2 sm:px-4 sm:py-3">
          {closed ? (
            <p className="rounded-2xl bg-muted/60 px-4 py-3 text-center text-xs text-muted-foreground">
              این گفتگو {statusLabel(data.status)} است و ارسال پیام جدید ممکن
              نیست.
            </p>
          ) : (
            <form
              onSubmit={onReply}
              className="flex items-end gap-2 rounded-2xl border border-border/80 bg-card p-1.5 shadow-sm sm:p-2"
            >
              <label htmlFor={replyId} className="sr-only">
                پیام
              </label>
              <textarea
                id={replyId}
                rows={1}
                placeholder="پیام…"
                disabled={addMessage.isPending}
                className={cn(
                  "max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm",
                  "placeholder:text-muted-foreground focus-visible:outline-none",
                  "disabled:opacity-50",
                )}
                {...contentReg}
                ref={(el) => {
                  registerRef(el);
                  textareaRef.current = el;
                }}
                onInput={(e) => {
                  const el = e.currentTarget;
                  el.style.height = "auto";
                  el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void onReply();
                  }
                }}
              />
              <Button
                type="submit"
                size="icon"
                className="size-10 shrink-0 rounded-xl"
                disabled={addMessage.isPending}
                aria-label="ارسال"
              >
                {addMessage.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </form>
          )}
          {form.formState.errors.content ? (
            <p className="mt-1 px-2 text-xs text-destructive">
              {form.formState.errors.content.message}
            </p>
          ) : (
            <p className="mt-1 hidden px-2 text-[10px] text-muted-foreground sm:block">
              Enter برای ارسال · Shift+Enter خط جدید
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
