"use client";

/**
 * Admin Media library
 * GET /media (useCase required, includes ALL)
 * DELETE /media/{url} — path is media url key, not id
 */

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  File,
  Film,
  ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminMedia,
  useDeleteAdminMedia,
} from "@/features/admin/media/hooks/use-admin-media";
import type {
  AdminMediaFilters,
  AdminMediaItem,
  MediaUseCase,
} from "@/features/admin/media/types";

const PAGE_SIZE = 24;

const USE_CASE_OPTIONS: { id: MediaUseCase; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "AVATAR", label: "آواتار" },
  { id: "PRODUCT", label: "محصول" },
  { id: "POST", label: "پست" },
  { id: "ATTACHMENT", label: "پیوست" },
  { id: "THUMBNAIL", label: "بندانگشتی" },
  { id: "WATERMARK", label: "واترمارک" },
  { id: "REPORTS", label: "گزارش" },
  { id: "MAINS", label: "اصلی" },
  { id: "REVIEW", label: "نظر" },
];

function TypeIcon({ type }: { type: string }) {
  const t = type.toUpperCase();
  if (t.includes("VIDEO")) return <Film className="size-3.5" />;
  if (t.includes("VOICE") || t.includes("AUDIO"))
    return <Music className="size-3.5" />;
  if (t.includes("IMAGE") || t.includes("IMG"))
    return <ImageIcon className="size-3.5" />;
  return <File className="size-3.5" />;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "-";
  }
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function MediaThumb({ item }: { item: AdminMediaItem }) {
  const [broken, setBroken] = useState(false);
  const src = item.previewUrl || item.url;
  const isImage =
    String(item.type).toUpperCase().includes("IMAGE") ||
    /\.(jpe?g|png|gif|webp|avif|svg)(\?|$)/i.test(src);

  if (broken || !src || !isImage) {
    return (
      <div className="flex size-10 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
        <TypeIcon type={String(item.type)} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={item.alt ?? ""}
      className="size-10 rounded-lg border border-border/70 object-cover"
      onError={() => setBroken(true)}
    />
  );
}

const col = createDataTableColumnHelper<AdminMediaItem>();

export default function AdminMediaPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [useCase, setUseCase] = useState<MediaUseCase>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<AdminMediaItem | null>(null);

  const filters: AdminMediaFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      // swagger requires useCase; ALL is a valid enum value
      useCase,
    }),
    [page, pageSize, useCase],
  );

  const listQ = useAdminMedia(filters);
  const deleteMut = useDeleteAdminMedia();

  const items = listQ.data?.data ?? [];
  const total = listQ.data?.pagination.total ?? items.length;

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "media",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="رسانه" />
          ),
          cell: ({ row }) => {
            const m = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <MediaThumb item={m} />
                <div className="min-w-0 max-w-52">
                  <p className="truncate text-xs font-medium">
                    {m.alt || "بدون عنوان"}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {formatDate(m.createdAt)}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "type",
          header: "نوع",
          cell: ({ row }) => (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <TypeIcon type={String(row.original.type)} />
              {String(row.original.type)}
            </span>
          ),
        }),
        col.display({
          id: "useCase",
          header: "کاربرد",
          cell: ({ row }) => {
            const u = String(row.original.useCase);
            const label = USE_CASE_OPTIONS.find((o) => o.id === u)?.label ?? u;
            return (
              <Badge variant="secondary" className="text-[10px]">
                {label}
              </Badge>
            );
          },
        }),
        col.display({
          id: "main",
          header: "اصلی",
          cell: ({ row }) =>
            row.original.isMain ? (
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
              >
                بله
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground">-</span>
            ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                {item.previewUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-xs"
                    asChild
                  >
                    <a
                      href={item.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      مشاهده
                    </a>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  disabled={deleteMut.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(item);
                  }}
                  aria-label="حذف رسانه"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminMediaItem>[],
    [deleteMut.isPending],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <ImageIcon className="size-5 text-primary" aria-hidden />
            رسانه
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت فایل‌های آپلود‌شده در پلتفرم
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={() => void listQ.refetch()}
          disabled={listQ.isFetching}
          aria-label="به‌روزرسانی"
        >
          {listQ.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      {listQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت رسانه ناموفق بود
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void listQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={items}
          getRowId={(r) => r.id}
          isLoading={listQ.isLoading}
          isFetching={listQ.isFetching}
          toolbarLeft={
            <FilterChips
              value={useCase}
              onChange={(v) => {
                setUseCase(v as MediaUseCase);
                setPage(1);
              }}
              size="xs"
              options={USE_CASE_OPTIONS.map((o) => ({
                id: o.id,
                label: o.label,
              }))}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} فایل
            </span>
          }
          server={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (s) => {
              setPageSize(s);
              setPage(1);
            },
          }}
          density="compact"
          emptyTitle="رسانه‌ای یافت نشد"
        />
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دائمی رسانه؟</AlertDialogTitle>
            <AlertDialogDescription>
              این فایل برای همیشه حذف می‌شود و ممکن است در محصول یا پروفایل دیگر
              نمایش داده نشود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMut.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget?.url) return;
                // swagger: DELETE /media/{url}
                deleteMut.mutate(deleteTarget.url, {
                  onSettled: () => setDeleteTarget(null),
                });
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
