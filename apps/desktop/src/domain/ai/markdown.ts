// Tiny, dependency-free markdown-*ish* renderer for model replies.
//
// Security model: the input is ALWAYS escaped before any markup is applied.
// `escapeHtml` runs on every piece of model text first; the renderer then only
// wraps that already-escaped text in a fixed whitelist of tags it controls
// (`p`, `h2`–`h4`, `pre`/`code`, `ul`/`ol`/`li`, `strong`). Raw HTML from the
// model can never reach the DOM, so the component may safely mount the result
// via `dangerouslySetInnerHTML` — the string it contains is not raw model text.
//
// Supported subset (intentionally small): paragraphs, `#`/`##`/`###` headings,
// fenced code blocks, inline code, bullet/numbered lists, and `**bold**`.

/** Escape every HTML-significant character. Safe for text nodes and attributes. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Inline markup applied to ALREADY-ESCAPED text only (see module doc). */
function inlineMarkup(escaped: string): string {
  return escaped
    .replace(/`([^`\n]+)`/g, (_match, code: string) => `<code>${code}</code>`)
    .replace(/\*\*([^*\n]+)\*\*/g, (_match, bold: string) => `<strong>${bold}</strong>`);
}

const FENCE_RE = /^\s*```/;
const HEADER_RE = /^(#{1,3})\s+(.*)$/;
const BULLET_RE = /^\s*[-*]\s+\S/;
const NUMBERED_RE = /^\s*\d+[.)]\s+\S/;

function isBlockStart(line: string): boolean {
  return FENCE_RE.test(line) || HEADER_RE.test(line) || BULLET_RE.test(line) || NUMBERED_RE.test(line);
}

/** Render a subset of markdown to an HTML string whose text is fully escaped. */
export function renderMarkdownSafe(text: string): string {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block: ```lang ... ``` (or bare ```).
    if (FENCE_RE.test(line)) {
      const lang = line.replace(/^\s*```/, "").trim();
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_RE.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1; // skip the closing fence
      const attr = lang ? ` data-lang="${escapeHtml(lang)}"` : "";
      out.push(`<pre><code${attr}>${escapeHtml(body.join("\n"))}</code></pre>`);
      continue;
    }

    // Headings: `#` → h2, `##` → h3, `###` → h4 (h1 belongs to the screen).
    const header = line.match(HEADER_RE);
    if (header) {
      const level = Math.min(header[1].length + 1, 4);
      out.push(`<h${level}>${inlineMarkup(escapeHtml(header[2].trim()))}</h${level}>`);
      i += 1;
      continue;
    }

    // Bullet / numbered list (contiguous lines).
    if (BULLET_RE.test(line) || NUMBERED_RE.test(line)) {
      const numbered = NUMBERED_RE.test(line);
      const itemRe = numbered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*]\s+(.*)$/;
      const items: string[] = [];
      while (i < lines.length && itemRe.test(lines[i])) {
        const match = lines[i].match(itemRe);
        if (match) items.push(`<li>${inlineMarkup(escapeHtml(match[1].trim()))}</li>`);
        i += 1;
      }
      out.push(`<${numbered ? "ol" : "ul"}>${items.join("")}</${numbered ? "ol" : "ul"}>`);
      continue;
    }

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Paragraph: consecutive non-block, non-blank lines.
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines[i])) {
      paragraph.push(lines[i]);
      i += 1;
    }
    out.push(`<p>${inlineMarkup(escapeHtml(paragraph.join("\n")))}</p>`);
  }

  return out.join("\n");
}
