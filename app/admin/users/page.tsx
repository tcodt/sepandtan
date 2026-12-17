/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import {
  Loader2,
  MoreHorizontal,
  UserX,
  Users,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Pencil,
  Shield,
  Ban,
  Inbox,
  UserPlus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  useAdminUsers,
  useUpdateAdminUser,
  useDeleteAdminUser,
  useHardDeleteAdminUserFromDb,
  useSoftDeleteAdminUser,
} from "@/features/admin/users/hooks/use-admin-users";
import type { BackendRole, BackendUserStatus } from "@/lib/types/api";
import type {
  AdminUser,
  AdminUsersFilters,
  UpdateAdminUserPayload,
} from "@/features/admin/users/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  canAdminAssignRole,
  getAdminRoleLock,
  lockFromRole,
  rememberAdminRoleLock,
} from "@/lib/role-lock";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

import { CreateUserSheet } from "@/components/admin/users/create-user-sheet";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_PAGE_SIZE = 20;

const ROLE_LABEL: Record<BackendRole, string> = {
  USER: "کاربر",
  ADMIN: "ادمین",
  SUPERADMIN: "سوپرادمین",
  AUTHOR: "نویسنده",
  COACH: "مربی",
  STORE: "فروشنده",
};

const ROLE_ICON: Record<BackendRole, typeof Shield> = {
  USER: Users,
  ADMIN: Shield,
  SUPERADMIN: Shield,
  AUTHOR: Pencil,
  COACH: CheckCircle2,
  STORE: Inbox,
};

const STATUS_LABEL: Record<BackendUserStatus, string> = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
};

const STATUS_STYLES: Record<BackendUserStatus, string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  SUSPENDED:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  DELETED: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
};

function formatFaDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}

const ROLE_STYLES: Record<BackendRole, string> = {
  USER: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25",
  COACH: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25",
  STORE:
    "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25",
  AUTHOR:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  ADMIN: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25",
  SUPERADMIN:
    "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/40",
};

const editSchema = z.object({
  name: z.string().min(2, "نام حداقل ۲ کاراکتر"),
  email: z.string().email("ایمیل نامعتبر").or(z.literal("")),
  phone: z.string().optional(),
  password: z
    .string()
    .optional()
    .refine((v) => !v || v.length >= 6, "رمز حداقل ۶ کاراکتر"),
  role: z.enum(["USER", "ADMIN", "SUPERADMIN", "AUTHOR", "COACH", "STORE"]),
  status: z.enum(["ACTIVE", "SUSPENDED", "DELETED"]),
});

type EditFormValues = z.infer<typeof editSchema>;

/* -------------------------------------------------------------------------- */
/* Confirm Dialog                                                             */
/* -------------------------------------------------------------------------- */

type ConfirmIntent = "danger" | "warning" | "primary";

type ConfirmOptions = {
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  intent?: ConfirmIntent;
  icon?: React.ComponentType<{ className?: string }>;
};

type ConfirmState =
  | (ConfirmOptions & {
      action: () => Promise<void> | void;
      isPending?: boolean;
    })
  | null;

const INTENT_STYLES: Record<ConfirmIntent, string> = {
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  warning: "bg-amber-600 text-white hover:bg-amber-600/90",
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
};

const INTENT_ICON_STYLES: Record<ConfirmIntent, string> = {
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  warning:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  primary: "border-primary/25 bg-primary/10 text-primary",
};

