// indToZf tests — every legacy token in use is mapped, no themed token is
// referenced that the themes don't define.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IND_TO_ZF, applyIndToZf } from "./indToZf";
import { REQUIRED_THEME_TOKENS } from "./theme";

const stylesDir = join(__dirname, "..");

function consumedTokens(): Set<string> {
  const files = ["industrial.css", "styles.css", "shell.css"];
  const consumed = new Set<string>();
  for (const file of files) {
    const css = readFileSync(join(stylesDir, file), "utf8");
    for (const match of css.matchAll(/var\((--ind-[a-z0-9-]+)/g)) {
      consumed.add(match[1]);
    }
  }
  return consumed;
}

describe("indToZf", () => {
  it("maps every --ind-* token any app stylesheet consumes", () => {
    const consumed = consumedTokens();
    const unmapped = Array.from(consumed).filter((name) => !(name in IND_TO_ZF));
    expect(unmapped, `unmapped legacy tokens: ${unmapped.join(", ")}`).toEqual([]);
    // The definitions block in industrial.css also declares tokens with no
    // var() consumer yet (kept for component CSS to adopt); aliases for
    // those are FINE — a dead alias is harmless, an unmapped consumer is a
    // frozen value. So no dead-alias assertion here by design.
  });

  it("never references a themed token outside the theme's vocabulary", () => {
    const themed = new Set(REQUIRED_THEME_TOKENS);
    // The aliases may also use fixed design constants (--zf-radius*, font
    // stacks) that other CSS owns — those are validated by presence in CSS.
    for (const target of Object.values(IND_TO_ZF)) {
      for (const match of target.matchAll(/var\((--zf-[a-z0-9-]+)[,)]/g)) {
        const name = match[1];
        if (name.startsWith("--zf-radius") || name.startsWith("--zf-font")) continue;
        expect(themed.has(name as never), `unknown themed token: ${name}`).toBe(true);
      }
    }
  });

  it("installs aliases at document root, idempotently", () => {
    const root = document.documentElement;
    applyIndToZf(root);
    const first = root.style.getPropertyValue("--ind-accent");
    expect(first).toContain("--zf-accent");
    applyIndToZf(root);
    expect(root.style.getPropertyValue("--ind-accent")).toBe(first);
  });
});
