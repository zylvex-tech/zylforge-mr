import { describe, expect, it } from "vitest";
import { escapeHtml, renderMarkdownSafe } from "./markdown";

describe("escapeHtml", () => {
  it("escapes every HTML-significant character", () => {
    expect(escapeHtml(`<script>alert("x") & 'y'</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;",
    );
  });
});

describe("renderMarkdownSafe", () => {
  it("never passes raw HTML through", () => {
    const html = renderMarkdownSafe('<img src=x onerror="alert(1)"> <b>bold</b>');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;img");
    expect(html).toContain("&lt;b&gt;");
  });

  it("renders paragraphs separated by blank lines", () => {
    expect(renderMarkdownSafe("first para\n\nsecond para")).toBe(
      "<p>first para</p>\n<p>second para</p>",
    );
  });

  it("renders fenced code blocks with a language hint and escaped body", () => {
    const html = renderMarkdownSafe("```ts\nconst x = 1 < 2;\n```");
    expect(html).toContain('<pre><code data-lang="ts">const x = 1 &lt; 2;</code></pre>');
  });

  it("renders bullet and numbered lists", () => {
    expect(renderMarkdownSafe("- one\n- two")).toBe("<ul><li>one</li><li>two</li></ul>");
    expect(renderMarkdownSafe("1. first\n2. second")).toBe("<ol><li>first</li><li>second</li></ol>");
  });

  it("renders headings with h2-h4 only", () => {
    expect(renderMarkdownSafe("# Title")).toBe("<h2>Title</h2>");
    expect(renderMarkdownSafe("## Sub")).toBe("<h3>Sub</h3>");
    expect(renderMarkdownSafe("### Mini")).toBe("<h4>Mini</h4>");
  });

  it("renders inline code and bold on escaped text", () => {
    const html = renderMarkdownSafe("use `x < 1` and **keep it**");
    expect(html).toContain("<code>x &lt; 1</code>");
    expect(html).toContain("<strong>keep it</strong>");
  });

  it("handles empty input", () => {
    expect(renderMarkdownSafe("")).toBe("");
    expect(renderMarkdownSafe("   \n  ")).toBe("");
  });
});
