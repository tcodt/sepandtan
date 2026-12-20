"use client";

import { useState, type ComponentType } from "react";
import {
  Banknote,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Snowflake,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { PriceInput } from "@/components/ui/price-input";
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
  if (!iso) return "ثبت نشده";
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

function StatCard({
  icon: Icon,
  label,
  value,
  gradient,
  iconClass,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
  gradient: string;
  iconClass: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-linear-to-br p-3.5 sm:p-4",
        gradient,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/70 shadow-sm backdrop-blur-sm">
          <Icon className={cn("size-5", iconClass)} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">{label}</p>
          <p className="text-base font-bold tabular-nums tracking-tight sm:text-lg">
            {formatToman(value)}
            <span className="ms-1 text-[10px] font-normal text-muted-foreground">
              تومان
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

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

  const [withdrawAmount, setWithdrawAmount] = useState<number>(0);

  const txs = txQ.data?.items ?? [];
  const totalTx = txQ.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalTx / 15) || 1);

  const onWithdraw = () => {
    if (!Number.isFinite(withdrawAmount) || withdrawAmount <= 0) return;
    withdrawM.mutate(withdrawAmount, {
      onSuccess: () => setWithdrawAmount(0),
    });
  };

  return (
    <div dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden
        >
          <div className="absolute -inset-e-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -inset-s-10 bottom-0 size-40 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
        </div>

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-inner">
              <Wallet className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                مالی مربی
              </h1>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                موجودی، درخواست برداشت و تاریخچه تراکنش‌های کیف پول.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 self-start rounded-xl sm:self-center"
            onClick={() => void walletQ.refetch()}
            disabled={walletQ.isFetching}
            aria-label="به‌روزرسانی"
          >
            <RefreshCw
              className={cn("size-4", walletQ.isFetching && "animate-spin")}
            />
          </Button>
        </div>
      </header>

      {walletQ.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-muted-foreground" />
        </div>
      ) : walletQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت کیف پول ناموفق بود
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void walletQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      ) : !wallet ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Wallet className="size-7 text-muted-foreground/60" aria-hidden />
            </span>
            <p className="text-sm font-semibold">کیف پول فعال نیست</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              برای مشاهده موجودی و تراکنش‌ها، کیف پول را فعال کنید.
            </p>
            <Button
              className="mt-1 h-10 gap-2 rounded-xl"
              disabled={createWallet.isPending}
              onClick={() => createWallet.mutate()}
            >
              {createWallet.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Plus className="size-4" aria-hidden />
              )}
              فعال‌سازی کیف پول
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <StatCard
              icon={Wallet}
              label="موجودی قابل استفاده"
              value={wallet.balance}
              gradient="from-primary/20 to-primary/5"
              iconClass="text-primary"
            />
            <StatCard
              icon={Clock}
              label="در انتظار تسویه"
              value={wallet.pendingBalance}
              gradient="from-amber-500/20 to-amber-500/5"
              iconClass="text-amber-600 dark:text-amber-400"
            />
            <StatCard
              icon={Banknote}
              label="درخواست برداشت"
              value={wallet.withdrawBalance}
              gradient="from-emerald-500/20 to-emerald-500/5"
              iconClass="text-emerald-600 dark:text-emerald-400"
            />
            <StatCard
              icon={Snowflake}
              label="مسدود"
              value={wallet.frozenBalance}
              gradient="from-sky-500/20 to-sky-500/5"
              iconClass="text-sky-600 dark:text-sky-400"
            />
          </div>

          <Card className="overflow-hidden border-border/70">
            <div className="h-1 bg-linear-to-l from-primary/80 via-emerald-500/60 to-transparent" />
            <CardContent className="space-y-3 p-4 sm:p-5">
              <h2 className="text-sm font-semibold">درخواست برداشت</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                مبلغ پس از تأیید پشتیبانی از موجودی قابل‌برداشت واریز می‌شود.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Label htmlFor="withdraw-amount" className="text-xs">
                    مبلغ (تومان)
                  </Label>
                  <PriceInput
                    id="withdraw-amount"
                    value={withdrawAmount}
                    onChange={setWithdrawAmount}
                    disabled={withdrawM.isPending}
                    placeholder="مثلاً ۵۰۰۰۰۰"
                  />
                </div>
                <Button
                  type="button"
                  className="h-11 rounded-xl sm:mt-6 sm:min-w-34"
                  disabled={withdrawM.isPending || withdrawAmount <= 0}
                  onClick={onWithdraw}
                >
                  {withdrawM.isPending ? (
                    <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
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
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : txs.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center text-xs text-muted-foreground">
                  هنوز تراکنشی ثبت نشده است.
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-2.5">
                {txs.map((tx) => (
                  <li key={tx.id}>
                    <Card className="border-border/70">
                      <CardContent className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-sm font-medium">
                            {(TYPE_FA[tx.type] ?? tx.type) || "تراکنش"}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Badge
                              variant="outline"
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
                          <span className="ms-1 text-[10px] font-normal text-muted-foreground">
                            تومان
                          </span>
                        </p>
                      </CardContent>
                    </Card>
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
                  className="h-9 rounded-xl"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  قبلی
                </Button>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {page.toLocaleString("fa-IR")} از{" "}
                  {totalPages.toLocaleString("fa-IR")}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 rounded-xl"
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
