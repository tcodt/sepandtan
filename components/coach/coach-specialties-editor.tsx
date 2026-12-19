/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * D2 — Coach specialties
 * Catalog loads on mount (admin-created specialties visible without typing)
 */

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, Tags, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMySpecialties,
  useSpecialtyCatalog,
  useSpecialtySelector,
  useUpdateMySpecialties,
} from "@/features/coaches/specialty-hooks";
import type { SpecialtyItem } from "@/features/coaches/specialty-api";
import { cn } from "@/lib/utils";

export function CoachSpecialtiesEditor() {
  const myQ = useMySpecialties(true);
  const catalogQ = useSpecialtyCatalog(true);
  const saveMut = useUpdateMySpecialties();

  const [selected, setSelected] = useState<SpecialtyItem[]>([]);
  const [query, setQuery] = useState("");
  const searchQ = useSpecialtySelector(query, query.trim().length >= 1);

  useEffect(() => {
    if (myQ.data) setSelected(myQ.data);
  }, [myQ.data]);

  const selectedIds = useMemo(
    () => new Set(selected.map((s) => s.id)),
    [selected],
  );

  const dirty = useMemo(() => {
    const a = (myQ.data ?? [])
      .map((s) => s.id)
      .sort()
      .join(",");
    const b = selected
      .map((s) => s.id)
      .sort()
      .join(",");
    return a !== b;
  }, [myQ.data, selected]);

  const pool = useMemo(() => {
    const source =
      query.trim().length >= 1 ? (searchQ.data ?? []) : (catalogQ.data ?? []);
    return source.filter((s) => !selectedIds.has(s.id));
  }, [query, searchQ.data, catalogQ.data, selectedIds]);

  const listLoading =
    query.trim().length >= 1 ? searchQ.isLoading : catalogQ.isLoading;

  const add = (item: SpecialtyItem) => {
    if (selectedIds.has(item.id)) return;
    setSelected((prev) => [...prev, item]);
  };

  const remove = (id: string) => {
    setSelected((prev) => prev.filter((s) => s.id !== id));
  };

  const onSave = () => {
    saveMut.mutate(selected.map((s) => s.id));
  };

  if (myQ.isLoading) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  if (myQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="space-y-2 py-8 text-center">
          <p className="text-sm text-destructive">دریافت تخصص‌ها ناموفق بود</p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            onClick={() => void myQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Tags className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold">تخصص‌ها</h2>
            <p className="text-[11px] text-muted-foreground">
              از فهرست تخصص‌های سامانه انتخاب کنید
            </p>
          </div>
        </div>

        <div className="flex min-h-10 flex-wrap gap-1.5">
          {selected.length === 0 ? (
            <p className="py-1 text-xs text-muted-foreground">
              هنوز تخصصی انتخاب نشده است
            </p>
          ) : (
            selected.map((s) => (
              <Badge
                key={s.id}
                variant="secondary"
                className="h-8 gap-1 rounded-full pe-1 ps-2.5 text-xs"
              >
                {s.title}
                <button
                  type="button"
                  className="rounded-full p-0.5 hover:bg-muted"
                  aria-label={`حذف ${s.title}`}
                  onClick={() => remove(s.id)}
                >
                  <X className="size-3.5" />
                </button>
              </Badge>
            ))
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute inset-e-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-11 rounded-xl pe-10"
            placeholder="جستجوی تخصص…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border/60 p-1.5">
          {listLoading ? (
            <li className="flex justify-center py-6">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </li>
          ) : pool.length === 0 ? (
            <li className="py-6 text-center text-xs text-muted-foreground">
              {catalogQ.isError
                ? "دریافت فهرست تخصص‌ها ناموفق بود"
                : "تخصصی برای انتخاب موجود نیست"}
            </li>
          ) : (
            pool.slice(0, 30).map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-sm",
                    "hover:bg-accent",
                  )}
                  onClick={() => add(s)}
                >
                  <span className="truncate">{s.title}</span>
                  <Plus className="size-3.5 shrink-0 text-primary" />
                </button>
              </li>
            ))
          )}
        </ul>

        {catalogQ.isError ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full rounded-xl"
            onClick={() => void catalogQ.refetch()}
          >
            تلاش دوباره برای فهرست تخصص‌ها
          </Button>
        ) : null}

        <Button
          type="button"
          className="h-11 w-full rounded-xl font-semibold"
          disabled={!dirty || saveMut.isPending}
          onClick={onSave}
        >
          {saveMut.isPending ? (
            <Loader2 className="me-2 size-4 animate-spin" />
          ) : null}
          ذخیره تخصص‌ها
        </Button>
      </CardContent>
    </Card>
  );
}
