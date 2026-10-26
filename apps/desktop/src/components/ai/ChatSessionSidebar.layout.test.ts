// ChatSessionSidebar layout-contract tests (owner defect 2026-10-26).
//
// The defect: the sidebar had NO stylesheet, so as a flex child of .aie-body
// it sized to its content — and a long unbroken session title (derived from
// the first message) inflated the panel until the thread column collapsed to
// a sliver. Clicking "Chats" (which unmounts the panel) "fixed" it.
//
// jsdom cannot measure real layout, so these tests assert the CONTRACT in
// the stylesheet itself: fixed flex-basis on the panel, min-width: 0 on the
// rows, and ellipsis truncation on every text node that carries session
// content. If someone removes a defensive rule, these fail.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "ChatSessionSidebar.css"), "utf8");

describe("ChatSessionSidebar layout contract", () => {
  it("pins the panel to a fixed flex-basis (content cannot inflate it)", () => {
    const rule = css.match(/\.chat-session-sidebar \{([^}]*)\}/);
    expect(rule, "sidebar rule exists").toBeTruthy();
    expect(rule![1]).toMatch(/flex:\s*0\s+0\s+\d+px/);
    expect(rule![1]).toMatch(/min-width:\s*0/);
    expect(rule![1]).toMatch(/overflow:\s*hidden/);
  });

  it("truncates session titles and previews (ellipsis, never wrap-expand)", () => {
    // The two share one rule (same truncation contract by construction).
    const rule = css.match(/\.session-title,\s*\.session-preview \{([^}]*)\}/);
    expect(rule, "shared title/preview rule exists").toBeTruthy();
    expect(rule![1]).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule![1]).toMatch(/overflow:\s*hidden/);
    expect(rule![1]).toMatch(/white-space:\s*nowrap/);
  });

  it("gives session rows min-width: 0 so children may shrink, never expand", () => {
    const rule = css.match(/\.session-item-main \{([^}]*)\}/);
    expect(rule, "session-item-main rule exists").toBeTruthy();
    expect(rule![1]).toMatch(/min-width:\s*0/);
  });

  it("the stylesheet is imported by the component (not orphaned)", () => {
    const tsx = readFileSync(join(__dirname, "ChatSessionSidebar.tsx"), "utf8");
    expect(tsx).toContain('import "./ChatSessionSidebar.css"');
  });
});
