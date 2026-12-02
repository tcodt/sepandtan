"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { RefreshCw, Search, Shield, X } from "lucide-react";

import { CertificationList } from "@/components/admin/certifications/certification-list";
import {
  CertificationEmptyState,
  CertificationErrorState,
  CertificationListSkeleton,
} from "@/components/admin/certifications/certification-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminCertifications,
  useVerifyCertification,
} from "@/features/admin/certifications/hooks/use-admin-certifications";
import type { AdminCertificationsFilters } from "@/features/admin/certifications/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

export default function AdminCertificationsPage() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [verified, setVerified] =
    useState<NonNullable<AdminCertificationsFilters["verified"]>>("ALL");
  const [page, setPage] = useState(1);

  const searchId = useId();

  const filters = useMemo<AdminCertificationsFilters>(
    () => ({
      page,
      limit: 20,
      order: "desc",
      search: search || undefined,
      verified,
    }),
    [page, search, verified],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminCertifications(filters);
  const verifyMutation = useVerifyCertification();

  const items = data?.data ?? [];
  const pagination = data?.pagination;
  const hasFilter = verified !== "ALL" || !!search;

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setVerified("ALL");
    setPage(1);
  }, []);

  const displayError = error instanceof Error ? error.message : "خطای ناشناخته";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              مدارک مربی
            </h1>
            <p className="text-xs text-muted-foreground">
              تأیید یا لغو تأیید مدارک ارسال‌شده توسط مربی‌ها
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-auto"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          بروزرسانی
        </Button>
      </header>

      <section className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            جستجوی مدرک
          </label>
          <Input
            id={searchId}
            placeholder="عنوان، صادرکننده یا نام مربی…"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            className="h-10 ps-10 pe-9"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setPage(1);
              }}
              className="absolute inset-e-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="پاک کردن جستجو"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <Select
          value={verified}
          onValueChange={(v) => {
            setVerified(v as typeof verified);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-full sm:w-44">
            <SelectValue placeholder="وضعیت تأیید" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه</SelectItem>
            <SelectItem value="UNVERIFIED">در انتظار تأیید</SelectItem>
            <SelectItem value="VERIFIED">تأیید شده</SelectItem>
          </SelectContent>
        </Select>
      </section>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {isLoading
          ? "در حال بارگذاری…"
          : isError
            ? "—"
            : `${(pagination?.total ?? items.length).toLocaleString("fa-IR")} مدرک`}
      </p>

      <section aria-busy={isLoading || isFetching}>
        {isLoading ? (
          <CertificationListSkeleton />
        ) : isError ? (
          <CertificationErrorState
            message={displayError}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : items.length === 0 ? (
          <CertificationEmptyState
            hasFilter={hasFilter}
            onClear={clearFilters}
          />
        ) : (
          <CertificationList
            items={items}
            verifyingId={
              verifyMutation.isPending
                ? (verifyMutation.variables?.id ?? null)
                : null
            }
            onVerify={(id, isVerified) => {
              void verifyMutation.mutateAsync({ id, isVerified });
            }}
          />
        )}
      </section>

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.prevPage || isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            قبلی
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {pagination.page.toLocaleString("fa-IR")} /{" "}
            {pagination.totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.nextPage || isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </Button>
        </div>
      ) : null}
    </div>
  );
}
