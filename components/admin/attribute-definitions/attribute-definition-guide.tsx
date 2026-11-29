"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Tags,
  Filter,
  Layers,
  Lightbulb,
  ArrowLeft,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/* -------------------------------------------------------------------------- */
/* Guide                                                                      */
/* -------------------------------------------------------------------------- */

export function AttributeDefinitionGuide() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-primary/15 bg-primary/3 shadow-none">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                تعریف ویژگی چیست؟
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                ویژگی‌ها مشخصه‌های قابل تنظیم محصول هستند — مثل «سایز»، «جنس
                پارچه» یا «رنگ». با تعریف آن‌ها اینجا، هنگام ساخت محصول برای هر
                تنوع (variant) مقداردهی می‌شوند و به عنوان فیلتر در فروشگاه
                نمایش داده می‌شوند.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 gap-1 text-xs"
            aria-expanded={open}
            aria-controls="attribute-guide-details"
          >
            {open ? (
              <>
                کمتر
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                بیشتر
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>

        {open && (
          <div
            id="attribute-guide-details"
            className="mt-4 space-y-4 border-t border-border/60 pt-4"
          >
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Tags className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                مثالی از کاربرد
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                فرض کنید ویژگی «سایز» را با کلید{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                  size
                </code>{" "}
                و برچسب «سایز» تعریف کرده‌اید. حالا وقتی محصولی مثل «تی‌شرت» را
                با تنوع‌های S، M و L می‌سازید، هر تنوع یک مقدار برای «سایز»
                می‌گیرد و در فروشگاه به شکل فیلتر «سایز: S / M / L» نمایش داده
                می‌شود.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Filter
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                ارتباط با دسته‌بندی
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                می‌توانید یک ویژگی را به یک یا چند دسته خاص محدود کنید. مثلاً
                «جنس پارچه» فقط برای دسته «پوشاک» منطقی است و نباید در فیلتر
                «لوازم آرایشی» ظاهر شود. اگر هیچ دسته‌ای انتخاب نکنید، ویژگی
                برای همه دسته‌ها در دسترس خواهد بود.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Layers
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                تفاوت کلید و برچسب
              </h3>
              <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                <li className="flex items-start gap-1.5">
                  <span
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-foreground">کلید</strong> — شناسه
                    انگلیسی یکتا که در API استفاده می‌شود. فقط حروف کوچک، عدد و
                    زیرخط. یکتا بودن آن را نمی‌توان تغییر داد بعد از ساخت.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-foreground">برچسب</strong> — متنی که
                    به مشتری نمایش داده می‌شود. می‌توانید هر زمان تغییرش دهید.
                  </span>
                </li>
              </ul>
            </section>

            <div className="flex items-center justify-end pt-1">
              <a
                href="/admin/products"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                رفتن به محصولات برای استفاده
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
