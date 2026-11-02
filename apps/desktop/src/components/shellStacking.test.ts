import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * OWNER-GATE FAILURE 2 regression guard (2026-10-06): menus must always paint
 * above routed workspace content.
 *
 * Architecture: `.shell-header` carries `backdrop-filter`, which makes it a
 * STACKING CONTEXT with implicit z:0. Any positive z-index inside the routed
 * content (`.shell-content` is not a stacking context, so positioned
 * descendants escalate to the root) then paints ABOVE the entire header —
 * including its menu dropdowns, whose own z-index values are trapped inside
 * the header's context. The sketch sticky control surface (z-index 10) did
 * exactly that, covering menu items.
 *
 * The contract: the header's stacking context must be explicitly pinned above
 * routed content. This test reads the actual stylesheet so a regression in
 * the CSS (removing the z-index, or lowering it below a future content layer)
 * fails loudly instead of resurfacing as "menus behind the viewport".
 */

const css = readFileSync(
  resolve(__dirname, "../../src/styles.css"),
  "utf8",
);

function headerBlock(): string {
  const start = css.indexOf(".shell-header {");
  // .shell-header must exist in styles.css
  expect(start).toBeGreaterThan(-1);
  const end = css.indexOf("}", start);
  return css.slice(start, end);
}

describe("shell stacking contract — menus above routed content", () => {
  it("pins .shell-header above routed content (position + z-index)", () => {
    const block = headerBlock();
    expect(block).toMatch(/position:\s*relative/);
    const z = /z-index:\s*(\d+)/.exec(block);
    expect(z, ".shell-header must declare an explicit z-index").toBeTruthy();
    expect(Number(z![1])).toBeGreaterThanOrEqual(50);
  });

  it("keeps the header above every z-index used by routed content layers", () => {
    // The known routed-content stacking surfaces and their z-indexes.
    const headerZ = Number(/z-index:\s*(\d+)/.exec(headerBlock())![1]);
    // The sketch sticky control surface (inline in SketchCanvas.tsx).
    const canvas = readFileSync(
      resolve(__dirname, "./engineering/SketchCanvas.tsx"),
      "utf8",
    );
    const sticky = /position:\s*"sticky"[\s\S]{0,200}?zIndex:\s*(\d+)/.exec(canvas);
    expect(sticky, "the sketch sticky surface keeps its z-index").toBeTruthy();
    expect(headerZ).toBeGreaterThan(Number(sticky![1]));
  });

  it("keeps the fixed AI sidebar below the header", () => {
    const headerZ = Number(/z-index:\s*(\d+)/.exec(headerBlock())![1]);
    const shellCss = readFileSync(resolve(__dirname, "../../src/shell.css"), "utf8");
    const sidebar = /z-index:\s*(\d+)/.exec(shellCss);
    expect(sidebar, "the AI sidebar declares a z-index").toBeTruthy();
    expect(headerZ).toBeGreaterThan(Number(sidebar![1]));
  });

  // Load-flake guard: this suite ran beside a full cargo build and the 5 s
  // default timed out on file reads. The contract is the CSS itself.
  it("gives menu dropdowns / palette / notifications their own compositing layer (canvas-overpaint guard)", { timeout: 20000 }, () => {
    // OWNER RETEST #4: the WebGL viewport canvas painted OVER the middle band
    // of the Go dropdown and the palette results (items rendered but
    // invisible). Overlays that overlap the hardware canvas must carry their
    // own compositing layer (translateZ(0)) so the compositor draws them
    // above it.
    const industrial = readFileSync(resolve(__dirname, "../../src/industrial.css"), "utf8");
    const shell = readFileSync(resolve(__dirname, "../../src/shell.css"), "utf8");
    const block = (css: string, selector: string): string => {
      // Anchor at line start: another selector may CONTAIN this substring
      // (e.g. `.menu:hover .menu-dropdown {`).
      const start = css.indexOf(`\n${selector} {`);
      // selector must exist in the stylesheet
      expect(start).toBeGreaterThan(-1);
      return css.slice(start, css.indexOf("}", start));
    };
    for (const [css, selector] of [
      [industrial, ".menu-dropdown"],
      [industrial, ".notifications-popover"],
      [shell, ".command-palette-modal"],
    ] as Array<[string, string]>) {
      // each overlay must be promoted to its own compositing layer
      expect(block(css, selector)).toMatch(/transform:\s*translateZ\(0\)/);
    }
  });

  it("resets the Go dropdown scroll on open (no items hidden behind the fold)", () => {
    // OWNER RETEST #4: the dropdown is a scroll container; a retained offset
    // opened it past Workspace…Sketch. The ref callback must reset it.
    const menu = readFileSync(resolve(__dirname, "./ApplicationMenu.tsx"), "utf8");
    expect(menu).toMatch(/ref=\{\(el\) => \{[\s\S]*?scrollTop = 0/);
  });
});
