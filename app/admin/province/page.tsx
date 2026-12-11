"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  MapPinned,
  Building2,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
  useAdminProvinces,
  useAdminCities,
  useCreateProvince,
  useUpdateProvince,
  useDeleteProvince,
  useCreateCity,
  useUpdateCity,
  useDeleteCity,
} from "@/features/admin/province/hooks/use-admin-province";
import type { CityAdmin, ProvinceAdmin } from "@/features/admin/province/types";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import { cn } from "@/lib/utils";

type EditorMode =
  | { kind: "province-create" }
  | { kind: "province-edit"; item: ProvinceAdmin }
  | { kind: "city-create"; provinceId: string }
  | { kind: "city-edit"; item: CityAdmin }
  | null;

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const provinceCol = createDataTableColumnHelper<ProvinceAdmin>();
const cityCol = createDataTableColumnHelper<CityAdmin>();

export default function AdminProvincePage() {
  const [selectedProvinceId, setSelectedProvinceId] = useState<string | null>(
    null,
  );
  const [editor, setEditor] = useState<EditorMode>(null);
  const [nameInput, setNameInput] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [provinceSearch, setProvinceSearch] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [deleteProvinceTarget, setDeleteProvinceTarget] =
    useState<ProvinceAdmin | null>(null);
  const [deleteCityTarget, setDeleteCityTarget] = useState<CityAdmin | null>(
    null,
  );

  const provincesQuery = useAdminProvinces();
  const citiesQuery = useAdminCities(selectedProvinceId ?? undefined);

  const createProvince = useCreateProvince();
  const updateProvince = useUpdateProvince();
  const deleteProvince = useDeleteProvince();
  const createCity = useCreateCity();
  const updateCity = useUpdateCity();
  const deleteCity = useDeleteCity();

  const provinces = useMemo(
    () => provincesQuery.data ?? [],
    [provincesQuery.data],
  );
  const cities = useMemo(() => citiesQuery.data ?? [], [citiesQuery.data]);

  const selectedProvince = useMemo(
    () => provinces.find((p) => p.id === selectedProvinceId) ?? null,
    [provinces, selectedProvinceId],
  );

  const filteredProvinces = useMemo(() => {
    const q = provinceSearch.trim().toLowerCase();
    if (!q) return provinces;
    return provinces.filter((p) => p.name.toLowerCase().includes(q));
  }, [provinces, provinceSearch]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((c) => c.name.toLowerCase().includes(q));
  }, [cities, citySearch]);

  const saving =
    createProvince.isPending ||
    updateProvince.isPending ||
    createCity.isPending ||
    updateCity.isPending;

  const nameError =
    nameTouched && nameInput.trim().length < 2
      ? "نام باید حداقل ۲ کاراکتر باشد."
      : null;

  const openProvinceCreate = useCallback(() => {
    setNameInput("");
    setNameTouched(false);
    setEditor({ kind: "province-create" });
  }, []);

  const openProvinceEdit = useCallback((item: ProvinceAdmin) => {
    setNameInput(item.name);
    setNameTouched(false);
    setEditor({ kind: "province-edit", item });
  }, []);

  const openCityCreate = useCallback(() => {
    if (!selectedProvinceId) return;
    setNameInput("");
    setNameTouched(false);
    setEditor({ kind: "city-create", provinceId: selectedProvinceId });
  }, [selectedProvinceId]);

  const openCityEdit = useCallback((item: CityAdmin) => {
    setNameInput(item.name);
    setNameTouched(false);
    setEditor({ kind: "city-edit", item });
  }, []);

  const closeEditor = useCallback(() => {
    if (saving) return;
    setEditor(null);
    setNameInput("");
    setNameTouched(false);
  }, [saving]);

  const submitEditor = useCallback(async () => {
    setNameTouched(true);
    const name = nameInput.trim();
    if (name.length < 2 || !editor) return;

    try {
      if (editor.kind === "province-create") {
        await createProvince.mutateAsync({ name });
      } else if (editor.kind === "province-edit") {
        await updateProvince.mutateAsync({
          id: editor.item.id,
          input: { name },
        });
      } else if (editor.kind === "city-create") {
        await createCity.mutateAsync({
          name,
          provinceId: editor.provinceId,
        });
      } else if (editor.kind === "city-edit") {
        await updateCity.mutateAsync({
          id: editor.item.id,
          input: { name },
        });
      }
      closeEditor();
    } catch {
      // hooks toast
    }
  }, [
    nameInput,
    editor,
    createProvince,
    updateProvince,
    createCity,
    updateCity,
    closeEditor,
  ]);

  const editorTitle =
    editor?.kind === "province-create"
      ? "استان جدید"
      : editor?.kind === "province-edit"
        ? "ویرایش استان"
        : editor?.kind === "city-create"
          ? "شهر جدید"
          : editor?.kind === "city-edit"
            ? "ویرایش شهر"
            : "";

  const provinceColumns = useMemo(
    () =>
      provinceCol.columns([
        provinceCol.accessor("name", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column as never} title="استان" />
          ),
          cell: (info) => (
            <span className="font-medium">{info.getValue()}</span>
          ),
        }),
        provinceCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openProvinceEdit(p);
                  }}
                  aria-label={`ویرایش ${p.name}`}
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
                    setDeleteProvinceTarget(p);
                  }}
                  aria-label={`حذف ${p.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<ProvinceAdmin>[],
    [openProvinceEdit],
  );

  const cityColumns = useMemo(
    () =>
      cityCol.columns([
        cityCol.accessor("name", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column as never} title="شهر" />
          ),
          cell: (info) => (
            <span className="font-medium">{info.getValue()}</span>
          ),
        }),
        cityCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCityEdit(c);
                  }}
                  aria-label={`ویرایش ${c.name}`}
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
                    setDeleteCityTarget(c);
                  }}
                  aria-label={`حذف ${c.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<CityAdmin>[],
    [openCityEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <MapPinned className="size-5 text-primary" aria-hidden />
            استان و شهر
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت جغرافیای ایران برای آدرس و فیلترها
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={() => {
            void provincesQuery.refetch();
            if (selectedProvinceId) void citiesQuery.refetch();
          }}
          disabled={provincesQuery.isFetching || citiesQuery.isFetching}
          aria-label="به‌روزرسانی"
        >
          {provincesQuery.isFetching || citiesQuery.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      {provincesQuery.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت استان‌ها ناموفق بود
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void provincesQuery.refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Provinces */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <MapPinned className="size-4 text-muted-foreground" />
                استان‌ها
                <span className="text-xs font-normal text-muted-foreground">
                  ({fa(provinces.length)})
                </span>
              </h2>
              <Button
                type="button"
                size="sm"
                className="h-8"
                onClick={openProvinceCreate}
              >
                <Plus className="me-1 size-3.5" />
                استان
              </Button>
            </div>
            <DataTable
              columns={provinceColumns}
              data={filteredProvinces}
              getRowId={(r) => r.id}
              isLoading={provincesQuery.isLoading}
              isFetching={provincesQuery.isFetching}
              searchValue={provinceSearch}
              onSearchChange={setProvinceSearch}
              searchPlaceholder="جستجوی استان…"
              density="compact"
              emptyTitle="استانی ثبت نشده"
              onRowClick={(row) => {
                setSelectedProvinceId(row.original.id);
                setCitySearch("");
              }}
              className={cn(
                selectedProvinceId
                  ? "[&_tbody_tr[data-state=selected]]:bg-primary/5"
                  : undefined,
              )}
            />
            {selectedProvince ? (
              <p className="text-[11px] text-muted-foreground">
                انتخاب‌شده:{" "}
                <span className="font-medium text-foreground">
                  {selectedProvince.name}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                یک استان را انتخاب کنید تا شهرهایش نمایش داده شود.
              </p>
            )}
          </section>

          {/* Cities */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Building2 className="size-4 text-muted-foreground" />
                شهرها
                {selectedProvince ? (
                  <span className="text-xs font-normal text-muted-foreground">
                    ({fa(cities.length)})
                  </span>
                ) : null}
              </h2>
              <Button
                type="button"
                size="sm"
                className="h-8"
                disabled={!selectedProvinceId}
                onClick={openCityCreate}
              >
                <Plus className="me-1 size-3.5" />
                شهر
              </Button>
            </div>

            {!selectedProvinceId ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-16 text-center">
                <Building2 className="mb-2 size-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  ابتدا یک استان انتخاب کنید
                </p>
              </div>
            ) : citiesQuery.isError ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
                <AlertTriangle className="size-5 text-destructive" />
                <p className="text-sm text-destructive">
                  دریافت شهرها ناموفق بود
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void citiesQuery.refetch()}
                >
                  تلاش دوباره
                </Button>
              </div>
            ) : (
              <DataTable
                columns={cityColumns}
                data={filteredCities}
                getRowId={(r) => r.id}
                isLoading={citiesQuery.isLoading}
                isFetching={citiesQuery.isFetching}
                searchValue={citySearch}
                onSearchChange={setCitySearch}
                searchPlaceholder="جستجوی شهر…"
                density="compact"
                emptyTitle="شهری برای این استان ثبت نشده"
              />
            )}
          </section>
        </div>
      )}

      {/* Name editor */}
      <Dialog
        open={Boolean(editor)}
        onOpenChange={(open) => {
          if (!open) closeEditor();
        }}
      >
        <DialogContent dir="rtl" className="max-w-sm">
          <DialogHeader className="p-3">
            <DialogTitle>{editorTitle}</DialogTitle>
            <DialogDescription>
              نام را با حداقل ۲ کاراکتر وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="geo-name">نام</Label>
            <Input
              id="geo-name"
              className="h-10"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameTouched(true);
              }}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void submitEditor();
                }
              }}
            />
            {nameError ? (
              <p className="text-xs text-destructive">{nameError}</p>
            ) : null}
          </div>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={closeEditor}
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={saving || nameInput.trim().length < 2}
              onClick={() => void submitEditor()}
            >
              {saving ? <Loader2 className="me-2 size-4 animate-spin" /> : null}
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteProvinceTarget)}
        onOpenChange={(open) => !open && setDeleteProvinceTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف استان؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteProvinceTarget?.name}» و شهرهای وابسته ممکن است حذف یا
              مسدود شوند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteProvince.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteProvince.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteProvinceTarget) return;
                deleteProvince.mutate(deleteProvinceTarget.id, {
                  onSuccess: () => {
                    if (selectedProvinceId === deleteProvinceTarget.id) {
                      setSelectedProvinceId(null);
                    }
                    setDeleteProvinceTarget(null);
                  },
                });
              }}
            >
              {deleteProvince.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteCityTarget)}
        onOpenChange={(open) => !open && setDeleteCityTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف شهر؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteCityTarget?.name}» حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteCity.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteCity.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteCityTarget) return;
                deleteCity.mutate(deleteCityTarget.id, {
                  onSettled: () => setDeleteCityTarget(null),
                });
              }}
            >
              {deleteCity.isPending ? (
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
