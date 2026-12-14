"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Loader2,
  RefreshCw,
  Wallet,
  Snowflake,
  Clock,
  Banknote,
  Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCreateMyWallet,
  useMyWallet,
  useMyWalletTransactions,
  useRequestWithdraw,
} from "@/features/admin/wallet/hooks";
import { cn } from "@/lib/utils";

function formatToman(n: number) {
  return n.toLocaleString("fa-IR");
}

function formatFaDate(iso: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

const TYPE_FA: Record<string, string> = {
  DEPOSIT: "واریز",
  WITHDRAW: "برداشت",
  COMMISSION: "کمیسیون",
  SALE: "فروش",
  REFUND: "برگشت",
  ADJUSTMENT: "تعدیل",
};

const STATUS_FA: Record<string, string> = {
  PENDING: "در انتظار",
  COMPLETED: "انجام‌شده",
  FAILED: "ناموفق",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};

export function CoachFinancialScreen() {
  const walletQ = useMyWallet(true);
  const createWallet = useCreateMyWallet();
  const withdrawM = useRequestWithdraw();

  const wallet = walletQ.data ?? null;
  const [page, setPage] = useState(1);
  const txQ = useMyWalletTransactions(wallet?.id, {
    page,
    limit: 15,
    order: "desc",
  });

  const [withdrawAmount, setWithdrawAmount] = useState("");

  const cards = useMemo(() => {
    if (!wallet) return [];
    return [
      {
        key: "balance",
        label: "موجودی قابل استفاده",
        value: wallet.balance,
        icon: Wallet,
        className: "text-primary",
      },
      {
        key: "pending",
        label: "در انتظار تسویه",
        value: wallet.pendingBalance,
        icon: Clock,
        className: "text-amber-600 dark:text-amber-400",
      },
      {
        key: "withdraw",
        label: "درخواست برداشت",
        value: wallet.withdrawBalance,
        icon: Banknote,
        className: "text-emerald-600 dark:text-emerald-400",
      },
      {
        key: "frozen",
        label: "مسدود",
        value: wallet.frozenBalance,
        icon: Snowflake,
        className: "text-sky-600 dark:text-sky-400",
      },
    ];
  }, [wallet]);

  const txs = txQ.data?.items ?? [];
  const totalTx = txQ.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalTx / 15) || 1);

  const onWithdraw = () => {
    const amount = Number(withdrawAmount.replace(/,/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) return;
    withdrawM.mutate(amount, {
      onSuccess: () => setWithdrawAmount(""),
    });
  };

  return (
    <div
      dir="rtl"
      className="mx-auto max-w-2xl space-y-5 px-4 py-4 sm:px-6 sm:py-6"
    >
      <div className="flex items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ms-2 h-9 gap-1.5 rounded-xl"
        >
          <Link href="/coach">
            <ArrowRight className="size-4" />
            داشبورد
          </Link>
        </Button>
        <h1 className="text-base font-bold sm:text-lg">مالی مربی</h1>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 rounded-xl"
          onClick={() => void walletQ.refetch()}
          disabled={walletQ.isFetching}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", walletQ.isFetching && "animate-spin")}
          />
        </Button>
      </div>

      {walletQ.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : walletQ.isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-center text-sm text-destructive">
          دریافت کیف پول ناموفق بود
          <div className="mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void walletQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </div>
        </div>
      ) : !wallet ? (
        <Card className="rounded-3xl border-border/70">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <Wallet className="size-10 text-muted-foreground/50" />
            <p className="text-sm font-medium">کیف پول هنوز فعال نیست</p>
            <p className="text-xs text-muted-foreground">
              برای مشاهده موجودی و تراکنش‌ها، کیف پول خود را فعال کن.
            </p>
            <Button
              className="mt-1 h-10 rounded-xl gap-2"
              disabled={createWallet.isPending}
              onClick={() => createWallet.mutate()}
            >
              {createWallet.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              فعال‌سازی کیف پول
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cards.map((c) => (
              <Card
                key={c.key}
                className="rounded-2xl border-border/70 bg-card/90 shadow-sm"
              >
                <CardContent className="space-y-2 p-3.5">
                  <c.icon className={cn("size-4", c.className)} />
                  <p className="text-[11px] text-muted-foreground">{c.label}</p>
                  <p className="text-sm font-bold tabular-nums">
                    {formatToman(c.value)}
                    <span className="ms-1 text-[10px] font-normal text-muted-foreground">
                      تومان
                    </span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="rounded-2xl border-border/70">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-sm font-semibold">درخواست برداشت</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                مبلغ از موجودی قابل‌برداشت پس از تأیید پشتیبانی واریز می‌شود.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="withdraw-amount" className="text-xs">
                    مبلغ (تومان)
                  </Label>
                  <Input
                    id="withdraw-amount"
                    inputMode="numeric"
                    className="h-10 rounded-xl tabular-nums"
                    placeholder="مثلاً ۵۰۰۰۰۰"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    disabled={withdrawM.isPending}
                  />
                </div>
                <Button
                  type="button"
                  className="h-10 rounded-xl"
                  disabled={withdrawM.isPending || !withdrawAmount.trim()}
                  onClick={onWithdraw}
                >
                  {withdrawM.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  ثبت درخواست
                </Button>
              </div>
            </CardContent>
          </Card>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">تراکنش‌ها</h2>
              {txQ.isFetching ? (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              ) : null}
            </div>

            {txQ.isLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="size-6 animate-spin text-primary" />
              </div>
            ) : txs.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-xs text-muted-foreground">
                هنوز تراکنشی ثبت نشده است.
              </p>
            ) : (
              <ul className="space-y-2">
                {txs.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-3.5 py-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium">
                        {(TYPE_FA[tx.type] ?? tx.type) || "تراکنش"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px]"
                        >
                          {STATUS_FA[tx.status] ?? tx.status}
                        </Badge>
                        <span>{formatFaDate(tx.createdAt)}</span>
                      </div>
                      {tx.description ? (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {tx.description}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-sm font-bold tabular-nums">
                      {formatToman(tx.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {totalPages > 1 ? (
              <div className="flex items-center justify-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  قبلی
                </Button>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {page.toLocaleString("fa-IR")} /{" "}
                  {totalPages.toLocaleString("fa-IR")}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  بعدی
                </Button>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
