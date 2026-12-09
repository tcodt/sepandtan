"use client";

import { useMemo, useState } from "react";
import {
  FileIcon,
  Film,
  ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  Trash2,
  Images,
  AlertTriangle,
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
  useAdminMedia,
  useDeleteAdminMedia,
} from "@/features/admin/media/hooks/use-admin-media";
import type {
  AdminMediaFilters,
  AdminMediaItem,
  MediaUseCase,
} from "@/features/admin/media/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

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

const USE_CASE_OPTIONS = [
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
] as const;

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function TypeIcon({ type }: { type: string }) {
  const t = type.toUpperCase();
  if (t === "VIDEO") return <Film className="size-4" />;
  if (t === "VOICE") return <Music className="size-4" />;
  if (t === "FILE") return <FileIcon className="size-4" />;
  return <ImageIcon className="size-4" />;
}

function MediaThumb({ item }: { item: AdminMediaItem }) {
  const [broken, setBroken] = useState(false);
  const isImage = String(item.type).toUpperCase() === "IMAGE";
  const src = item.previewUrl || item.url;

  if (!isImage || broken || !src) {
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

function fa(n: number) {
  return n.toLocaleString("fa-IR");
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
      useCase: useCase === "ALL" ? undefined : useCase,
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
                <div className="min-w-0 max-w-48">
                  <p className="truncate text-xs font-medium">
                    {m.alt || m.id.slice(0, 8)}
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
          cell: ({ row }) => (
            <Badge variant="outline" className="text-[10px]">
              {USE_CASE_FA[String(row.original.useCase)] ??
                row.original.useCase}
            </Badge>
          ),
        }),
        col.display({
          id: "main",
          header: "اصلی",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {row.original.isMain ? "بله" : "—"}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 text-destructive hover:text-destructive"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(row.original);
              }}
              aria-label="حذف رسانه"
            >
              <Trash2 className="size-3.5" />
            </Button>
          ),
        }),
      ]) as AppColumnDef<AdminMediaItem>[],
    [deleteMut.isPending],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Images className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">رسانه‌ها</h1>
            <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
              فایل‌ها و تصاویر آپلودشده — حذف دائمی است
            </p>
          </div>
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
            دریافت رسانه‌ها ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {listQ.error instanceof Error
              ? listQ.error.message
              : "خطای ناشناخته"}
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
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دائمی رسانه؟</AlertDialogTitle>
            <AlertDialogDescription>
              این فایل برای همیشه حذف می‌شود و ممکن است در محصول یا پروفایل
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
                if (!deleteTarget) return;
                deleteMut.mutate(deleteTarget.id, {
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
