/**
 * Minimal markdown-ish renderer for SEO `content` field.
 * Supports: ## / ### headings, - lists, paragraphs.
 * Styled for SepandTan legal/CMS pages.
 */

import { Fragment } from "react";

type Block =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (!para.length) return;
    const text = para.join(" ").trim();
    if (text) blocks.push({ type: "p", text });
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    blocks.push({ type: "ul", items: [...list] });
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }
    if (trimmed.startsWith("### ")) {
      flushPara();
      flushList();
      blocks.push({ type: "h3", text: trimmed.slice(4).trim() });
      continue;
    }
    if (trimmed.startsWith("## ")) {
      flushPara();
      flushList();
      blocks.push({ type: "h2", text: trimmed.slice(3).trim() });
      continue;
    }
    if (trimmed.startsWith("- ")) {
      flushPara();
      list.push(trimmed.slice(2).trim());
      continue;
    }
    flushList();
    para.push(trimmed);
  }
  flushPara();
  flushList();
  return blocks;
}

type Section = {
  title: string | null;
  body: Block[];
};

/** Group content under ## headings for card layout */
export function groupIntoSections(source: string): Section[] {
  const blocks = parseBlocks(source);
  const sections: Section[] = [];
  let current: Section = { title: null, body: [] };

  for (const b of blocks) {
    if (b.type === "h2") {
      if (current.title || current.body.length) sections.push(current);
      current = { title: b.text, body: [] };
      continue;
    }
    current.body.push(b);
  }
  if (current.title || current.body.length) sections.push(current);
  return sections;
}

function BodyBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3 text-sm leading-7 sm:text-[15px]">
      {blocks.map((b, i) => {
        if (b.type === "h3") {
          return (
            <h3
              key={i}
              className="pt-1 text-sm font-semibold text-foreground sm:text-base"
            >
              {b.text}
            </h3>
          );
        }
        if (b.type === "ul") {
          return (
            <ul key={i} className="space-y-2 ps-1">
              {b.items.map((item, j) => (
                <li key={j} className="flex gap-2.5 text-muted-foreground">
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                    aria-hidden
                  />
                  <span className="text-foreground/90">{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (b.type === "h2") {
          return (
            <h2 key={i} className="text-base font-bold text-foreground">
              {b.text}
            </h2>
          );
        }
        return (
          <p key={i} className="text-muted-foreground">
            {b.text}
          </p>
        );
      })}
    </div>
  );
}

export function SimpleRichText({ content }: { content: string }) {
  const sections = groupIntoSections(content);
  if (!sections.length) return null;

  const hasCards = sections.some((s) => s.title);

  if (!hasCards) {
    return <BodyBlocks blocks={sections.flatMap((s) => s.body)} />;
  }

  return (
    <div className="space-y-4">
      {sections.map((section, i) => {
        if (!section.title) {
          return (
            <div
              key={i}
              className="rounded-3xl border border-border/60 bg-card/60 px-5 py-5 shadow-sm"
            >
              <BodyBlocks blocks={section.body} />
            </div>
          );
        }
        return (
          <section
            key={i}
            className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/80 p-5 shadow-sm transition-shadow hover:border-primary/25 hover:shadow-md sm:p-6"
          >
            <div
              className="pointer-events-none absolute -inset-e-10 -top-10 size-28 rounded-full bg-primary/10 blur-2xl opacity-70 transition-opacity group-hover:opacity-100"
              aria-hidden
            />
            <h2 className="relative text-base font-bold tracking-tight text-foreground sm:text-lg">
              {section.title}
            </h2>
            <div className="relative mt-3">
              <BodyBlocks blocks={section.body} />
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function parseFaqFromMarkdown(
  content: string,
): { q: string; a: string }[] {
  const blocks = parseBlocks(content);
  const out: { q: string; a: string }[] = [];
  let currentQ: string | null = null;
  let buf: string[] = [];

  const flush = () => {
    if (!currentQ) return;
    const a = buf.join("\n").trim();
    if (a) out.push({ q: currentQ, a });
    currentQ = null;
    buf = [];
  };

  for (const b of blocks) {
    if (b.type === "h2" || b.type === "h3") {
      flush();
      currentQ = b.text;
      continue;
    }
    if (b.type === "p") buf.push(b.text);
    if (b.type === "ul") buf.push(b.items.map((x) => `• ${x}`).join("\n"));
  }
  flush();
  return out;
}

export function FaqMarkdownBody({ text }: { text: string }) {
  return (
    <Fragment>
      {text.split("\n").map((line, i) =>
        line.trim() ? (
          <p key={i} className="text-sm leading-relaxed text-muted-foreground">
            {line}
          </p>
        ) : null,
      )}
    </Fragment>
  );
}
