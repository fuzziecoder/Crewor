import Link from "next/link";
import React from "react";

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

/**
 * Renders inline Markdown (**bold**, *italic*, `code`, [label](url)) strictly as
 * React elements — never uses dangerouslySetInnerHTML, so XSS is impossible.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRe = /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${idx++}`;
    if (match[2] && match[3]) {
      const label = match[2];
      const href = match[3];
      if (isSafeHref(href)) {
        if (href.startsWith("/")) {
          nodes.push(
            <Link
              key={key}
              href={href}
              className="font-medium text-[var(--text-ink)] underline decoration-[var(--accent-mint)] underline-offset-4 hover:opacity-80"
            >
              {label}
            </Link>
          );
        } else {
          nodes.push(
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--text-ink)] underline decoration-[var(--accent-mint)] underline-offset-4 hover:opacity-80"
            >
              {label}
            </a>
          );
        }
      } else {
        nodes.push(label);
      }
    } else if (match[4]) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--text-ink)]">
          {match[4]}
        </strong>
      );
    } else if (match[5]) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[var(--surface-canvas)] px-1.5 py-0.5 font-mono text-[12px]"
        >
          {match[5]}
        </code>
      );
    } else if (match[6]) {
      nodes.push(
        <em key={key} className="italic">
          {match[6]}
        </em>
      );
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Lightweight, XSS-safe Markdown block renderer supporting:
 *   ## H2 headings, ### H3 headings, - bullet lists, 1. numbered lists, > blockquotes, and paragraphs.
 */
export function BlogMarkdown({ blocks }: { blocks: string[] }) {
  const raw = blocks.join("\n\n").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");
  const elements: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = (lines[i] ?? "").trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={`b-${blockKey++}`}
          className="font-display pt-3 text-lg font-semibold text-[var(--text-ink)]"
        >
          {renderInline(line.slice(4), `h3-${blockKey}`)}
        </h3>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      const content = line.startsWith("## ") ? line.slice(3) : line.slice(2);
      elements.push(
        <h2
          key={`b-${blockKey++}`}
          className="font-display pt-4 text-xl font-semibold text-[var(--text-ink)] sm:text-2xl"
        >
          {renderInline(content, `h2-${blockKey}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      elements.push(
        <blockquote
          key={`b-${blockKey++}`}
          className="rounded-r-[14px] border-l-3 border-[var(--accent-mint)] bg-[var(--accent-volt-soft)] px-4 py-3 text-sm italic text-[var(--text-ink)]/90"
        >
          {renderInline(line.slice(2), `q-${blockKey}`)}
        </blockquote>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      const ulKey = blockKey++;
      elements.push(
        <ul key={`b-${ulKey}`} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${ulKey}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      const olKey = blockKey++;
      elements.push(
        <ol key={`b-${olKey}`} className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${olKey}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Collect contiguous non-empty plain paragraph lines.
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = (lines[i] ?? "").trim();
      if (
        !cur ||
        cur.startsWith("#") ||
        cur.startsWith("> ") ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    const pKey = blockKey++;
    elements.push(
      <p key={`b-${pKey}`} className="text-sm leading-relaxed text-[var(--text-ink)]/90">
        {renderInline(paraLines.join(" "), `p-${pKey}`)}
      </p>
    );
  }

  return <div className="space-y-4">{elements}</div>;
}