function ConfirmDialog({
  state,
  onClose,
}: {
  state: ConfirmState;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const Icon = state?.icon ?? AlertTriangle;
  const intent = state?.intent ?? "danger";

  const handleConfirm = async () => {
    if (!state) return;
    setBusy(true);
    try {
      await state.action();
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <AlertDialog
      open={!!state}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <AlertDialogContent
        dir="rtl"
        className="max-w-[calc(100vw-2rem)] sm:max-w-md"
      >
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
                INTENT_ICON_STYLES[intent],
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <AlertDialogTitle className="text-start">
                {state?.title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-1 text-start">
                {state?.description}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            {state?.cancelLabel ?? "انصراف"}
          </AlertDialogCancel>
          <AlertDialogAction
            className={cn("w-full sm:w-auto", INTENT_STYLES[intent])}
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              void handleConfirm();
            }}
          >
            {busy ? (
              <Loader2
                className="me-2 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Icon className="me-2 h-4 w-4" aria-hidden="true" />
            )}
            {state?.confirmLabel ?? "تأیید"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Verified / Badges                                                          */
/* -------------------------------------------------------------------------- */

function RoleBadge({ role }: { role: BackendRole }) {
  const Icon = ROLE_ICON[role];
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 text-xs font-medium", ROLE_STYLES[role])}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {ROLE_LABEL[role]}
    </Badge>
  );
}

function StatusBadge({ status }: { status: BackendUserStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 text-xs font-medium", STATUS_STYLES[status])}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "ACTIVE" && "bg-emerald-500",
          status === "SUSPENDED" && "bg-amber-500",
          status === "DELETED" && "bg-zinc-400",
        )}
        aria-hidden="true"
      />
      {STATUS_LABEL[status]}
    </Badge>
  );
}

/* -------------------------------------------------------------------------- */
/* User Actions — فقط callback؛ هیچ mutation اینجا نیست                       */
/* -------------------------------------------------------------------------- */

function UserActions({
  user,
  onEdit,
  onChangeRole,
  onChangeStatus,
  onSoftDelete,
  onDeleteAccount,
  onHardDelete,
}: {
  user: AdminUser;
  onEdit: (user: AdminUser) => void;
  onChangeRole: (user: AdminUser, role: BackendRole) => void;
  onChangeStatus: (user: AdminUser, status: BackendUserStatus) => void;
  onSoftDelete: (user: AdminUser) => void;
  onDeleteAccount: (user: AdminUser) => void;
  onHardDelete: (user: AdminUser) => void;
}) {
  const lock = getAdminRoleLock(user.id, user.role);
  const disableCoach = lock === "seller" || user.role === "STORE";
  const disableStore = lock === "coach" || user.role === "COACH";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={`اقدامات ${user.name}`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => onEdit(user)}>
          <Pencil className="me-2 h-3.5 w-3.5" aria-hidden="true" />
          ویرایش کامل
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          تغییر نقش
          {lock ? (
            <span className="mt-0.5 block text-[10px] font-normal">
              قفل: {lock === "coach" ? "مربی" : "فروشنده"}
            </span>
          ) : null}
        </DropdownMenuLabel>

        <DropdownMenuItem
          disabled={user.role === "USER"}
          onClick={() => onChangeRole(user, "USER")}
        >
          کاربر عادی
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={disableCoach || user.role === "COACH"}
          onClick={() => onChangeRole(user, "COACH")}
        >
          مربی
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={disableStore || user.role === "STORE"}
          onClick={() => onChangeRole(user, "STORE")}
        >
          فروشنده
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={user.role === "ADMIN"}
          onClick={() => onChangeRole(user, "ADMIN")}
        >
          ادمین
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          وضعیت حساب
        </DropdownMenuLabel>
        <DropdownMenuItem
          disabled={user.status === "ACTIVE"}
          onClick={() => onChangeStatus(user, "ACTIVE")}
        >
          فعال
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={user.status === "SUSPENDED"}
          onClick={() => onChangeStatus(user, "SUSPENDED")}
        >
          تعلیق
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={user.status === "DELETED"}
          className="text-amber-700 focus:text-amber-700 dark:text-amber-400"
          onClick={() => onSoftDelete(user)}
        >
          <Ban className="me-2 h-3.5 w-3.5" aria-hidden="true" />
          غیرفعال‌سازی حساب
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDeleteAccount(user)}
        >
          <UserX className="me-2 h-3.5 w-3.5" aria-hidden="true" />
          حذف حساب
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onHardDelete(user)}
        >
          <Trash2 className="me-2 h-3.5 w-3.5" aria-hidden="true" />
          حذف دائمی کاربر
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */
/* Edit Sheet                                                                 */
/* -------------------------------------------------------------------------- */

