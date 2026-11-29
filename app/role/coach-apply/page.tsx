"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Loader2,
  ArrowRight,
  Send,
  CheckCircle2,
  Instagram,
  User,
  Clock,
  Users,
  Sparkles,
  Info,
  MessageSquare,
  X,
  Shield,
  MapPin,
  IdCard,
  Building2,
  MapPinned,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useRequestCoachRole } from "@/features/role/hooks/use-role-request";
import {
  fetchCities,
  fetchProvinces,
  yearToExperienceIso,
} from "@/features/role/api";
import { canRequestProfessionalRole } from "@/lib/role-lock";
import {
  setRoleFlowIntent,
  clearRoleFlowIntent,
} from "@/lib/auth/resolve-post-auth-path";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const BIO_MIN = 20;
const BIO_MAX = 500;
const HEADLINE_MAX = 120;
const TITLE_MAX = 60;
const MIN_START_YEAR = 1970;
const MAX_START_YEAR = new Date().getFullYear();
const STALE_MS = 30 * 60 * 1000;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toLatinDigits(raw: string): string {
  const map: Record<string, string> = {
    "۰": "0",
    "۱": "1",
    "۲": "2",
    "۳": "3",
    "۴": "4",
    "۵": "5",
    "۶": "6",
    "۷": "7",
    "۸": "8",
    "۹": "9",
    "٠": "0",
    "١": "1",
    "٢": "2",
    "٣": "3",
    "٤": "4",
    "٥": "5",
    "٦": "6",
    "٧": "7",
    "٨": "8",
    "٩": "9",
  };
  return raw.replace(/[۰-۹٠-٩]/g, (d) => map[d] ?? d);
}

function normalizeStartYear(raw: string | number): number {
  const n =
    typeof raw === "number" ? raw : Number(toLatinDigits(String(raw)).trim());
  if (!Number.isFinite(n)) return MAX_START_YEAR;
  if (n >= 1300 && n <= 1500) return n + 621;
  return Math.max(MIN_START_YEAR, Math.min(MAX_START_YEAR, Math.floor(n)));
}

function normalizeInstagram(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  if (!v) return "";
  const m = v.match(/instagram\.com\/([A-Za-z0-9_.]+)/i);
  if (m?.[1]) return m[1];
  return v.replace(/^@+/, "").replace(/[^A-Za-z0-9_.]/g, "");
}

function buildSlug(title: string, headline: string): string {
  const base = (title.trim() || headline.trim() || "مربی").replace(/\s+/g, "-");
  return base.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

const requiredIntString = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v.length > 0, `${label} الزامی است`)
    .transform(toLatinDigits)
    .refine((v) => /^\d+$/.test(v), "فقط عدد")
    .transform(Number)
    .refine((n) => Number.isFinite(n) && n >= min && n <= max, {
      message: `بین ${min} تا ${max}`,
    });

/* -------------------------------------------------------------------------- */
/* Schema                                                                     */
/* -------------------------------------------------------------------------- */

const formSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "نام نمایشی حداقل ۲ کاراکتر")
    .max(TITLE_MAX, `حداکثر ${TITLE_MAX} کاراکتر`),
  headline: z
    .string()
    .trim()
    .min(5, "تیتر حداقل ۵ کاراکتر")
    .max(HEADLINE_MAX, `حداکثر ${HEADLINE_MAX} کاراکتر`),
  bio: z
    .string()
    .trim()
    .min(BIO_MIN, `حداقل ${BIO_MIN} کاراکتر`)
    .max(BIO_MAX, `حداکثر ${BIO_MAX} کاراکتر`),
  experienceStartYear: requiredIntString(
    "سال شروع فعالیت",
    MIN_START_YEAR,
    MAX_START_YEAR,
  ),
  instagram: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[A-Za-z0-9_.]{1,30}$/.test(normalizeInstagram(v)),
      "شناسه اینستاگرام نامعتبر است",
    ),
  maxClients: requiredIntString("ظرفیت شاگرد", 1, 200),
  isAcceptingClients: z.boolean(),
  nationalId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? toLatinDigits(v) : ""))
    .refine((v) => !v || /^\d{10}$/.test(v), "کد ملی باید ۱۰ رقم باشد"),
  provinceId: z.string().trim().optional().or(z.literal("")),
  cityId: z.string().trim().optional().or(z.literal("")),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

