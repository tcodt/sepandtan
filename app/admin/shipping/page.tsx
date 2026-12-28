/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Shipping — full swagger surface
 * Tab 1: GET/POST/PUT/DELETE /shipping
 * Tab 2: GET/POST/PUT/DELETE /shipping/store
 * Tab 3: GET /shipping/store/{id} + POST/PUT/DELETE /shipping/rate
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Gift,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { PriceInput } from "@/components/ui/price-input";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminShippingMethods,
  useAdminShippingRates,
  useAdminStoreShippingMethods,
  useCreateShippingMethod,
  useCreateShippingRate,
  useCreateStoreShippingMethod,
  useDeleteShippingMethod,
  useDeleteShippingRate,
  useDeleteStoreShippingMethod,
  useUpdateShippingMethod,
  useUpdateShippingRate,
  useUpdateStoreShippingMethod,
} from "@/features/admin/shipping/hooks/use-admin-shipping";
import type {
  AdminShippingMethod,
  AdminShippingRate,
  AdminStoreShippingMethod,
} from "@/features/admin/shipping/types";
import { fetchAdminProvinces } from "@/features/admin/province/api";
import { formatPriceFa } from "@/lib/price";

/* -------------------------------------------------------------------------- */
/* Schemas                                                                    */
/* -------------------------------------------------------------------------- */

const methodSchema = z.object({
  name: z.string().trim().min(2, "نام حداقل ۲ کاراکتر").max(80),
  isActive: z.boolean(),
  isFreeMethod: z.boolean(),
});
type MethodForm = z.infer<typeof methodSchema>;

const storeSchema = z.object({
  description: z.string().trim().min(2, "توضیح الزامی است").max(200),
  phrase: z.string().max(120).optional().or(z.literal("")),
  isActive: z.boolean(),
  minDays: z.number().int().min(0).max(365).optional().nullable(),
  maxDays: z.number().int().min(0).max(365).optional().nullable(),
  defaultPrice: z.number().min(0).optional().nullable(),
  shippingMethodId: z.string().optional().or(z.literal("")),
});
type StoreForm = z.infer<typeof storeSchema>;

const rateSchema = z.object({
  price: z.number().min(0, "قیمت نامعتبر"),
  deliveryMaxDays: z.number().int().min(1, "حداقل ۱ روز").max(365),
  provinceId: z.string().min(1, "استان را انتخاب کنید"),
});
type RateForm = z.infer<typeof rateSchema>;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "FREE";
type TabId = "methods" | "store" | "rates";

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const methodCol = createDataTableColumnHelper<AdminShippingMethod>();
const storeCol = createDataTableColumnHelper<AdminStoreShippingMethod>();
const rateCol = createDataTableColumnHelper<AdminShippingRate>();

