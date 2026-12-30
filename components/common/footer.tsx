"use client";

/**
 * Site footer — brand/contact from public Settings; legal links from SEO.
 * All contact/brand values dynamic via useSiteSettings().
 */

import Image from "next/image";
import Link from "next/link";
import {
  Award,
  Brain,
  Clock,
  Heart,
  Instagram,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  MessageCircle,
  Send,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";

import { InstallPrompt } from "@/components/pwa/install-prompt";
import { Separator } from "@/components/ui/separator";
import { useFooterSeoLinks } from "@/features/cms/seo/hooks/use-seo-by-path";
import { FOOTER_CANDIDATE_PATHS } from "@/features/cms/seo/types";
import { useSiteSettings } from "@/features/cms/settings/hooks/use-site-settings";

const FALLBACK_QUICK = [
  { name: "خانه", href: "/" },
  { name: "برنامه‌ها", href: "/plans" },
  { name: "مربیان", href: "/coaches" },
  { name: "درباره ما", href: "/about" },
  { name: "تماس با ما", href: "/contact" },
] as const;

const FALLBACK_LEGAL = [
  { name: "حریم خصوصی", href: "/privacy" },
  { name: "قوانین و مقررات", href: "/terms" },
  { name: "سوالات متداول", href: "/faq" },
] as const;

function labelForPath(
  path: string,
  pageTitle: string | null,
  title: string | null,
) {
  const fromSeo = pageTitle?.trim() || title?.trim();
  if (fromSeo) return fromSeo;
  const map: Record<string, string> = {
    "/about": "درباره ما",
    "/contact": "تماس با ما",
    "/privacy": "حریم خصوصی",
    "/terms": "قوانین و مقررات",
    "/faq": "سوالات متداول",
  };
  return map[path] || path;
}

export default function Footer() {
  const { data: footerSeo } = useFooterSeoLinks(FOOTER_CANDIDATE_PATHS);
  const { contact, brand } = useSiteSettings();

  const seoLinks =
    footerSeo?.map((s) => ({
      name: labelForPath(s.pagePath, s.pageTitle, s.title),
      href: s.pagePath.startsWith("/") ? s.pagePath : `/${s.pagePath}`,
    })) ?? [];

  const legalHrefs = new Set(["/privacy", "/terms", "/faq"]);
  const seoLegal = seoLinks.filter((l) => legalHrefs.has(l.href));
  const seoInfo = seoLinks.filter((l) => !legalHrefs.has(l.href));

  const quickLinks =
    seoInfo.length > 0
      ? [
          { name: "خانه", href: "/" },
          { name: "برنامه‌ها", href: "/plans" },
          { name: "مربیان", href: "/coaches" },
          ...seoInfo,
        ]
      : [...FALLBACK_QUICK];

  const legalLinks = seoLegal.length > 0 ? seoLegal : [...FALLBACK_LEGAL];

  return (
    <footer className="bg-linear-to-b from-gray-900 to-black text-white">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div className="lg:col-span-1">
            <div className="mb-6 flex items-center gap-3">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white">
                <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl" />
                <Image
                  src="/images/logo-light.jpg"
                  alt={`لوگوی ${brand.brandName}`}
                  width={80}
                  height={80}
                  className="rounded-full object-contain"
                />
              </div>
              <div>
                <h2 className="bg-linear-to-r from-primary to-primary/70 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
                  {brand.brandName}
                </h2>
                <p className="text-sm text-gray-400">{brand.tagline}</p>
              </div>
            </div>
            <p className="mb-6 leading-relaxed text-gray-300">
              {brand.description}
            </p>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-300">
                نصب اپلیکیشن
              </p>
              <p className="text-xs leading-relaxed text-gray-400">
                {brand.brandName} را روی صفحه اصلی گوشی اضافه کن تا سریع‌تر به
                تمرین و برنامه دسترسی داشته باشی.
              </p>
              <InstallPrompt variant="footer" />
            </div>
          </div>

          <div>
            <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
              <TrendingUp className="h-5 w-5 text-primary" aria-hidden />
              دسترسی سریع
            </h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={`${link.href}-${link.name}`}>
                  <Link
                    href={link.href}
                    className="group flex items-center gap-2 text-gray-300 transition-colors hover:text-primary"
                  >
                    <div className="h-1 w-1 rounded-full bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
              <Award className="h-5 w-5 text-primary" aria-hidden />
              چرا {brand.brandName}
            </h3>
            <ul className="space-y-4">
              {[
                {
                  icon: <Brain className="h-4 w-4 text-primary" aria-hidden />,
                  text: "برنامه شخصی تمرین و تغذیه",
                },
                {
                  icon: <Shield className="h-4 w-4 text-primary" aria-hidden />,
                  text: "پیگیری روزانه پیشرفت",
                },
                {
                  icon: <Users className="h-4 w-4 text-primary" aria-hidden />,
                  text: "همراهی مربی و جامعه ورزشی",
                },
                {
                  icon: <Clock className="h-4 w-4 text-primary" aria-hidden />,
                  text: "پشتیبانی پاسخ‌گو",
                },
                {
                  icon: <Heart className="h-4 w-4 text-primary" aria-hidden />,
                  text: "تمرکز بر سلامت پایدار",
                },
              ].map((feature) => (
                <li key={feature.text} className="flex items-start gap-3">
                  <div className="mt-1">{feature.icon}</div>
                  <span className="text-sm text-gray-300">{feature.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
              <MessageSquare className="h-5 w-5 text-primary" aria-hidden />
              ارتباط با ما
            </h3>
            <div className="space-y-3">
              {contact.phoneHref ? (
                <a
                  href={contact.phoneHref}
                  className="flex items-center gap-3 text-gray-300 transition-colors hover:text-primary"
                >
                  <Phone
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="text-sm" dir="ltr">
                    {contact.phone}
                  </span>
                </a>
              ) : (
                <div className="flex items-center gap-3">
                  <Phone
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="text-sm text-gray-300" dir="ltr">
                    {contact.phone}
                  </span>
                </div>
              )}
              {contact.emailHref ? (
                <a
                  href={contact.emailHref}
                  className="flex items-center gap-3 text-gray-300 transition-colors hover:text-primary"
                >
                  <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="text-sm" dir="ltr">
                    {contact.email}
                  </span>
                </a>
              ) : null}
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span className="text-sm text-gray-300">{contact.address}</span>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8 bg-gray-800" />

        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-4">
            <p className="text-sm text-gray-400">ما را دنبال کنید:</p>
            <div className="flex items-center gap-2">
              {contact.instagramHref ? (
                <a
                  href={contact.instagramHref}
                  aria-label={`اینستاگرام ${brand.brandName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-gray-800 p-2 transition-colors duration-200 hover:bg-primary"
                >
                  <Instagram className="h-5 w-5" />
                </a>
              ) : null}
              {contact.telegramHref ? (
                <a
                  href={contact.telegramHref}
                  aria-label={`تلگرام ${brand.brandName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-gray-800 p-2 transition-colors duration-200 hover:bg-primary"
                >
                  <Send className="h-5 w-5" />
                </a>
              ) : null}
              {contact.whatsappHref ? (
                <a
                  href={contact.whatsappHref}
                  aria-label={`واتساپ ${brand.brandName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-gray-800 p-2 transition-colors duration-200 hover:bg-primary"
                >
                  <MessageCircle className="h-5 w-5" />
                </a>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 text-sm text-gray-400 md:flex-row md:gap-6">
            <div className="flex items-center gap-1">
              <span>© {new Date().getFullYear()}</span>
              <span className="font-semibold text-primary">
                {brand.copyrightName}
              </span>
              <span>همه حقوق محفوظ است.</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {legalLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="transition-colors hover:text-primary"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
