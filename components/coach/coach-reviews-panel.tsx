"use client";

/**
 * D5 — Coach reviews list + reply
 * Uses GET /coach/review with catalog fallback (see review-api)
 * Rules: no em-dash · useWatch · no window.confirm
 */

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquareQuote, Loader2, Star, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMyCoachReviews,
  useReplyToCoachReview,
} from "@/features/coaches/review-hooks";
import { useMyCoachProfile } from "@/features/coaches/hooks";
import type {
  CoachReviewItem,
  CoachReviewStatusFilter,
} from "@/features/coaches/review-api";
import { cn } from "@/lib/utils";

const FILTERS: { id: CoachReviewStatusFilter; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "APPROVED", label: "تأییدشده" },
  { id: "PENDING", label: "در انتظار" },
  { id: "REJECTED", label: "ردشده" },
];

const replySchema = z.object({
  answer: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(2000),
});

type ReplyValues = z.infer<typeof replySchema>;

function formatDate(iso: string | null): string {
  if (!iso) return "بدون تاریخ";
  try {
    return new Date(iso).toLocaleDateString("fa-IR");
  } catch {
    return "بدون تاریخ";
  }
}

function Stars({ value }: { value: number }) {
  const n = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${n} از ۵`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "size-3.5",
            i < n
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40",
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

function ReviewCard({
  item,
  onReply,
  replying,
}: {
  item: CoachReviewItem;
  onReply: (id: string, answer: string) => Promise<void>;
  replying: boolean;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm<ReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { answer: item.answerReview ?? "" },
  });
  const answer = useWatch({ control: form.control, name: "answer" });

  const authorLabel = item.isAnonymous
    ? "کاربر ناشناس"
    : (item.author?.name ?? "کاربر");

  const submit = form.handleSubmit(async (values) => {
    await onReply(item.id, values.answer);
    setOpen(false);
  });

  return (
    <li className="space-y-2 rounded-xl border border-border/60 bg-card px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
            <UserRound className="size-4 text-muted-foreground" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{authorLabel}</p>
            <p className="text-[11px] text-muted-foreground">
              {formatDate(item.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Stars value={item.coachRating} />
          {item.isVerified ? (
            <Badge
              variant="outline"
              className="h-5 border-emerald-500/30 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              تأییدشده
            </Badge>
          ) : null}
        </div>
      </div>

      {item.body ? (
        <p className="text-sm leading-relaxed text-foreground/90">
          {item.body}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">بدون متن</p>
      )}

      <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
        <span>برنامه: {item.planRating.toLocaleString("fa-IR")}</span>
        <span>·</span>
        <span>تغذیه: {item.dietRating.toLocaleString("fa-IR")}</span>
      </div>

      {item.answerReview ? (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
          <p className="text-[11px] font-medium text-primary">پاسخ شما</p>
          <p className="mt-0.5 text-sm leading-relaxed">{item.answerReview}</p>
        </div>
      ) : null}

      {!open ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-9 rounded-xl"
          onClick={() => setOpen(true)}
        >
          {item.answerReview ? "ویرایش پاسخ" : "پاسخ دادن"}
        </Button>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <Textarea
            rows={3}
            className="resize-none rounded-xl"
            placeholder="پاسخ محترمانه به نظر…"
            {...form.register("answer")}
          />
          {form.formState.errors.answer ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.answer.message}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              type="submit"
              size="sm"
              className="h-9 rounded-xl"
              disabled={replying || !answer?.trim()}
            >
              {replying ? (
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
              ) : null}
              ارسال پاسخ
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-9 rounded-xl"
              onClick={() => setOpen(false)}
            >
              انصراف
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

export function CoachReviewsPanel() {
  const profileQ = useMyCoachProfile(true);
  const coachId = profileQ.data?.id ?? null;

  const [status, setStatus] = useState<CoachReviewStatusFilter>("ALL");
  const listQ = useMyCoachReviews({
    status,
    page: 1,
    coachId,
    // wait for profile so catalog fallback has coachId on 404
    enabled: !profileQ.isLoading,
  });
  const replyMut = useReplyToCoachReview();

  const items = useMemo(() => listQ.data?.items ?? [], [listQ.data?.items]);

  if (profileQ.isLoading || listQ.isLoading) {
    return <Skeleton className="h-48 w-full rounded-2xl" />;
  }

  if (listQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="space-y-2 py-8 text-center">
          <p className="text-sm text-destructive">دریافت نظرات ناموفق بود</p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            onClick={() => void listQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageSquareQuote className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold">نظرات هنرجویان</h2>
            <p className="text-[11px] text-muted-foreground">
              پاسخ عمومی به نظرات ثبت‌شده
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                status === f.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground",
              )}
              onClick={() => setStatus(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            هنوز نظری ثبت نشده است
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
                replying={replyMut.isPending}
                onReply={async (id, answer) => {
                  await replyMut.mutateAsync({ id, answer });
                }}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
