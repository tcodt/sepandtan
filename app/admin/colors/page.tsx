"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Palette,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  AlertTriangle,
  Trash2,
} from "lucide-react";

import {
  useColorsAdmin,
  useCreateColor,
  useUpdateColor,
  useDeleteColor,
} from "@/features/catalog/colors/hooks";
import type { ColorAdmin } from "@/features/catalog/types";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import { ColorFormSheet } from "@/components/admin/colors/color-form-sheet";
import { ColorSwatch } from "@/components/admin/colors/color-swatch";

const PAGE_SIZE = 20;

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<ColorAdmin>();

export default function AdminColorsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ColorAdmin | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ColorAdmin | null>(null);

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useColorsAdmin(filters);
  const createMutation = useCreateColor();
  const updateMutation = useUpdateColor();
  const deleteMutation = useDeleteColor();

  const colors = data?.colors ?? [];
  const total = data?.pagination.total ?? 0;
  const formPending = createMutation.isPending || updateMutation.isPending;

  const openCreate = useCallback(() => {
    setEditing(null);
    setSheetOpen(true);
  }, []);

  const openEdit = useCallback((color: ColorAdmin) => {
    setEditing(color);
    setSheetOpen(true);
  }, []);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "color",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="رنگ" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <ColorSwatch hex={c.hexCode} className="size-8 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {c.hexCode}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.accessor("slug", {
          header: "اسلاگ",
          cell: (info) => (
            <span className="font-mono text-xs" dir="ltr">
              {info.getValue()}
            </span>
          ),
        }),
        col.accessor("productVariantCount", {
          header: "واریانت",
          cell: (info) => (
            <Badge variant="secondary" className="tabular-nums text-[10px]">
              {fa(info.getValue() ?? 0)}
            </Badge>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const c = row.original;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`گزینه‌های ${c.name}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openEdit(c)}>
                    <Pencil className="me-2 size-4" />
                    ویرایش
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setPendingDelete(c)}
                  >
                    <Trash2 className="me-2 size-4" />
                    حذف
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
        }),
      ]) as AppColumnDef<ColorAdmin>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Palette className="size-5 text-primary" aria-hidden />
            رنگ‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت رنگ‌های واریانت محصول
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="به‌روزرسانی"
          >
            {isFetching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </Button>
          <Button type="button" className="h-10" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            رنگ جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت رنگ‌ها ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={colors}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجوی نام رنگ…"
          server={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size);
              setPage(1);
            },
          }}
          density="compact"
          emptyTitle="رنگی ثبت نشده"
          emptyDescription="اولین رنگ را اضافه کنید یا جستجو را تغییر دهید."
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <ColorFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        editing={editing}
        isPending={formPending}
        onCreate={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: () => setSheetOpen(false),
          })
        }
        onUpdate={(id, payload) =>
          updateMutation.mutate(
            { id, payload },
            { onSuccess: () => setSheetOpen(false) },
          )
        }
      />

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent
          dir="rtl"
          className="max-w-[calc(100vw-2rem)] sm:max-w-md"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>حذف رنگ</AlertDialogTitle>
            <AlertDialogDescription>
              «{pendingDelete?.name}» حذف شود؟ اگر واریانتی به این رنگ وصل باشد
              ممکن است سرور خطا بدهد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel className="w-full sm:w-auto">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:w-auto"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!pendingDelete) return;
                deleteMutation.mutate(pendingDelete.id, {
                  onSettled: () => setPendingDelete(null),
                });
              }}
            >
              {deleteMutation.isPending ? (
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
