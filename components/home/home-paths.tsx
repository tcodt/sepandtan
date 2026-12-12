import Link from "next/link";
import { ArrowLeft, LayoutDashboard, Users, CreditCard } from "lucide-react";

/** Real in-app destinations only (store omitted — backend incomplete). */
const PATHS = [
  {
    href: "/dashboard",
    title: "داشبورد",
    description: "مرکز تمرین، تغذیه و پیشرفت روزانه.",
    icon: LayoutDashboard,
  },
  {
    href: "/coaches",
    title: "مربیان",
    description: "مشاهده مربیان و مسیر همکاری.",
    icon: Users,
  },
  {
    href: "/account/billing",
    title: "اشتراک",
    description: "مدیریت اشتراک و وضعیت دسترسی.",
    icon: CreditCard,
  },
] as const;

export function HomePaths() {
  return (
    <section
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14"
      aria-labelledby="paths-heading"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="paths-heading"
            className="text-xl font-bold tracking-tight sm:text-2xl"
          >
            مسیرهای فعال در اپ
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            فقط بخش‌هایی که همین الان در محصول قابل استفاده‌اند.
          </p>
        </div>
      </div>

      <ul className="grid gap-3 sm:grid-cols-3">
        {PATHS.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card/80 p-4 transition-colors hover:border-primary/35 hover:bg-card"
            >
              <span className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                <p.icon className="size-5" aria-hidden />
              </span>
              <h3 className="text-sm font-semibold text-foreground">
                {p.title}
              </h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">
                {p.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                مشاهده
                <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