/* -------------------------------------------------------------------------- */
/* UI pieces                                                                  */
/* -------------------------------------------------------------------------- */

function PageLoadingState() {
  return (
    <div
      dir="rtl"
      className="flex min-h-dvh items-center justify-center px-4 py-6"
    >
      <Card className="w-full max-w-xl border-border shadow-lg">
        <CardHeader className="space-y-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3 w-full max-w-sm" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-11 w-full rounded-md" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function SuccessState({ name, onBack }: { name: string; onBack: () => void }) {
  return (
    <div
      dir="rtl"
      className="flex min-h-dvh items-center justify-center px-4 py-6"
    >
      <Card className="w-full max-w-xl border-border shadow-lg">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10">
            <CheckCircle2
              className="h-8 w-8 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-foreground">
              درخواست شما ثبت شد
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              درخواست «{name}» با موفقیت ثبت شد. تیم بررسی، اطلاعات شما را
              مطالعه و نتیجه را از طریق اعلان‌ها اعلام می‌کند.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 pt-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full gap-1.5 sm:flex-1"
              onClick={onBack}
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              بازگشت
            </Button>
            <Button asChild className="w-full gap-1.5 sm:flex-1">
              <Link href="/role-pending?type=coach">
                <Clock className="h-4 w-4" aria-hidden="true" />
                وضعیت درخواست
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
      <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      {children}
    </p>
  );
}

function FieldError({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      className="text-xs text-destructive"
      role="alert"
      aria-live="polite"
    >
      {children}
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

function CoachApplyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false,
    blockPending: false,
  });

  const coachMutation = useRequestCoachRole();
  const [submitted, setSubmitted] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const titleId = useId();
  const titleErrorId = useId();
  const headlineId = useId();
  const headlineErrorId = useId();
  const bioId = useId();
  const bioErrorId = useId();
  const experienceId = useId();
  const experienceErrorId = useId();
  const instagramId = useId();
  const instagramErrorId = useId();
  const nationalIdId = useId();
  const nationalIdErrorId = useId();
  const maxClientsId = useId();
  const maxClientsErrorId = useId();
  const provinceSelectId = useId();
  const citySelectId = useId();

  const fieldDomId: Record<string, string> = {
    title: titleId,
    headline: headlineId,
    bio: bioId,
    experienceStartYear: experienceId,
    instagram: instagramId,
    nationalId: nationalIdId,
    maxClients: maxClientsId,
    provinceId: provinceSelectId,
    cityId: citySelectId,
  };

  const provincesQuery = useQuery({
    queryKey: ["provinces"],
    queryFn: fetchProvinces,
    staleTime: STALE_MS,
  });

  useEffect(() => {
    setRoleFlowIntent("coach-apply");
  }, []);

  useEffect(() => {
    if (isLoading || !user) return;

    if (user.role === "coach" && user.roleStatus === "approved") {
      router.replace("/coach");
      return;
    }
    if (
      user.role === "coach" &&
      (user.roleStatus === "pending" || user.roleStatus === "suspended")
    ) {
      router.replace("/role-pending?type=coach");
      return;
    }
    if (user.role === "seller") {
      toast.error("با نقش فروشنده امکان درخواست مربیگری نیست");
      router.replace("/account");
      return;
    }

    const gate = canRequestProfessionalRole(user, "coach");
    if (!gate.ok) {
      toast.error(gate.message);
      router.replace("/account");
    }
  }, [isLoading, user, router]);

  const defaultValues = useMemo<FormInput>(
    () => ({
      title: user?.name ?? "",
      headline: "",
      bio: "",
      experienceStartYear: String(Math.max(MIN_START_YEAR, MAX_START_YEAR - 3)),
      instagram: "",
      maxClients: "20",
      isAcceptingClients: true,
      nationalId: "",
      provinceId: "",
      cityId: "",
    }),
    [user?.name],
  );

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onBlur",
  });

  const bioValue = useWatch({ control: form.control, name: "bio" });
  const headlineValue = useWatch({ control: form.control, name: "headline" });
  const experienceStartYearValue = useWatch({
    control: form.control,
    name: "experienceStartYear",
  });
  const provinceValue = useWatch({ control: form.control, name: "provinceId" });
  const cityValue = useWatch({ control: form.control, name: "cityId" });
  const isAcceptingClientsValue = useWatch({
    control: form.control,
    name: "isAcceptingClients",
  });

  const isDirty = form.formState.isDirty;

  const citiesQuery = useQuery({
    queryKey: ["cities", provinceValue],
    queryFn: () => fetchCities(provinceValue || undefined),
    enabled: Boolean(provinceValue),
    staleTime: STALE_MS,
  });

  const derivedYears = useMemo(() => {
    const g = normalizeStartYear(experienceStartYearValue ?? "");
    if (g < MIN_START_YEAR) return null;
    return Math.max(0, MAX_START_YEAR - g);
  }, [experienceStartYearValue]);

  /* ------------------------------ Navigation ------------------------------ */

  /** Unconditional navigate. Only call when it's safe to lose data. */
  const goBack = useCallback(() => {
    clearRoleFlowIntent();
    const from = searchParams.get("from");
    if (from === "dashboard") {
      router.push("/dashboard");
      return;
    }
    if (from === "role-selection") {
      router.push("/role-selection");
      return;
    }
    router.push("/account");
  }, [router, searchParams]);

  /** Guarded: opens the discard dialog if there are unsaved changes. */
  const requestBack = useCallback(() => {
    if (isDirty) {
      setDiscardOpen(true);
      return;
    }
    goBack();
  }, [isDirty, goBack]);

  /* ------------------------------ Handlers ------------------------------ */

  const onProvinceChange = useCallback(
    (next: string) => {
      form.setValue("provinceId", next, {
        shouldValidate: true,
        shouldDirty: true,
      });
      form.setValue("cityId", "", {
        shouldValidate: true,
        shouldDirty: true,
      });
    },
    [form],
  );

  const onSubmit = form.handleSubmit(
    (data) => {
      const title = data.title.trim();
      const headline = data.headline.trim();

      coachMutation.mutate(
        {
          title,
          slug: buildSlug(title, headline),
          headline,
          bio: data.bio.trim(),
          experienceYears: yearToExperienceIso(
            normalizeStartYear(data.experienceStartYear),
          ),
          instagram: normalizeInstagram(data.instagram) || undefined,
          maxClients: data.maxClients,
          isAcceptingClients: data.isAcceptingClients,
          nationalId: data.nationalId || undefined,
          provinceId: data.provinceId || undefined,
          cityId: data.cityId || undefined,
        },
        { onSuccess: () => setSubmitted(true) },
      );
    },
    (errors) => {
      const first = Object.keys(errors)[0];
      if (!first) return;
      const id = fieldDomId[first];
      if (id) {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        (el as HTMLInputElement | null)?.focus?.();
      }
      toast.error("لطفاً فیلدهای الزامی را تکمیل کنید");
    },
  );

  /* ------------------------------ Guards ------------------------------ */

  if (isLoading || !isAuthenticated) return <PageLoadingState />;

  if (submitted) {
    return (
      <SuccessState
        name={form.getValues("title") || user?.name || "شما"}
        onBack={goBack}
      />
    );
  }

  const pending = coachMutation.isPending;
  const bioLength = (bioValue ?? "").trim().length;
  const headlineLength = (headlineValue ?? "").trim().length;
  const provinceList = provincesQuery.data ?? [];
  const cityList = citiesQuery.data ?? [];
  const titleValue = form.getValues("title");

  return (
    <div
      dir="rtl"
      className="flex min-h-dvh items-start justify-center px-4 py-6 sm:py-10"
    >
      <Card className="w-full max-w-xl border-border shadow-lg">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ms-2 gap-1 text-muted-foreground"
            onClick={requestBack}
            disabled={pending}
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            بازگشت
          </Button>
          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <Shield className="h-3 w-3" aria-hidden="true" />
            درخواست همکاری
          </span>
        </div>

        <CardHeader className="space-y-1 pb-3">
          <CardTitle className="text-xl">
            درخواست همکاری به‌عنوان مربی
          </CardTitle>
          <CardDescription>
            اطلاعات حرفه‌ای خود را با ما به اشتراک بگذارید. تیم بررسی پس از
            مطالعه، با شما تماس خواهد گرفت.
          </CardDescription>
        </CardHeader>

        <CardContent className="pb-24 sm:pb-6">
          <form
            id="coach-apply-form"
            onSubmit={onSubmit}
            className="space-y-5"
            noValidate
            aria-busy={pending}
          >
            {/* Identity */}
            <section className="space-y-3">
              <SectionTitle icon={User}>هویت حرفه‌ای</SectionTitle>

              <div className="space-y-2">
                <Label htmlFor={titleId}>نام نمایشی</Label>
                <Input
                  id={titleId}
                  className="h-11"
                  placeholder="مثلاً بدنسازی رویایی"
                  aria-invalid={!!form.formState.errors.title}
                  aria-describedby={
                    form.formState.errors.title ? titleErrorId : undefined
                  }
                  {...form.register("title")}
                />
                {form.formState.errors.title && (
                  <FieldError id={titleErrorId}>
                    {form.formState.errors.title.message}
                  </FieldError>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor={headlineId}
                    className="flex items-center gap-1.5"
                  >
                    <Sparkles
                      className="h-3.5 w-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    تیتر حرفه‌ای
                  </Label>
                  <span
                    className={cn(
                      "text-[10px] tabular-nums",
                      headlineLength > HEADLINE_MAX
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                    aria-live="polite"
                  >
                    {headlineLength.toLocaleString("fa-IR")} /{" "}
                    {HEADLINE_MAX.toLocaleString("fa-IR")}
                  </span>
                </div>
                <Input
                  id={headlineId}
                  className="h-11"
                  placeholder="مثلاً مربی بدنسازی و تغذیه"
                  aria-invalid={!!form.formState.errors.headline}
                  aria-describedby={
                    form.formState.errors.headline ? headlineErrorId : undefined
                  }
                  {...form.register("headline")}
                />
                {form.formState.errors.headline && (
                  <FieldError id={headlineErrorId}>
                    {form.formState.errors.headline.message}
                  </FieldError>
                )}
              </div>
            </section>

            {/* Experience */}
            <section className="space-y-3">
              <SectionTitle icon={Clock}>تجربه و ظرفیت</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={experienceId}>سال شروع فعالیت</Label>
                  <Input
                    id={experienceId}
                    inputMode="numeric"
                    className="h-11 tabular-nums"
                    placeholder="مثلاً ۱۳۹۸"
                    aria-invalid={!!form.formState.errors.experienceStartYear}
                    aria-describedby={
                      form.formState.errors.experienceStartYear
                        ? experienceErrorId
                        : undefined
                    }
                    {...form.register("experienceStartYear")}
                  />
                  {form.formState.errors.experienceStartYear && (
                    <FieldError id={experienceErrorId}>
                      {form.formState.errors.experienceStartYear.message}
                    </FieldError>
                  )}
                  {derivedYears !== null &&
                    !form.formState.errors.experienceStartYear && (
                      <p
                        className="text-[10px] text-muted-foreground"
                        role="status"
                        aria-live="polite"
                      >
                        حدود {derivedYears.toLocaleString("fa-IR")} سال سابقه
                      </p>
                    )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor={maxClientsId}
                    className="flex items-center gap-1.5"
                  >
                    <Users
                      className="h-3.5 w-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    حداکثر شاگرد
                  </Label>
                  <Input
                    id={maxClientsId}
                    inputMode="numeric"
                    className="h-11 tabular-nums"
                    aria-invalid={!!form.formState.errors.maxClients}
                    aria-describedby={
                      form.formState.errors.maxClients
                        ? maxClientsErrorId
                        : undefined
                    }
                    {...form.register("maxClients")}
                  />
                  {form.formState.errors.maxClients && (
                    <FieldError id={maxClientsErrorId}>
                      {form.formState.errors.maxClients.message}
                    </FieldError>
                  )}
                </div>
              </div>
            </section>

            {/* Bio */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={bioId} className="flex items-center gap-1.5">
                  <MessageSquare
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  معرفی
                </Label>
                <span
                  className={cn(
                    "text-[10px] tabular-nums",
                    bioLength < BIO_MIN || bioLength > BIO_MAX
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                  aria-live="polite"
                >
                  {bioLength.toLocaleString("fa-IR")} /{" "}
                  {BIO_MAX.toLocaleString("fa-IR")}
                </span>
              </div>
              <Textarea
                id={bioId}
                rows={4}
                className="resize-none"
                placeholder="درباره خودتان، سبک مربیگری و رویکردتان با شاگردها بنویسید…"
                aria-invalid={!!form.formState.errors.bio}
                aria-describedby={
                  form.formState.errors.bio ? bioErrorId : undefined
                }
                {...form.register("bio")}
              />
              {form.formState.errors.bio && (
                <FieldError id={bioErrorId}>
                  {form.formState.errors.bio.message}
                </FieldError>
              )}
            </section>

            {/* Contact */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor={instagramId}
                  className="flex items-center gap-1.5"
                >
                  <Instagram
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  اینستاگرام (اختیاری)
                </Label>
                <div className="flex h-11 items-center rounded-md border border-input bg-background px-3">
                  <span
                    dir="ltr"
                    className="select-none pe-1 text-sm text-muted-foreground"
                    aria-hidden="true"
                  >
                    @
                  </span>
                  <input
                    id={instagramId}
                    type="text"
                    dir="ltr"
                    className="h-full flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-muted-foreground"
                    placeholder="coach_ali"
                    aria-invalid={!!form.formState.errors.instagram}
                    aria-describedby={
                      form.formState.errors.instagram
                        ? instagramErrorId
                        : undefined
                    }
                    {...form.register("instagram")}
                  />
                </div>
                {form.formState.errors.instagram && (
                  <FieldError id={instagramErrorId}>
                    {form.formState.errors.instagram.message}
                  </FieldError>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={nationalIdId}
                  className="flex items-center gap-1.5"
                >
                  <IdCard
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  کد ملی (اختیاری)
                </Label>
                <Input
                  id={nationalIdId}
                  inputMode="numeric"
                  maxLength={10}
                  className="h-11 font-mono tabular-nums"
                  placeholder="۱۰ رقم"
                  aria-invalid={!!form.formState.errors.nationalId}
                  aria-describedby={
                    form.formState.errors.nationalId
                      ? nationalIdErrorId
                      : undefined
                  }
                  {...form.register("nationalId")}
                />
                {form.formState.errors.nationalId && (
                  <FieldError id={nationalIdErrorId}>
                    {form.formState.errors.nationalId.message}
                  </FieldError>
                )}
              </div>
            </section>

            {/* Location */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <SectionTitle icon={MapPin}>موقعیت</SectionTitle>
                <span className="text-[10px] text-muted-foreground">
                  اختیاری
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor={provinceSelectId}
                    className="flex items-center gap-1.5 text-xs"
                  >
                    <Building2
                      className="h-3 w-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                    استان
                  </Label>
                  <Select
                    value={provinceValue || undefined}
                    onValueChange={onProvinceChange}
                    disabled={provincesQuery.isLoading || pending}
                  >
                    <SelectTrigger
                      id={provinceSelectId}
                      className="h-11 w-full"
                    >
                      <SelectValue
                        placeholder={
                          provincesQuery.isLoading
                            ? "در حال بارگذاری…"
                            : "انتخاب استان"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      {provinceList.length === 0 &&
                        !provincesQuery.isLoading && (
                          <div className="px-3 py-2 text-xs text-muted-foreground">
                            استانی یافت نشد
                          </div>
                        )}
                      {provinceList.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor={citySelectId}
                    className="flex items-center gap-1.5 text-xs"
                  >
                    <MapPinned
                      className="h-3 w-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                    شهر
                  </Label>
                  <Select
                    value={cityValue || undefined}
                    onValueChange={(v) =>
                      form.setValue("cityId", v, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    disabled={
                      !provinceValue ||
                      citiesQuery.isLoading ||
                      citiesQuery.isFetching ||
                      pending
                    }
                  >
                    <SelectTrigger id={citySelectId} className="h-11 w-full">
                      <SelectValue
                        placeholder={
                          !provinceValue
                            ? "ابتدا استان"
                            : citiesQuery.isLoading
                              ? "در حال بارگذاری…"
                              : "انتخاب شهر"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      {cityList.length === 0 &&
                        !citiesQuery.isLoading &&
                        provinceValue && (
                          <div className="px-3 py-2 text-xs text-muted-foreground">
                            شهری یافت نشد
                          </div>
                        )}
                      {cityList.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            {/* Accepting clients */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2.5">
              <div className="min-w-0">
                <Label
                  htmlFor="coach-accept"
                  className="cursor-pointer text-sm"
                >
                  پذیرش شاگرد جدید
                </Label>
                <p className="text-[10px] text-muted-foreground">
                  در صورت خاموش بودن، درخواست جدید دریافت نمی‌کنید.
                </p>
              </div>
              <Switch
                id="coach-accept"
                checked={!!isAcceptingClientsValue}
                onCheckedChange={(v) =>
                  form.setValue("isAcceptingClients", v, { shouldDirty: true })
                }
              />
            </div>

            {/* What happens next */}
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                پس از ارسال چه می‌شود؟
              </p>
              <ol className="ms-5 mt-1.5 list-decimal space-y-1 text-[11px] text-muted-foreground">
                <li>درخواست شما به صف بررسی ادمین می‌رود.</li>
                <li>معمولاً طی ۲۴ تا ۴۸ ساعت بررسی می‌شود.</li>
                <li>نتیجه از طریق اعلان‌ها به شما اطلاع داده می‌شود.</li>
              </ol>
            </div>

            {/* Desktop actions */}
            <div className="hidden gap-2 sm:flex">
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={pending}
                onClick={requestBack}
              >
                <X className="me-1.5 h-4 w-4" aria-hidden="true" />
                انصراف
              </Button>
              <Button
                type="submit"
                form="coach-apply-form"
                className="h-11 flex-1 gap-2"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    در حال ثبت…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    ثبت درخواست
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>

        {/* Mobile sticky footer — HTML form association, not dupe submit */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 p-3 backdrop-blur supports-backdrop-filter:bg-background/80 sm:hidden">
          <div className="mx-auto flex max-w-xl gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending}
              onClick={requestBack}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="coach-apply-form"
              className="h-11 flex-1 gap-2"
              disabled={pending}
            >
              {pending ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  در حال ثبت…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  ثبت درخواست
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Discard-changes dialog */}
      <AlertDialog
        open={discardOpen}
        onOpenChange={(o) => {
          if (!o) setDiscardOpen(false);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              تغییرات ذخیره‌نشده
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <span className="block">
                اطلاعاتی که در این فرم وارد کرده‌اید ذخیره نشده است. اگر
                بازگردید، این تغییرات از بین می‌رود.
              </span>
              {titleValue && (
                <span className="block rounded-md border border-border bg-muted/40 px-2.5 py-2 text-[11px] text-muted-foreground">
                  درخواست:{" "}
                  <span className="font-medium text-foreground">
                    «{titleValue}»
                  </span>
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <AlertDialogCancel>ادامه ویرایش</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                setDiscardOpen(false);
                goBack();
              }}
            >
              <ArrowRight className="me-2 h-4 w-4" aria-hidden="true" />
              بازگشت بدون ذخیره
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function CoachApplyPage() {
  return (
    <Suspense fallback={<PageLoadingState />}>
      <CoachApplyContent />
    </Suspense>
  );
}
