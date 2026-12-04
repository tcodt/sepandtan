/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileIcon,
  Film,
  ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  Trash2,
  Images,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useAdminMedia,
  useDeleteAdminMedia,
} from "@/features/admin/media/hooks/use-admin-media";
import type {
  AdminMediaFilters,
  AdminMediaItem,
  MediaUseCase,
} from "@/features/admin/media/types";
import { cn } from "@/lib/utils";

const USE_CASE_CHIPS: { id: MediaUseCase; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "PRODUCT", label: "محصول" },
  { id: "AVATAR", label: "آواتار" },
  { id: "THUMBNAIL", label: "بند انگشتی" },
  { id: "POST", label: "پست" },
  { id: "ATTACHMENT", label: "پیوست" },
  { id: "REPORTS", label: "گزارش" },
  { id: "REVIEW", label: "نظر" },
  { id: "MAINS", label: "اصلی" },
  { id: "WATERMARK", label: "واترمارک" },
];

const USE_CASE_FA: Record<string, string> = {
  ALL: "همه",
  PRODUCT: "محصول",
  AVATAR: "آواتار",
  THUMBNAIL: "بند انگشتی",
  POST: "پست",
  ATTACHMENT: "پیوست",
  REPORTS: "گزارش",
  REVIEW: "نظر",
  MAINS: "اصلی",
  WATERMARK: "واترمارک",
};

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function TypeIcon({ type }: { type: string }) {
  const t = type.toUpperCase();
  if (t === "VIDEO") return <Film className="size-6" />;
  if (t === "VOICE") return <Music className="size-6" />;
  if (t === "FILE") return <FileIcon className="size-6" />;
  return <ImageIcon className="size-6" />;
}

function MediaThumb({ item }: { item: AdminMediaItem }) {
  const [broken, setBroken] = useState(false);
  const isImage =
    item.type === "IMAGE" ||
    /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(item.url);

  if (!isImage || broken) {
    return (
      <div className="flex aspect-square w-full items-center justify-center bg-muted text-muted-foreground">
        <TypeIcon type={item.type} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.previewUrl}
      alt={item.alt || ""}
      loading="lazy"
      className="aspect-square w-full object-cover bg-muted"
      onError={() => setBroken(true)}
    />
  );
}

function MediaCard({
  item,
  busy,
  onDelete,
}: {
  item: AdminMediaItem;
  busy: boolean;
  onDelete: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-border/70 bg-card">
      <div className="relative">
        <MediaThumb item={item} />
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-linear-to-t from-black/70 to-transparent px-2 pb-2 pt-8 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            className="h-8 gap-1 text-xs"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2 className="size-3.5" aria-hidden />
            حذف
          </Button>
        </div>
        {item.isMain ? (
          <Badge
            className="absolute left-2 top-2 h-5 text-[10px]"
            variant="secondary"
          >
            اصلی
          </Badge>
        ) : null}
      </div>
      <div className="space-y-1 p-2.5">
        <div className="flex flex-wrap gap-1">
          <Badge variant="outline" className="h-5 text-[10px]">
            {USE_CASE_FA[item.useCase] ?? item.useCase}
          </Badge>
          <Badge variant="outline" className="h-5 text-[10px]">
            {item.type}
          </Badge>
        </div>
        {item.alt ? (
          <p className="truncate text-[11px] text-muted-foreground">
            {item.alt}
          </p>
        ) : null}
        {item.createdAt ? (
          <p className="text-[10px] text-muted-foreground">
            {formatDate(item.createdAt)}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export default function AdminMediaPage() {
  const [page, setPage] = useState(1);
  const [useCase, setUseCase] = useState<MediaUseCase>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<AdminMediaItem | null>(null);

  useEffect(() => {
    setPage(1);
  }, [useCase]);

  const filters = useMemo<AdminMediaFilters>(
    () => ({
      page,
      limit: 24,
      order: "desc",
      useCase,
    }),
    [page, useCase],
  );

  const listQ = useAdminMedia(filters);
  const deleteMut = useDeleteAdminMedia();

  const items = listQ.data?.data ?? [];
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Images className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              رسانه‌ها
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              مدیریت فایل‌ها و تصاویر آپلودشده در پلتفرم. حذف دائمی است.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0 self-start"
          onClick={() => void listQ.refetch()}
          disabled={listQ.isFetching}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", listQ.isFetching && "animate-spin")}
          />
        </Button>
      </header>

      <div
        className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="نوع استفاده"
      >
        {USE_CASE_CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={useCase === chip.id}
            onClick={() => setUseCase(chip.id)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              useCase === chip.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {!listQ.isLoading && !listQ.isError && total > 0 ? (
        <p className="text-xs text-muted-foreground">
          {total.toLocaleString("fa-IR")} فایل
        </p>
      ) : null}

      {listQ.isLoading ? (
        <div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4"
          aria-busy="true"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت رسانه‌ها ممکن نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {listQ.error instanceof Error
                ? listQ.error.message
                : "لطفاً دوباره تلاش کنید."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void listQ.refetch()}
            >
              <RefreshCw className="me-1.5 size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Images className="size-7" aria-hidden />
            </span>
            <p className="text-sm font-semibold">رسانه‌ای یافت نشد</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با این فیلتر فایلی وجود ندارد.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <MediaCard
                item={item}
                busy={deleteMut.isPending}
                onDelete={() => setDeleteTarget(item)}
              />
            </li>
          ))}
        </ul>
      )}

      {!listQ.isLoading && !listQ.isError && totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>حذف این فایل؟</AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed">
              فایل برای همیشه حذف می‌شود و ممکن است در محصول یا پروفایل شکسته
              نمایش داده شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleteMut.isPending} className="h-10">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                void deleteMut
                  .mutateAsync(deleteTarget.url)
                  .then(() => setDeleteTarget(null));
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
