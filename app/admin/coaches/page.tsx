"use client";

/**
 * Admin Coaches — list / approve / reject / suspend / soft-delete
 * List: GET /coach/get/admin
 * Status: PUT /coach/update/{coachId}  (fallback PATCH /user/coach/{coachId})
 * Delete: DELETE /coach/del/{id}
 */

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Eye,
  Instagram,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { CoachDetailDialog } from "@/components/admin/coaches/coach-detail-dialog";
import { CreateCoachDialog } from "@/components/admin/coaches/create-coach-dialog";
import {
  useAdminCoaches,
  useDeleteCoachByAdmin,
  useUpdateCoachByAdmin,
} from "@/features/admin/coaches/hooks/use-admin-coaches";
import { useCreateCoachByAdmin } from "@/features/admin/coaches/hooks/use-create-coach";
import type {
  AdminCoachItem,
  CoachRequestStatus,
} from "@/features/admin/coaches/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  APPROVED:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  REJECTED:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  SUSPENDED:
    "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  DELETED: "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "-";
  }
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

/** Prefer coach entity id for /coach/update and /coach/del */
function resolveCoachKey(item: AdminCoachItem): string {
  return (item.coachId || item.id || "").trim();
}

const col = createDataTableColumnHelper<AdminCoachItem>();

