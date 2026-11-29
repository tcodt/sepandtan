"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Loader2, Plus, RefreshCw, Search, Tags, X } from "lucide-react";

import { AttributeDefinitionFormDialog } from "@/components/admin/attribute-definitions/attribute-definition-form-dialog";
import { AttributeDefinitionList } from "@/components/admin/attribute-definitions/attribute-definition-list";
import {
  AttributeEmptyState,
  AttributeErrorState,
  AttributeListSkeleton,
} from "@/components/admin/attribute-definitions/attribute-definition-states";
import { AttributeDefinitionGuide } from "@/components/admin/attribute-definitions/attribute-definition-guide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export default function AdminAttributeDefinitionsPage() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AttributeDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttributeDefinition | null>(
    null,
  );

  const searchId = useId();
  const resultCountId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const filters = useMemo(() => ({ search: search || undefined }), [search]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAttributeDefinitions(filters);
  const createMutation = useCreateAttributeDefinition();
  const updateMutation = useUpdateAttributeDefinition();
  const deleteMutation = useDeleteAttributeDefinition();

  const items = data ?? [];
  const saving = createMutation.isPending || updateMutation.isPending;
  const hasSearch = !!search;

  /* Cmd/Ctrl+K focuses search */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  }, [deleteTarget, deleteMutation]);

  const displayError = error instanceof Error ? error.message : "خطای ناشناخته";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Tags className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              تعریف ویژگی‌ها
            </h1>
            <p className="text-xs text-muted-foreground">
              ویژگی‌هایی که در تنوع محصولات و فیلترهای فروشگاه استفاده می‌شوند
            </p>
          </div>
        </div>

        <div className="flex shrink-0 gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5 motion-reduce:animate-none",
                isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            بروزرسانی
          </Button>
          <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            تعریف جدید
          </Button>
        </div>
      </header>

      {/* Guide */}
      <AttributeDefinitionGuide />

      {/* Search + count */}
      <section aria-label="جستجو" className="space-y-2">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            جستجوی تعریف ویژگی
          </label>
          <Input
            id={searchId}
            ref={searchRef}
            type="search"
            placeholder="جستجوی برچسب یا کلید…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchInput) setSearchInput("");
            }}
            className="h-10 ps-10 pe-16"
            aria-describedby={resultCountId}
          />
          <div className="absolute inset-y-0 inset-e-2 my-auto flex items-center gap-1">
            {isFetching && !isLoading ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-muted-foreground motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="hidden select-none rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>
        </div>
        <p
          id={resultCountId}
          className="text-xs text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {isLoading
            ? "در حال بارگذاری…"
            : isError
              ? "—"
              : items.length === 0
                ? "بدون نتیجه"
                : `${items.length.toLocaleString("fa-IR")} تعریف${
                    hasSearch ? " (با جستجو)" : ""
                  }`}
        </p>
      </section>

      {/* List */}
      <section
        aria-label="لیست تعریف ویژگی‌ها"
        aria-busy={isLoading || isFetching}
      >
        {isLoading ? (
          <AttributeListSkeleton />
        ) : isError ? (
          <AttributeErrorState
            message={displayError}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : items.length === 0 ? (
          <AttributeEmptyState
            hasSearch={hasSearch}
            onCreate={openCreate}
            onClearSearch={() => setSearchInput("")}
          />
        ) : (
          <AttributeDefinitionList
            items={items}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
          />
        )}
      </section>

      {/* Form dialog */}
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

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <Tags className="h-4 w-4" aria-hidden="true" />
              </span>
              حذف تعریف ویژگی
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <span className="block">
                {deleteTarget
                  ? `«${deleteTarget.label}» حذف شود؟ این عمل قابل بازگشت نیست.`
                  : null}
              </span>
              {deleteTarget && deleteTarget.category.length > 0 && (
                <span className="block rounded-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-2 text-[11px] text-amber-700 dark:text-amber-300">
                  این ویژگی در{" "}
                  {deleteTarget.category.length.toLocaleString("fa-IR")}{" "}
                  دسته‌بندی استفاده می‌شود. اگر محصولاتی از آن استفاده می‌کنند،
                  ابتدا مقدار تنوع آن‌ها را بررسی کنید.
                </span>
              )}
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
                <Loader2
                  className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