export default function AdminShippingPage() {
  const [tab, setTab] = useState<TabId>("methods");

  /* ---------- system methods state ---------- */
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [methodOpen, setMethodOpen] = useState(false);
  const [editingMethod, setEditingMethod] =
    useState<AdminShippingMethod | null>(null);
  const [deleteMethod, setDeleteMethod] = useState<AdminShippingMethod | null>(
    null,
  );

  const methodsQ = useAdminShippingMethods();
  const createMethod = useCreateShippingMethod();
  const updateMethod = useUpdateShippingMethod();
  const deleteMethodMut = useDeleteShippingMethod();

  const methods = useMemo(() => methodsQ.data ?? [], [methodsQ.data]);
  const hasExistingFree = useMemo(
    () => methods.some((m) => m.isFreeMethod && m.id !== editingMethod?.id),
    [methods, editingMethod?.id],
  );

  const filteredMethods = useMemo(() => {
    return methods.filter((m) => {
      if (statusFilter === "ACTIVE" && !m.isActive) return false;
      if (statusFilter === "INACTIVE" && m.isActive) return false;
      if (statusFilter === "FREE" && !m.isFreeMethod) return false;
      return true;
    });
  }, [methods, statusFilter]);

  const methodForm = useForm<MethodForm>({
    resolver: zodResolver(methodSchema),
    defaultValues: { name: "", isActive: true, isFreeMethod: false },
  });
  const isFree = useWatch({
    control: methodForm.control,
    name: "isFreeMethod",
  });
  const methodIsActive = useWatch({
    control: methodForm.control,
    name: "isActive",
  });
  const freeBlocked =
    Boolean(isFree) && hasExistingFree && !editingMethod?.isFreeMethod;
  const methodSaving = createMethod.isPending || updateMethod.isPending;

  useEffect(() => {
    if (!methodOpen) return;
    if (editingMethod) {
      methodForm.reset({
        name: editingMethod.name,
        isActive: editingMethod.isActive,
        isFreeMethod: editingMethod.isFreeMethod,
      });
    } else {
      methodForm.reset({ name: "", isActive: true, isFreeMethod: false });
    }
  }, [methodOpen, editingMethod, methodForm]);

  const openCreateMethod = useCallback(() => {
    setEditingMethod(null);
    setMethodOpen(true);
  }, []);
  const openEditMethod = useCallback((item: AdminShippingMethod) => {
    setEditingMethod(item);
    setMethodOpen(true);
  }, []);

  const submitMethod = methodForm.handleSubmit(async (values) => {
    if (values.isFreeMethod && freeBlocked) return;
    const input = {
      name: values.name.trim(),
      isActive: values.isActive,
      isFreeMethod: values.isFreeMethod,
    };
    try {
      if (editingMethod) {
        await updateMethod.mutateAsync({ id: editingMethod.id, input });
      } else {
        await createMethod.mutateAsync(input);
      }
      setMethodOpen(false);
      setEditingMethod(null);
    } catch {
      /* toast in hooks */
    }
  });

  const methodColumns = useMemo(
    () =>
      methodCol.columns([
        methodCol.display({
          id: "name",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="روش ارسال" />
          ),
          cell: ({ row }) => {
            const m = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{m.name}</p>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {m.isFreeMethod ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
                    >
                      <Gift className="me-1 size-3" />
                      رایگان
                    </Badge>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        methodCol.display({
          id: "active",
          header: "وضعیت",
          cell: ({ row }) =>
            row.original.isActive ? (
              <Badge
                variant="outline"
                className="border-sky-500/30 bg-sky-500/10 text-[10px] text-sky-700 dark:text-sky-400"
              >
                فعال
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px]">
                غیرفعال
              </Badge>
            ),
        }),
        methodCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditMethod(item);
                  }}
                  aria-label={`ویرایش ${item.name}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteMethod(item);
                  }}
                  aria-label={`حذف ${item.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminShippingMethod>[],
    [openEditMethod],
  );

  /* ---------- store methods state ---------- */
  const [storeOpen, setStoreOpen] = useState(false);
  const [editingStore, setEditingStore] =
    useState<AdminStoreShippingMethod | null>(null);
  const [deleteStore, setDeleteStore] =
    useState<AdminStoreShippingMethod | null>(null);

  const storeQ = useAdminStoreShippingMethods();
  const createStore = useCreateStoreShippingMethod();
  const updateStore = useUpdateStoreShippingMethod();
  const deleteStoreMut = useDeleteStoreShippingMethod();
  const storeItems = useMemo(() => storeQ.data ?? [], [storeQ.data]);
  const storeSaving = createStore.isPending || updateStore.isPending;

  const storeForm = useForm<StoreForm>({
    resolver: zodResolver(storeSchema),
    defaultValues: {
      description: "",
      phrase: "",
      isActive: true,
      minDays: null,
      maxDays: null,
      defaultPrice: null,
      shippingMethodId: "",
    },
  });

  const storeIsActive = useWatch({
    control: storeForm.control,
    name: "isActive",
  });
  const storeMethodLink = useWatch({
    control: storeForm.control,
    name: "shippingMethodId",
  });

  useEffect(() => {
    if (!storeOpen) return;
    if (editingStore) {
      storeForm.reset({
        description: editingStore.description ?? "",
        phrase: editingStore.phrase ?? "",
        isActive: editingStore.isActive,
        minDays: editingStore.minDays,
        maxDays: editingStore.maxDays,
        defaultPrice: editingStore.defaultPrice,
        shippingMethodId: editingStore.shippingMethodId ?? "",
      });
    } else {
      storeForm.reset({
        description: "",
        phrase: "",
        isActive: true,
        minDays: null,
        maxDays: null,
        defaultPrice: null,
        shippingMethodId: "",
      });
    }
  }, [storeOpen, editingStore, storeForm]);

  const submitStore = storeForm.handleSubmit(async (values) => {
    const input = {
      description: values.description.trim(),
      phrase: values.phrase?.trim() || null,
      isActive: values.isActive,
      minDays: values.minDays ?? null,
      maxDays: values.maxDays ?? null,
      defaultPrice: values.defaultPrice ?? null,
      shippingMethodId: values.shippingMethodId?.trim() || null,
    };
    try {
      if (editingStore) {
        await updateStore.mutateAsync({ id: editingStore.id, input });
      } else {
        await createStore.mutateAsync(input);
      }
      setStoreOpen(false);
      setEditingStore(null);
    } catch {
      /* toast */
    }
  });

  const storeColumns = useMemo(
    () =>
      storeCol.columns([
        storeCol.display({
          id: "desc",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="روش فروشنده" />
          ),
          cell: ({ row }) => {
            const s = row.original;
            return (
              <div className="min-w-0 max-w-64">
                <p className="truncate text-sm font-medium">
                  {s.description || "بدون توضیح"}
                </p>
                {s.phrase ? (
                  <p className="truncate text-[11px] text-muted-foreground">
                    {s.phrase}
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        storeCol.display({
          id: "days",
          header: "روز",
          cell: ({ row }) => {
            const { minDays, maxDays } = row.original;
            if (minDays == null && maxDays == null) {
              return <span className="text-xs text-muted-foreground">-</span>;
            }
            return (
              <span className="text-xs tabular-nums text-muted-foreground">
                {minDays != null ? fa(minDays) : "?"} تا{" "}
                {maxDays != null ? fa(maxDays) : "?"}
              </span>
            );
          },
        }),
        storeCol.display({
          id: "price",
          header: "قیمت پیش‌فرض",
          cell: ({ row }) =>
            row.original.defaultPrice != null ? (
              <span className="text-xs tabular-nums">
                {formatPriceFa(row.original.defaultPrice)}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">-</span>
            ),
        }),
        storeCol.display({
          id: "active",
          header: "وضعیت",
          cell: ({ row }) =>
            row.original.isActive ? (
              <Badge
                variant="outline"
                className="border-sky-500/30 bg-sky-500/10 text-[10px] text-sky-700 dark:text-sky-400"
              >
                فعال
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px]">
                غیرفعال
              </Badge>
            ),
        }),
        storeCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingStore(item);
                    setStoreOpen(true);
                  }}
                  aria-label="ویرایش"
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteStore(item);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminStoreShippingMethod>[],
    [],
  );

  /* ---------- rates state ---------- */
  const [selectedStoreMethodId, setSelectedStoreMethodId] = useState<
    string | null
  >(null);
  const [rateOpen, setRateOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<AdminShippingRate | null>(
    null,
  );
  const [deleteRate, setDeleteRate] = useState<AdminShippingRate | null>(null);

  const ratesQ = useAdminShippingRates(selectedStoreMethodId);
  const createRate = useCreateShippingRate();
  const updateRate = useUpdateShippingRate();
  const deleteRateMut = useDeleteShippingRate();
  const rates = ratesQ.data ?? [];
  const rateSaving = createRate.isPending || updateRate.isPending;

  const provincesQ = useQuery({
    queryKey: ["admin", "provinces", "for-shipping"],
    queryFn: fetchAdminProvinces,
    staleTime: 60_000,
    enabled: tab === "rates" || rateOpen,
  });
  const provinces = provincesQ.data ?? [];

  // auto-select first store method when entering rates tab
  useEffect(() => {
    if (tab !== "rates") return;
    if (selectedStoreMethodId) return;
    if (storeItems.length > 0) {
      setSelectedStoreMethodId(storeItems[0].id);
    }
  }, [tab, storeItems, selectedStoreMethodId]);

  const rateForm = useForm<RateForm>({
    resolver: zodResolver(rateSchema),
    defaultValues: { price: 0, deliveryMaxDays: 3, provinceId: "" },
  });

  const rateProvinceId = useWatch({
    control: rateForm.control,
    name: "provinceId",
  });

  useEffect(() => {
    if (!rateOpen) return;
    if (editingRate) {
      rateForm.reset({
        price: editingRate.price,
        deliveryMaxDays: editingRate.deliveryMaxDays,
        provinceId: editingRate.provinceId ?? "",
      });
    } else {
      rateForm.reset({ price: 0, deliveryMaxDays: 3, provinceId: "" });
    }
  }, [rateOpen, editingRate, rateForm]);

  const submitRate = rateForm.handleSubmit(async (values) => {
    if (!selectedStoreMethodId) return;
    const input = {
      price: values.price,
      deliveryMaxDays: values.deliveryMaxDays,
      provinceId: values.provinceId,
      storeShippingMethodId: selectedStoreMethodId,
    };
    try {
      if (editingRate) {
        await updateRate.mutateAsync({ id: editingRate.id, input });
      } else {
        await createRate.mutateAsync(input);
      }
      setRateOpen(false);
      setEditingRate(null);
    } catch {
      /* toast */
    }
  });

  const rateColumns = useMemo(
    () =>
      rateCol.columns([
        rateCol.display({
          id: "province",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="استان" />
          ),
          cell: ({ row }) => (
            <span className="text-sm font-medium">
              {row.original.provinceName ||
                row.original.provinceId?.slice(0, 8) ||
                "-"}
            </span>
          ),
        }),
        rateCol.display({
          id: "price",
          header: "قیمت",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {formatPriceFa(row.original.price)} تومان
            </span>
          ),
        }),
        rateCol.display({
          id: "days",
          header: "حداکثر روز",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {fa(row.original.deliveryMaxDays)}
            </span>
          ),
        }),
        rateCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingRate(item);
                    setRateOpen(true);
                  }}
                  aria-label="ویرایش نرخ"
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteRate(item);
                  }}
                  aria-label="حذف نرخ"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminShippingRate>[],
    [],
  );

  const refetchAll = () => {
    void methodsQ.refetch();
    void storeQ.refetch();
    if (selectedStoreMethodId) void ratesQ.refetch();
  };

  const anyFetching =
    methodsQ.isFetching || storeQ.isFetching || ratesQ.isFetching;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Truck className="size-5 text-primary" aria-hidden />
            ارسال
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            روش‌های سراسری، روش فروشنده و نرخ استان
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={refetchAll}
          disabled={anyFetching}
          aria-label="به‌روزرسانی"
        >
          {anyFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as TabId)}
        className="space-y-4"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl p-1">
          <TabsTrigger
            value="methods"
            className="rounded-lg text-xs sm:text-sm"
          >
            سراسری
          </TabsTrigger>
          <TabsTrigger value="store" className="rounded-lg text-xs sm:text-sm">
            فروشنده
          </TabsTrigger>
          <TabsTrigger value="rates" className="rounded-lg text-xs sm:text-sm">
            نرخ استان
          </TabsTrigger>
        </TabsList>

        {/* ===== METHODS ===== */}
        <TabsContent value="methods" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FilterChips
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as StatusFilter)}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "ACTIVE", label: "فعال" },
                { id: "INACTIVE", label: "غیرفعال" },
                { id: "FREE", label: "رایگان" },
              ]}
            />
            <Button type="button" className="h-9" onClick={openCreateMethod}>
              <Plus className="me-1.5 size-4" />
              روش جدید
            </Button>
          </div>

          {methodsQ.isError ? (
            <ErrorBox onRetry={() => void methodsQ.refetch()} />
          ) : (
            <DataTable
              columns={methodColumns}
              data={filteredMethods}
              getRowId={(r) => r.id}
              isLoading={methodsQ.isLoading}
              isFetching={methodsQ.isFetching}
              toolbarRight={
                <span className="text-xs tabular-nums text-muted-foreground">
                  {fa(filteredMethods.length)} روش
                </span>
              }
              density="compact"
              emptyTitle="روش ارسالی ثبت نشده"
              onRowClick={(row) => openEditMethod(row.original)}
            />
          )}
        </TabsContent>

        {/* ===== STORE ===== */}
        <TabsContent value="store" className="space-y-3">
          <div className="flex justify-end">
            <Button
              type="button"
              className="h-9"
              onClick={() => {
                setEditingStore(null);
                setStoreOpen(true);
              }}
            >
              <Plus className="me-1.5 size-4" />
              روش فروشنده
            </Button>
          </div>

          {storeQ.isError ? (
            <ErrorBox onRetry={() => void storeQ.refetch()} />
          ) : (
            <DataTable
              columns={storeColumns}
              data={storeItems}
              getRowId={(r) => r.id}
              isLoading={storeQ.isLoading}
              isFetching={storeQ.isFetching}
              toolbarRight={
                <span className="text-xs tabular-nums text-muted-foreground">
                  {fa(storeItems.length)} مورد
                </span>
              }
              density="compact"
              emptyTitle="روش فروشنده‌ای ثبت نشده"
              onRowClick={(row) => {
                setEditingStore(row.original);
                setStoreOpen(true);
              }}
            />
          )}
        </TabsContent>

        {/* ===== RATES ===== */}
        <TabsContent value="rates" className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full space-y-1.5 sm:max-w-xs">
              <Label className="text-xs">روش فروشنده</Label>
              <Select
                value={selectedStoreMethodId ?? ""}
                onValueChange={(v) => setSelectedStoreMethodId(v || null)}
              >
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue placeholder="انتخاب روش فروشنده" />
                </SelectTrigger>
                <SelectContent>
                  {storeItems.length === 0 ? (
                    <SelectItem value="__none" disabled>
                      ابتدا روش فروشنده بسازید
                    </SelectItem>
                  ) : (
                    storeItems.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.description || s.phrase || s.id.slice(0, 8)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              className="h-10"
              disabled={!selectedStoreMethodId}
              onClick={() => {
                setEditingRate(null);
                setRateOpen(true);
              }}
            >
              <Plus className="me-1.5 size-4" />
              نرخ استان
            </Button>
          </div>

          {!selectedStoreMethodId ? (
            <div className="rounded-xl border border-dashed border-border/70 px-4 py-12 text-center text-sm text-muted-foreground">
              یک روش فروشنده انتخاب کنید تا نرخ‌های استانی نمایش داده شود
            </div>
          ) : ratesQ.isError ? (
            <ErrorBox onRetry={() => void ratesQ.refetch()} />
          ) : (
            <DataTable
              columns={rateColumns}
              data={rates}
              getRowId={(r) => r.id}
              isLoading={ratesQ.isLoading}
              isFetching={ratesQ.isFetching}
              toolbarRight={
                <span className="text-xs tabular-nums text-muted-foreground">
                  {fa(rates.length)} نرخ
                </span>
              }
              density="compact"
              emptyTitle="نرخی برای این روش ثبت نشده"
              onRowClick={(row) => {
                setEditingRate(row.original);
                setRateOpen(true);
              }}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Method sheet */}
      <AdminResponsiveSheet
        open={methodOpen}
        onOpenChange={(open) => {
          if (!open && !methodSaving) {
            setMethodOpen(false);
            setEditingMethod(null);
          }
        }}
        title={editingMethod ? "ویرایش روش ارسال" : "روش ارسال جدید"}
        description="روش سراسری پلتفرم"
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={methodSaving}
              onClick={() => {
                setMethodOpen(false);
                setEditingMethod(null);
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="h-11 w-full sm:w-auto"
              disabled={methodSaving || freeBlocked}
              onClick={() => void submitMethod()}
            >
              {methodSaving ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              {editingMethod ? "ذخیره" : "ایجاد"}
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submitMethod();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="method-name">نام</Label>
            <Input
              id="method-name"
              className="h-11 rounded-xl"
              {...methodForm.register("name")}
              disabled={methodSaving}
            />
            {methodForm.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {methodForm.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
            <Label htmlFor="method-active" className="text-sm">
              فعال
            </Label>
            <Switch
              id="method-active"
              checked={Boolean(methodIsActive)}
              onCheckedChange={(v) =>
                methodForm.setValue("isActive", v, { shouldDirty: true })
              }
              disabled={methodSaving}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
            <div>
              <Label htmlFor="method-free" className="text-sm">
                روش رایگان
              </Label>
              <p className="text-[11px] text-muted-foreground">
                فقط یک روش رایگان در سیستم مجاز است
              </p>
            </div>
            <Switch
              id="method-free"
              checked={Boolean(isFree)}
              onCheckedChange={(v) =>
                methodForm.setValue("isFreeMethod", v, { shouldDirty: true })
              }
              disabled={
                methodSaving ||
                (hasExistingFree && !editingMethod?.isFreeMethod)
              }
            />
          </div>
          {freeBlocked || (hasExistingFree && !editingMethod?.isFreeMethod) ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              روش رایگان دیگری از قبل فعال است
            </p>
          ) : null}
        </form>
      </AdminResponsiveSheet>

      {/* Store sheet */}
      <AdminResponsiveSheet
        open={storeOpen}
        onOpenChange={(open) => {
          if (!open && !storeSaving) {
            setStoreOpen(false);
            setEditingStore(null);
          }
        }}
        title={editingStore ? "ویرایش روش فروشنده" : "روش فروشنده جدید"}
        description="متصل به فروشگاه و روش سراسری"
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={storeSaving}
              onClick={() => {
                setStoreOpen(false);
                setEditingStore(null);
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="h-11 w-full sm:w-auto"
              disabled={storeSaving}
              onClick={() => void submitStore()}
            >
              {storeSaving ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              {editingStore ? "ذخیره" : "ایجاد"}
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submitStore();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="store-desc">توضیح</Label>
            <Textarea
              id="store-desc"
              rows={3}
              className="resize-none rounded-xl"
              {...storeForm.register("description")}
              disabled={storeSaving}
            />
            {storeForm.formState.errors.description ? (
              <p className="text-xs text-destructive">
                {storeForm.formState.errors.description.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="store-phrase">عبارت کوتاه</Label>
            <Input
              id="store-phrase"
              className="h-11 rounded-xl"
              {...storeForm.register("phrase")}
              disabled={storeSaving}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="store-min">حداقل روز</Label>
              <Input
                id="store-min"
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...storeForm.register("minDays", { valueAsNumber: true })}
                disabled={storeSaving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="store-max">حداکثر روز</Label>
              <Input
                id="store-max"
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...storeForm.register("maxDays", { valueAsNumber: true })}
                disabled={storeSaving}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>قیمت پیش‌فرض (تومان)</Label>
            <Controller
              control={storeForm.control}
              name="defaultPrice"
              render={({ field }) => (
                <PriceInput
                  value={field.value ?? 0}
                  onChange={(n) => field.onChange(n || null)}
                  disabled={storeSaving}
                />
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>روش سراسری مرتبط</Label>
            <Select
              value={storeMethodLink || "__none"}
              onValueChange={(v) =>
                storeForm.setValue(
                  "shippingMethodId",
                  v === "__none" ? "" : v,
                  { shouldDirty: true },
                )
              }
              disabled={storeSaving}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder="اختیاری" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">بدون اتصال</SelectItem>
                {methods.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
            <Label className="text-sm">فعال</Label>
            <Switch
              checked={Boolean(storeIsActive)}
              onCheckedChange={(v) =>
                storeForm.setValue("isActive", v, { shouldDirty: true })
              }
              disabled={storeSaving}
            />
          </div>
        </form>
      </AdminResponsiveSheet>

      {/* Rate sheet */}
      <AdminResponsiveSheet
        open={rateOpen}
        onOpenChange={(open) => {
          if (!open && !rateSaving) {
            setRateOpen(false);
            setEditingRate(null);
          }
        }}
        title={editingRate ? "ویرایش نرخ استان" : "نرخ استان جدید"}
        description="قیمت و حداکثر روز تحویل برای یک استان"
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={rateSaving}
              onClick={() => {
                setRateOpen(false);
                setEditingRate(null);
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="h-11 w-full sm:w-auto"
              disabled={rateSaving}
              onClick={() => void submitRate()}
            >
              {rateSaving ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              {editingRate ? "ذخیره" : "ایجاد"}
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRate();
          }}
        >
          <div className="space-y-1.5">
            <Label>استان</Label>
            <Select
              value={rateProvinceId || ""}
              onValueChange={(v) =>
                rateForm.setValue("provinceId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              disabled={rateSaving || provincesQ.isLoading}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder="انتخاب استان" />
              </SelectTrigger>
              <SelectContent>
                {provinces.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {rateForm.formState.errors.provinceId ? (
              <p className="text-xs text-destructive">
                {rateForm.formState.errors.provinceId.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label>قیمت (تومان)</Label>
            <Controller
              control={rateForm.control}
              name="price"
              render={({ field }) => (
                <PriceInput
                  value={field.value ?? 0}
                  onChange={(n) => field.onChange(n)}
                  disabled={rateSaving}
                />
              )}
            />
            {rateForm.formState.errors.price ? (
              <p className="text-xs text-destructive">
                {rateForm.formState.errors.price.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rate-days">حداکثر روز تحویل</Label>
            <Input
              id="rate-days"
              type="number"
              inputMode="numeric"
              className="h-11 rounded-xl"
              {...rateForm.register("deliveryMaxDays", {
                valueAsNumber: true,
              })}
              disabled={rateSaving}
            />
            {rateForm.formState.errors.deliveryMaxDays ? (
              <p className="text-xs text-destructive">
                {rateForm.formState.errors.deliveryMaxDays.message}
              </p>
            ) : null}
          </div>
        </form>
      </AdminResponsiveSheet>

      {/* Deletes */}
      <DeleteDialog
        open={Boolean(deleteMethod)}
        title="حذف روش ارسال؟"
        description={`«${deleteMethod?.name ?? ""}» حذف می‌شود.`}
        pending={deleteMethodMut.isPending}
        onClose={() => setDeleteMethod(null)}
        onConfirm={() => {
          if (!deleteMethod) return;
          deleteMethodMut.mutate(deleteMethod.id, {
            onSettled: () => setDeleteMethod(null),
          });
        }}
      />
      <DeleteDialog
        open={Boolean(deleteStore)}
        title="حذف روش فروشنده؟"
        description="این روش و نرخ‌های وابسته ممکن است تحت تأثیر قرار گیرند."
        pending={deleteStoreMut.isPending}
        onClose={() => setDeleteStore(null)}
        onConfirm={() => {
          if (!deleteStore) return;
          deleteStoreMut.mutate(deleteStore.id, {
            onSettled: () => setDeleteStore(null),
          });
        }}
      />
      <DeleteDialog
        open={Boolean(deleteRate)}
        title="حذف نرخ استان؟"
        description="این نرخ برای همیشه حذف می‌شود."
        pending={deleteRateMut.isPending}
        onClose={() => setDeleteRate(null)}
        onConfirm={() => {
          if (!deleteRate) return;
          deleteRateMut.mutate(
            {
              id: deleteRate.id,
              storeShippingMethodId: selectedStoreMethodId,
            },
            { onSettled: () => setDeleteRate(null) },
          );
        }}
      />
    </div>
  );
}

function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
      <AlertTriangle className="size-6 text-destructive" />
      <p className="text-sm font-medium text-destructive">
        دریافت داده ناموفق بود
      </p>
      <Button type="button" size="sm" variant="outline" onClick={onRetry}>
        تلاش دوباره
      </Button>
    </div>
  );
}

function DeleteDialog({
  open,
  title,
  description,
  pending,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !pending) onClose();
      }}
    >
      <AlertDialogContent dir="rtl" className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
          <AlertDialogCancel disabled={pending}>انصراف</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {pending ? (
              <Loader2 className="me-2 size-4 animate-spin" />
            ) : (
              <Trash2 className="me-2 size-4" />
            )}
            حذف
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
