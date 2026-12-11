"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  Plus,
  RefreshCw,
  Tags,
  Trash2,
  Pencil,
  AlertTriangle,
} from "lucide-react";

import { AttributeDefinitionFormDialog } from "@/components/admin/attribute-definitions/attribute-definition-form-dialog";
import { AttributeDefinitionGuide } from "@/components/admin/attribute-definitions/attribute-definition-guide";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  useAttributeDefinitions,
  useCreateAttributeDefinition,
  useDeleteAttributeDefinition,
  useUpdateAttributeDefinition,
} from "@/features/admin/attribute-definitions/hooks/use-admin-attribute-definitions";
import type { AttributeDefinition } from "@/features/admin/attribute-definitions/types";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<AttributeDefinition>();

export default function AdminAttributeDefinitionsPage() {
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AttributeDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttributeDefinition | null>(
    null,
  );

  const filters = useMemo(() => ({ search: search || undefined }), [search]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAttributeDefinitions(filters);
  const createMutation = useCreateAttributeDefinition();
  const updateMutation = useUpdateAttributeDefinition();
  const deleteMutation = useDeleteAttributeDefinition();

  const items = data ?? [];
  const saving = createMutation.isPending || updateMutation.isPending;

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AttributeDefinition) => {
    setEditing(item);
    setEditorOpen(true);
  }, []);

  const handleSubmit = useCallback(
    async (values: { key: string; label: string; categoryIds: string[] }) => {
      const input = {
        key: values.key.trim(),
        label: values.label.trim(),
        categoryIds: values.categoryIds,
      };
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, input });
      } else {
        await createMutation.mutateAsync(input);
      }
      setEditorOpen(false);
      setEditing(null);
    },
    [editing, createMutation, updateMutation],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      /* toast */
    }
  }, [deleteTarget, deleteMutation]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "attr",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="ویژگی" />
          ),
          cell: ({ row }) => {
            const a = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{a.label}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {a.key}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "categories",
          header: "دسته‌ها",
          cell: ({ row }) => {
            const cats = row.original.category ?? [];
            if (!cats.length) {
              return (
                <span className="text-[11px] text-muted-foreground">—</span>
              );
            }
            return (
              <div className="flex max-w-56 flex-wrap gap-1">
                {cats.slice(0, 3).map((c) => (
                  <Badge key={c.id} variant="secondary" className="text-[10px]">
                    {c.name}
                  </Badge>
                ))}
                {cats.length > 3 ? (
                  <Badge variant="outline" className="text-[10px]">
                    +{fa(cats.length - 3)}
                  </Badge>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const a = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(a);
                  }}
                  aria-label={`ویرایش ${a.label}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(a);
                  }}
                  aria-label={`حذف ${a.label}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AttributeDefinition>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Tags className="size-5 text-primary" aria-hidden />
            تعریف ویژگی محصول
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            ویژگی‌های مشترک دسته‌ها (مثل رنگ، سایز)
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
            ویژگی جدید
          </Button>
        </div>
      </header>

      <AttributeDefinitionGuide />

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت ویژگی‌ها ناموفق بود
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
          data={items}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="کلید یا برچسب…"
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(items.length)} ویژگی
            </span>
          }
          density="compact"
          emptyTitle="ویژگی‌ای تعریف نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AttributeDefinitionFormDialog
        open={editorOpen}
        onOpenChange={(next) => {
          if (saving) return;
          setEditorOpen(next);
          if (!next) setEditing(null);
        }}
        editing={editing}
        saving={saving}
        onSubmit={handleSubmit}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف ویژگی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.label}» ({deleteTarget?.key}) حذف می‌شود. اگر در
              محصول استفاده شده باشد ممکن است سرور خطا بدهد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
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