export default function AdminCoachesPage() {
  const [filter, setFilter] = useState<CoachRequestStatus | "ALL">("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<AdminCoachItem | null>(null);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdminCoachItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [approveTarget, setApproveTarget] = useState<AdminCoachItem | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<AdminCoachItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const createMutation = useCreateCoachByAdmin();
  const updateMutation = useUpdateCoachByAdmin();
  const deleteMutation = useDeleteCoachByAdmin();

  const filters = useMemo(
    () => ({
      status: filter,
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [filter, page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminCoaches(filters);

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const busy = updateMutation.isPending || deleteMutation.isPending;

  const openDetail = useCallback((item: AdminCoachItem) => {
    setDetail(item);
    setDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
  }, []);

  const requestApproveFromDetail = useCallback(
    (item: AdminCoachItem) => {
      closeDetail();
      setApproveTarget(item);
    },
    [closeDetail],
  );

  const requestRejectFromDetail = useCallback(
    (item: AdminCoachItem) => {
      closeDetail();
      setRejectTarget(item);
      setRejectReason("");
      setRejectOpen(true);
    },
    [closeDetail],
  );

  const confirmApprove = useCallback(async () => {
    if (!approveTarget) return;
    const coachId = resolveCoachKey(approveTarget);
    if (!coachId) return;
    try {
      await updateMutation.mutateAsync({
        coachId,
        userId: approveTarget.userId,
        payload: { status: "APPROVED" },
      });
      setApproveTarget(null);
    } catch {
      /* hook toasts */
    }
  }, [approveTarget, updateMutation]);

  const openReject = useCallback((item: AdminCoachItem) => {
    setRejectTarget(item);
    setRejectReason("");
    setRejectOpen(true);
  }, []);

  const confirmReject = useCallback(async () => {
    if (!rejectTarget || rejectReason.trim().length < 3) return;
    const coachId = resolveCoachKey(rejectTarget);
    if (!coachId) return;
    try {
      await updateMutation.mutateAsync({
        coachId,
        userId: rejectTarget.userId,
        payload: {
          status: "REJECTED",
          rejectionReason: rejectReason.trim(),
        },
      });
      setRejectOpen(false);
      setRejectTarget(null);
      setRejectReason("");
    } catch {
      /* keep dialog open */
    }
  }, [rejectTarget, rejectReason, updateMutation]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const coachId = resolveCoachKey(deleteTarget);
    if (!coachId) return;
    try {
      await deleteMutation.mutateAsync(coachId);
      setDeleteTarget(null);
    } catch {
      /* hook toasts */
    }
  }, [deleteTarget, deleteMutation]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "coach",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="مربی" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{c.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {c.title || c.headline || "-"}
                </p>
                {c.coachStatus === "REJECTED" && c.rejectionReason ? (
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-rose-600 dark:text-rose-400">
                    دلیل رد: {c.rejectionReason}
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "contact",
          header: "ارتباط",
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                {c.phone ? (
                  <p className="font-mono tabular-nums" dir="ltr">
                    {c.phone}
                  </p>
                ) : null}
                {c.email ? (
                  <p className="truncate text-muted-foreground" dir="ltr">
                    {c.email}
                  </p>
                ) : null}
                {c.instagram ? (
                  <p className="flex items-center gap-1 text-muted-foreground">
                    <Instagram className="size-3" />
                    <span dir="ltr">{c.instagram}</span>
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => {
            const s = String(row.original.coachStatus ?? "").toUpperCase();
            return (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  STATUS_STYLE[s] ?? STATUS_STYLE.PENDING,
                )}
              >
                {STATUS_LABEL[s] ?? (s || "-")}
              </Badge>
            );
          },
        }),
        col.display({
          id: "date",
          header: "تاریخ",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.createdAt)}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const c = row.original;
            const s = String(c.coachStatus ?? "").toUpperCase();
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetail(c);
                  }}
                  aria-label="جزئیات"
                >
                  <Eye className="size-3.5" />
                </Button>
                {s === "PENDING" || s === "" ? (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-emerald-600"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setApproveTarget(c);
                      }}
                      aria-label="تأیید"
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-rose-600"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        openReject(c);
                      }}
                      aria-label="رد"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </>
                ) : null}
                {s !== "DELETED" ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(c);
                    }}
                    aria-label="حذف"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCoachItem>[],
    [openDetail, openReject, busy],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <UserCheck className="size-5 text-primary" aria-hidden />
            مربی‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            بررسی درخواست‌ها، تأیید، رد و مدیریت وضعیت مربیان
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          <Button
            type="button"
            className="h-10"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="me-1.5 size-4" />
            ایجاد مربی
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            بارگذاری لیست مربیان ممکن نشد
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
          getRowId={(r) => resolveCoachKey(r) || r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجو نام، عنوان، تماس…"
          toolbarLeft={
            <FilterChips
              value={filter}
              onChange={(v) => {
                setFilter(v as CoachRequestStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "APPROVED", label: "تأیید شده" },
                { id: "REJECTED", label: "رد شده" },
                { id: "SUSPENDED", label: "معلق" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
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
          emptyTitle="مربی‌ای در این فیلتر نیست"
          onRowClick={(row) => openDetail(row.original)}
        />
      )}

      <CoachDetailDialog
        open={detailOpen}
        item={detail}
        isBusy={busy}
        onClose={closeDetail}
        onApprove={requestApproveFromDetail}
        onReject={requestRejectFromDetail}
      />

      <CreateCoachDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        pending={createMutation.isPending}
        onSubmit={async (input) => {
          await createMutation.mutateAsync(input);
          setCreateOpen(false);
        }}
      />

      <AlertDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (!open && !updateMutation.isPending) setApproveTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید مربی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{approveTarget?.name}» تأیید می‌شود و به پنل مربی دسترسی پیدا
              می‌کند.
              {!approveTarget?.userId ? (
                <span className="mt-2 block text-amber-700 dark:text-amber-400">
                  شناسه کاربر روی این رکورد نیست؛ بعد از تأیید ممکن است نیاز
                  باشد نقش را دستی در کاربران تنظیم کنید.
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={updateMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={updateMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmApprove();
              }}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Check className="me-2 size-4" />
              )}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={rejectOpen}
        onOpenChange={(open) => {
          if (!open && !updateMutation.isPending) {
            setRejectOpen(false);
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>رد درخواست مربی</AlertDialogTitle>
            <AlertDialogDescription>
              دلیل رد برای «{rejectTarget?.name}» الزامی است و برای کاربر نمایش
              داده می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5 px-1">
            <Label htmlFor="coach-reject">دلیل رد</Label>
            <Textarea
              id="coach-reject"
              rows={4}
              className="resize-none rounded-xl"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value.slice(0, 500))}
              placeholder="مثلا مدارک ناقص است یا اطلاعات پروفایل کافی نیست"
              disabled={updateMutation.isPending}
            />
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {rejectReason.length.toLocaleString("fa-IR")}/۵۰۰
            </p>
          </div>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={updateMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={
                updateMutation.isPending || rejectReason.trim().length < 3
              }
              onClick={(e) => {
                e.preventDefault();
                void confirmReject();
              }}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <X className="me-2 size-4" />
              )}
              رد درخواست
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف مربی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» از فهرست مربیان حذف می‌شود. این عمل از طریق
              حذف نرم سمت سرور انجام می‌شود.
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
