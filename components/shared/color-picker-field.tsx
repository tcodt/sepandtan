"use client";

/**
 * Custom ColorPicker — NO native type=color
 * Presets + H / S / L sliders → HEX for API
 */

import { useMemo } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const PRESETS = [
  "#ffffff",
  "#0f172a",
  "#111827",
  "#ff5722",
  "#ea580c",
  "#16a34a",
  "#2563eb",
  "#7c3aed",
  "#e11d48",
  "#f59e0b",
  "#06b6d4",
  "#84cc16",
] as const;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const h = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(h) && !/^[0-9a-fA-F]{3}$/.test(h)) return null;
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** RGB 0–255 → HSL h 0–360, s/l 0–100 */
function rgbToHsl(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(
  h: number,
  s: number,
  l: number,
): { r: number; g: number; b: number } {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  if (ss === 0) {
    const v = Math.round(ll * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const hk = hh / 360;
  return {
    r: Math.round(hue2rgb(p, q, hk + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hk) * 255),
    b: Math.round(hue2rgb(p, q, hk - 1 / 3) * 255),
  };
}

function normalizeHex(value: string | undefined | null, fallback: string) {
  const v = (value ?? "").trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(v)) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

type Props = {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  className?: string;
};

export function ColorPickerField({
  label,
  value,
  onChange,
  disabled,
  className,
}: Props) {
  const hex = normalizeHex(value, "#000000");
  const hsl = useMemo(() => {
    const rgb = hexToRgb(hex);
    if (!rgb) return { h: 0, s: 0, l: 0 };
    return rgbToHsl(rgb.r, rgb.g, rgb.b);
  }, [hex]);

  const setHsl = (next: Partial<{ h: number; s: number; l: number }>) => {
    const h = next.h ?? hsl.h;
    const s = next.s ?? hsl.s;
    const l = next.l ?? hsl.l;
    const { r, g, b } = hslToRgb(h, s, l);
    onChange(rgbToHex(r, g, b));
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>

      <div className="flex items-center gap-3">
        <span
          className="size-11 shrink-0 rounded-xl border border-border/60 shadow-inner"
          style={{ backgroundColor: hex }}
          aria-hidden
        />
        <div
          className="flex h-11 flex-1 items-center rounded-xl border border-border/60 bg-muted/20 px-3 font-mono text-xs"
          dir="ltr"
        >
          {hex}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((c) => (
          <button
            key={c}
            type="button"
            disabled={disabled}
            onClick={() => onChange(c)}
            className={cn(
              "size-7 rounded-md border border-border/50 shadow-sm",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:opacity-50",
              hex === c &&
                "ring-2 ring-primary ring-offset-1 ring-offset-background",
            )}
            style={{ backgroundColor: c }}
            aria-label={`رنگ ${c}`}
            title={c}
          />
        ))}
      </div>

      <div className="space-y-2 rounded-xl border border-border/50 bg-muted/10 p-3">
        <SliderRow
          label="فام"
          min={0}
          max={360}
          value={hsl.h}
          disabled={disabled}
          onChange={(h) => setHsl({ h })}
          trackStyle={{
            background:
              "linear-gradient(to left, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
          }}
        />
        <SliderRow
          label="اشباع"
          min={0}
          max={100}
          value={hsl.s}
          disabled={disabled}
          onChange={(s) => setHsl({ s })}
        />
        <SliderRow
          label="روشنایی"
          min={0}
          max={100}
          value={hsl.l}
          disabled={disabled}
          onChange={(l) => setHsl({ l })}
        />
      </div>
    </div>
  );
}

function SliderRow({
  label,
  min,
  max,
  value,
  onChange,
  disabled,
  trackStyle,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  trackStyle?: { background?: string };
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{label}</span>
        <span className="tabular-nums" dir="ltr">
          {value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary disabled:opacity-50"
        style={trackStyle}
        aria-label={label}
      />
    </div>
  );
}
