import { describe, expect, it } from "vitest";
import { escapeHtmlText, parseMarkdownBlocks, renderMarkdownBlocks } from "./markdown";

describe("safe markdown renderer", () => {
  it("escapes HTML so model text can never inject markup", () => {
    expect(escapeHtmlText("<script>alert(1)</script>")).toBe("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("parses code fences, headings, lists, quotes, and paragraphs", () => {
    const blocks = parseMarkdownBlocks(
      [
        "## Summary",
        "",
        "A **bracket** with `6 mm` walls.",
        "",
        "```json",
        '{"ok": true}',
        "```",
        "",
        "- first",
        "- second",
        "",
        "> note",
      ].join("\n"),
    );
    expect(blocks[0]).toEqual({ type: "h", level: 2, text: "Summary" });
    expect(blocks[1]).toEqual({ type: "p", text: "A **bracket** with `6 mm` walls." });
    expect(blocks[2]).toEqual({ type: "code", code: '{"ok": true}' });
    expect(blocks[3]).toEqual({ type: "ul", items: ["first", "second"] });
    expect(blocks[4]).toEqual({ type: "quote", text: "note" });
  });

  it("renders code blocks as escaped pre/code (no live HTML)", () => {
    const blocks = parseMarkdownBlocks("```html\n<script>x</script>\n```");
    const rendered = renderMarkdownBlocks(blocks);
    const serialized = JSON.stringify(rendered);
    // The text node inside <code> is escaped, so the raw script tag never exists.
    expect(serialized).not.toContain("<script>x</script>");
    expect(serialized).toContain("&lt;script&gt;");
  });
});
