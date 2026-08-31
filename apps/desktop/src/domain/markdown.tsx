// Tiny, SAFE markdown-ish renderer for AI replies. The model's raw text is
// NEVER injected as HTML: everything is escaped first, then a small set of
// structural tokens (code fences, fenced blocks, inline code, headings, lists,
// bold/italic, blockquotes) are converted into React elements. Anything the
// parser does not recognise is rendered as plain escaped text.
import { type ReactNode } from "react";

export function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Render inline emphasis/code within a single escaped line. */
export function renderInline(escapedLine: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Inline code first (backticks), then **bold**, then *italic*.
  const parts = escapedLine.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  parts.forEach((part, index) => {
    const key = `${keyBase}-${index}`;
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      nodes.push(<code key={key}>{part.slice(1, -1)}</code>);
    } else if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      nodes.push(<strong key={key}>{part.slice(2, -2)}</strong>);
    } else if (part.startsWith("*") && part.endsWith("*") && part.length >= 3) {
      nodes.push(<em key={key}>{part.slice(1, -1)}</em>);
    } else if (part) {
      nodes.push(<span key={key}>{part}</span>);
    }
  });
  return nodes;
}

export type MarkdownBlock =
  | { type: "p"; text: string }
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; code: string }
  | { type: "quote"; text: string };

/** Parse escaped-safe blocks. Input is the RAW (unescaped) model text. */
export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```([\w+-]*)\s*$/);
    if (fence) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // consume closing fence (or end)
      blocks.push({ type: "code", code: codeLines.join("\n") });
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: "h", level: Math.min(heading[1].length, 3) as 1 | 2 | 3, text: heading[2] });
      i += 1;
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      blocks.push({ type: "quote", text: quote[1] });
      i += 1;
      continue;
    }
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    blocks.push({ type: "p", text: line });
    i += 1;
  }
  return blocks;
}

/** Render parsed blocks to React. All text was already escaped by callers. */
export function renderMarkdownBlocks(blocks: MarkdownBlock[]): ReactNode[] {
  return blocks.map((block, index) => {
    const key = `md-${index}`;
    switch (block.type) {
      case "h":
        if (block.level === 1) return <h1 key={key}>{renderInline(escapeHtmlText(block.text), key)}</h1>;
        if (block.level === 2) return <h2 key={key}>{renderInline(escapeHtmlText(block.text), key)}</h2>;
        return <h3 key={key}>{renderInline(escapeHtmlText(block.text), key)}</h3>;
      case "code":
        return (
          <pre key={key}>
            <code>{escapeHtmlText(block.code)}</code>
          </pre>
        );
      case "ul":
        return (
          <ul key={key}>
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-${itemIndex}`}>{renderInline(escapeHtmlText(item), `${key}-${itemIndex}`)}</li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol key={key}>
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-${itemIndex}`}>{renderInline(escapeHtmlText(item), `${key}-${itemIndex}`)}</li>
            ))}
          </ol>
        );
      case "quote":
        return <blockquote key={key}>{renderInline(escapeHtmlText(block.text), key)}</blockquote>;
      case "p":
        return <p key={key}>{renderInline(escapeHtmlText(block.text), key)}</p>;
    }
  });
}

/** One-call safe renderer: raw model text → React nodes. */
export function renderMarkdown(raw: string): ReactNode {
  return <div className="ai-markdown">{renderMarkdownBlocks(parseMarkdownBlocks(raw))}</div>;
}