function EditUserSheet({
  user,
  open,
  onOpenChange,
  onSubmit,
  isPending,
  isDesktop,
}: {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, payload: UpdateAdminUserPayload) => void;
  isPending: boolean;
  isDesktop: boolean;
}) {
  const [confirmClose, setConfirmClose] = useState(false);

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      role: "USER",
      status: "ACTIVE",
    },
  });

  const roleValue = useWatch({ control: form.control, name: "role" });
  const statusValue = useWatch({ control: form.control, name: "status" });
  const isDirty = form.formState.isDirty;

  const requestClose = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) return;
      if (isDirty && !isPending) {
        setConfirmClose(true);
        return;
      }
      onOpenChange(false);
    },
    [isDirty, isPending, onOpenChange],
  );

  useEffect(() => {
    if (!user) return;
    form.reset({
      name: user.name,
      email: user.email,
      phone: user.phone,
      password: "",
      role: user.role,
      status: user.status,
    });
  }, [user, form]);

  const lock = user ? getAdminRoleLock(user.id, user.role) : null;

  const handleSubmit = form.handleSubmit((values) => {
    if (!user) return;

    const gate = canAdminAssignRole(user.role, lock, values.role);
    if (!gate.ok) {
      toast.error(gate.message);
      return;
    }

    const payload: UpdateAdminUserPayload = {
      name: values.name.trim(),
      email: values.email.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      role: values.role,
      status: values.status,
    };
    if (values.password?.trim()) {
      payload.password = values.password.trim();
    }

    onSubmit(user.id, payload);
  });

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent
          side={isDesktop ? "right" : "bottom"}
          className={cn(
            "flex flex-col overflow-y-auto p-4 md:p-8",
            "h-[75vh] rounded-t-3xl",
            "md:h-full md:w-120 md:max-w-full md:rounded-none md:rounded-l-3xl",
          )}
          dir="rtl"
          aria-describedby={undefined}
        >
          <SheetHeader>
            <SheetTitle>ویرایش کاربر</SheetTitle>
            <SheetDescription>
              اطلاعات کاربر را ویرایش کنید. تغییرات پس از ذخیره اعمال می‌شود.
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex-1 space-y-4 px-1 pb-2"
          >
            <div className="space-y-2">
              <Label htmlFor="edit-name">نام</Label>
              <Input id="edit-name" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-email">ایمیل</Label>
              <Input
                id="edit-email"
                type="email"
                dir="ltr"
                className="font-mono text-sm"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-phone">موبایل</Label>
              <Input
                id="edit-phone"
                dir="ltr"
                className="font-mono text-sm"
                {...form.register("phone")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-password">رمز جدید (اختیاری)</Label>
              <Input
                id="edit-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                placeholder="خالی = بدون تغییر"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>نقش</Label>
              <Select
                value={roleValue ?? "USER"}
                onValueChange={(v) =>
                  form.setValue("role", v as BackendRole, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger dir="rtl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value="USER">کاربر</SelectItem>
                  <SelectItem value="COACH" disabled={lock === "seller"}>
                    مربی
                  </SelectItem>
                  <SelectItem value="STORE" disabled={lock === "coach"}>
                    فروشنده
                  </SelectItem>
                  <SelectItem value="AUTHOR">نویسنده</SelectItem>
                  <SelectItem value="ADMIN">ادمین</SelectItem>
                  <SelectItem value="SUPERADMIN">سوپرادمین</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>وضعیت</Label>
              <Select
                value={statusValue ?? "ACTIVE"}
                onValueChange={(v) =>
                  form.setValue("status", v as BackendUserStatus, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger dir="rtl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value="ACTIVE">فعال</SelectItem>
                  <SelectItem value="SUSPENDED">معلق</SelectItem>
                  <SelectItem value="DELETED">غیرفعال‌شده</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <SheetFooter className="flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => requestClose(false)}
                className="w-full sm:w-auto"
                disabled={isPending}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={isPending || !isDirty}
                className="w-full sm:w-auto"
              >
                {isPending ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    در حال ذخیره…
                  </>
                ) : (
                  "ذخیره تغییرات"
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>بستن بدون ذخیره؟</AlertDialogTitle>
            <AlertDialogDescription>
              تغییرات ذخیره‌نشده دارید. اگر ببندید، این تغییرات از دست می‌روند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                setConfirmClose(false);
                onOpenChange(false);
              }}
            >
              بستن بدون ذخیره
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Page — DataTable                                                            */
/* -------------------------------------------------------------------------- */

const col = createDataTableColumnHelper<AdminUser>();

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<BackendRole | "ALL">("ALL");
  const [status, setStatus] = useState<BackendUserStatus | "ALL">("ACTIVE");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const filters: AdminUsersFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: sortDir,
      search: search || undefined,
      role,
      status,
    }),
    [page, pageSize, sortDir, search, role, status],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminUsers(filters);
  const updateMutation = useUpdateAdminUser();
  const softDeleteMutation = useSoftDeleteAdminUser();
  const deleteAccountMutation = useDeleteAdminUser();
  const hardDeleteMutation = useHardDeleteAdminUserFromDb();

  const users = useMemo(() => data?.users ?? [], [data?.users]);
  const total = data?.pagination.total ?? 0;

  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, pageSize, search, role, status]);

  const handleReset = useCallback(() => {
    setSearch("");
    setRole("ALL");
    setStatus("ACTIVE");
    setPage(1);
  }, []);

  const toggleOne = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (users.length > 0 && users.every((u) => prev.has(u.id))) {
        const next = new Set(prev);
        users.forEach((u) => next.delete(u.id));
        return next;
      }
      const next = new Set(prev);
      users.forEach((u) => next.add(u.id));
      return next;
    });
  }, [users]);

  const allOnPageSelected =
    users.length > 0 && users.every((u) => selectedIds.has(u.id));

  /* Role / status / delete requests — same as before */
  const requestRoleChange = useCallback(
    (user: AdminUser, newRole: BackendRole) => {
      if (user.role === newRole) return;
      const lock = getAdminRoleLock(user.id, user.role);
      const gate = canAdminAssignRole(user.role, lock, newRole);
      if (!gate.ok) {
        toast.error(gate.message);
        return;
      }
      const currentLabel = ROLE_LABEL[user.role] ?? user.role;
      const nextLabel = ROLE_LABEL[newRole] ?? newRole;
      const isDemote =
        (user.role === "STORE" || user.role === "COACH") && newRole === "USER";
      setConfirm({
        title: "تغییر نقش کاربر",
        description: (
          <span>
            نقش «{user.name}» از <strong>{currentLabel}</strong> به{" "}
            <strong>{nextLabel}</strong> تغییر می‌کند.
          </span>
        ),
        confirmLabel: "تأیید تغییر نقش",
        intent: isDemote ? "warning" : "primary",
        icon: Shield,
        action: async () => {
          await updateMutation.mutateAsync({
            id: user.id,
            payload: { role: newRole },
          });
          const nextLock = lockFromRole(newRole);
          if (nextLock) rememberAdminRoleLock(user.id, nextLock);
        },
      });
    },
    [updateMutation],
  );

  const requestStatusChange = useCallback(
    (user: AdminUser, newStatus: BackendUserStatus) => {
      if (user.status === newStatus) return;
      setConfirm({
        title: "تغییر وضعیت",
        description: (
          <span>
            وضعیت «{user.name}» به{" "}
            <strong>{STATUS_LABEL[newStatus] ?? newStatus}</strong> تغییر
            می‌کند.
          </span>
        ),
        confirmLabel: "تأیید",
        intent:
          newStatus === "SUSPENDED" || newStatus === "DELETED"
            ? "warning"
            : "primary",
        icon: Ban,
        action: async () => {
          await updateMutation.mutateAsync({
            id: user.id,
            payload: { status: newStatus },
          });
        },
      });
    },
    [updateMutation],
  );

  const requestSoftDelete = useCallback(
    (user: AdminUser) => {
      setConfirm({
        title: "غیرفعال‌سازی حساب",
        description: (
          <>حساب «{user.name}» غیرفعال می‌شود؛ داده‌ها باقی می‌ماند.</>
        ),
        confirmLabel: "غیرفعال‌سازی",
        intent: "warning",
        icon: Ban,
        action: async () => {
          await softDeleteMutation.mutateAsync(user.id);
        },
      });
    },
    [softDeleteMutation],
  );

  const requestDeleteAccount = useCallback(
    (user: AdminUser) => {
      setConfirm({
        title: "حذف حساب کاربری",
        description: <>آیا از حذف حساب «{user.name}» اطمینان دارید؟</>,
        confirmLabel: "حذف حساب",
        intent: "danger",
        icon: UserX,
        action: async () => {
          await deleteAccountMutation.mutateAsync(user.id);
        },
      });
    },
    [deleteAccountMutation],
  );

  const requestHardDelete = useCallback(
    (user: AdminUser) => {
      setConfirm({
        title: "حذف دائمی کاربر",
        description: (
          <>اطلاعات «{user.name}» برای همیشه حذف می‌شود و قابل بازگشت نیست.</>
        ),
        confirmLabel: "حذف دائمی",
        intent: "danger",
        icon: Trash2,
        action: async () => {
          await hardDeleteMutation.mutateAsync(user.id);
        },
      });
    },
    [hardDeleteMutation],
  );

  const handleEditSubmit = useCallback(
    (id: string, payload: UpdateAdminUserPayload) => {
      updateMutation.mutate(
        { id, payload },
        {
          onSuccess: () => {
            if (payload.role) {
              const nextLock = lockFromRole(payload.role);
              if (nextLock) rememberAdminRoleLock(id, nextLock);
            }
            setEditingUser(null);
          },
        },
      );
    },
    [updateMutation],
  );

  const selectedUsers = useMemo(
    () => users.filter((u) => selectedIds.has(u.id)),
    [users, selectedIds],
  );

  const runBulkStatus = useCallback(
    async (newStatus: BackendUserStatus) => {
      if (selectedUsers.length === 0) return;
      setIsBulkRunning(true);
      let ok = 0;
      let fail = 0;
      for (const u of selectedUsers) {
        try {
          await updateMutation.mutateAsync({
            id: u.id,
            payload: { status: newStatus },
          });
          ok += 1;
        } catch {
          fail += 1;
        }
      }
      setIsBulkRunning(false);
      setSelectedIds(new Set());
      if (ok) toast.success(`${ok.toLocaleString("fa-IR")} کاربر به‌روز شد`);
      if (fail) toast.error(`${fail.toLocaleString("fa-IR")} مورد ناموفق`);
    },
    [selectedUsers, updateMutation],
  );

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "select",
          header: () => (
            <Checkbox
              checked={allOnPageSelected}
              onCheckedChange={() => toggleAll()}
              aria-label="انتخاب همه"
            />
          ),
          cell: ({ row }) => (
            <Checkbox
              checked={selectedIds.has(row.original.id)}
              onCheckedChange={() => toggleOne(row.original.id)}
              onClick={(e) => e.stopPropagation()}
              aria-label={`انتخاب ${row.original.name}`}
            />
          ),
        }),
        col.accessor("name", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column as never} title="کاربر" />
          ),
          cell: ({ row }) => {
            const u = row.original;
            return (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{u.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {formatFaDate(u.createdAt)}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "contact",
          header: "ارتباط",
          cell: ({ row }) => {
            const u = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                {u.phone ? (
                  <p className="font-mono tabular-nums" dir="ltr">
                    {u.phone}
                  </p>
                ) : null}
                {u.email ? (
                  <p className="truncate text-muted-foreground" dir="ltr">
                    {u.email}
                  </p>
                ) : null}
                {!u.phone && !u.email ? (
                  <span className="text-muted-foreground">—</span>
                ) : null}
              </div>
            );
          },
        }),
        col.accessor("role", {
          header: "نقش",
          cell: ({ row }) => <RoleBadge role={row.original.role} />,
        }),
        col.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
        col.display({
          id: "verified",
          header: "تأیید",
          cell: ({ row }) => {
            const u = row.original;
            return (
              <div className="flex flex-col gap-0.5 text-[10px] text-muted-foreground">
                <span>{u.isPhoneVerified ? "موبایل ✓" : "موبایل —"}</span>
                <span>{u.isEmailVerified ? "ایمیل ✓" : "ایمیل —"}</span>
              </div>
            );
          },
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => (
            <UserActions
              user={row.original}
              onEdit={setEditingUser}
              onChangeRole={requestRoleChange}
              onChangeStatus={requestStatusChange}
              onSoftDelete={requestSoftDelete}
              onDeleteAccount={requestDeleteAccount}
              onHardDelete={requestHardDelete}
            />
          ),
        }),
      ]) as AppColumnDef<AdminUser>[],
    [
      allOnPageSelected,
      selectedIds,
      toggleAll,
      toggleOne,
      requestRoleChange,
      requestStatusChange,
      requestSoftDelete,
      requestDeleteAccount,
      requestHardDelete,
    ],
  );

  const hasActiveFilters =
    Boolean(search) || role !== "ALL" || status !== "ACTIVE";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Users className="size-5 text-primary" aria-hidden />
            کاربران
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت نقش، وضعیت و حساب کاربران
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
            <UserPlus className="me-2 size-4" />
            کاربر جدید
          </Button>
        </div>
      </header>

      {selectedIds.size > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2">
          <span className="text-xs tabular-nums text-muted-foreground">
            {selectedIds.size.toLocaleString("fa-IR")} انتخاب‌شده
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={isBulkRunning}
            onClick={() => void runBulkStatus("ACTIVE")}
          >
            فعال‌سازی
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={isBulkRunning}
            onClick={() => void runBulkStatus("SUSPENDED")}
          >
            تعلیق
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 text-xs"
            onClick={() => setSelectedIds(new Set())}
          >
            لغو انتخاب
          </Button>
        </div>
      ) : null}

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت کاربران ناموفق بود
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
          data={users}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="نام، موبایل یا ایمیل…"
          toolbarLeft={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterChips
                value={status}
                onChange={(v) => {
                  setStatus(v as BackendUserStatus | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه وضعیت" },
                  { id: "ACTIVE", label: "فعال" },
                  { id: "SUSPENDED", label: "معلق" },
                  { id: "DELETED", label: "حذف‌شده" },
                ]}
              />
              <FilterChips
                value={role}
                onChange={(v) => {
                  setRole(v as BackendRole | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه نقش" },
                  { id: "USER", label: "کاربر" },
                  { id: "COACH", label: "مربی" },
                  { id: "STORE", label: "فروشنده" },
                  { id: "ADMIN", label: "ادمین" },
                ]}
              />
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={handleReset}
                >
                  پاک‌سازی فیلتر
                </Button>
              ) : null}
            </div>
          }
          toolbarRight={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() =>
                  setSortDir((d) => (d === "asc" ? "desc" : "asc"))
                }
              >
                مرتب‌سازی: {sortDir === "desc" ? "جدیدترین" : "قدیمی‌ترین"}
              </Button>
              <span className="text-xs tabular-nums text-muted-foreground">
                {total.toLocaleString("fa-IR")} کاربر
              </span>
            </div>
          }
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
          pageSizeOptions={[10, 20, 50, 100]}
          density="compact"
          emptyTitle="کاربری یافت نشد"
          emptyDescription="فیلتر یا جستجو را تغییر دهید."
          onRowClick={(row) => setEditingUser(row.original)}
        />
      )}

      <EditUserSheet
        user={editingUser}
        open={!!editingUser}
        onOpenChange={(open) => !open && setEditingUser(null)}
        onSubmit={handleEditSubmit}
        isPending={updateMutation.isPending}
        isDesktop={isDesktop}
      />

      <CreateUserSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => setPage(1)}
        isDesktop={isDesktop}
      />

      <ConfirmDialog state={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
