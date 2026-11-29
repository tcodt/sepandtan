"use client";

import { Pencil, Trash2, Layers, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AttributeDefinition } from "@/features/admin/attribute-definitions/types";
import { cn } from "@/lib/utils";

type Props = {
  items: AttributeDefinition[];
  onEdit: (item: AttributeDefinition) => void;
  onDelete: (item: AttributeDefinition) => void;
};

export function AttributeDefinitionList({ items, onEdit, onDelete }: Props) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <Card
          key={item.id}
          className={cn(
            "border-border/60 transition-colors duration-150",
            "hover:border-border hover:shadow-sm",
          )}
        >
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-foreground">
                  {item.label}
                </p>
                <code
                  dir="ltr"
                  className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                >
                  {item.key}
                </code>
              </div>

              {item.category.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] text-muted-foreground">
                    دسته‌ها:
                  </span>
                  {item.category.map((c) => (
                    <Badge
                      key={c.id}
                      variant="secondary"
                      className="font-normal text-[10px]"
                    >
                      {c.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  برای همه دسته‌ها در دسترس است
                </p>
              )}
            </div>

            <div className="flex shrink-0 gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => onEdit(item)}
                aria-label={`ویرایش ${item.label}`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onDelete(item)}
                aria-label={`حذف ${item.label}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
