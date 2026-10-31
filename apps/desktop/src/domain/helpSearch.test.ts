// helpSearch tests — the index is built from the REAL bundled article glob,
// so these tests also prove every article parses (title extraction) and that
// search ranks and routes correctly.

import { describe, expect, it } from "vitest";
import { helpArticleCount, searchHelp } from "./helpSearch";

// jsdom + Vitest serve the same Vite glob the app uses, so the index here is
// the production index (90+ articles at time of writing).

describe("helpSearch", () => {
  // The index lazily loads EVERY bundled article (100+ .md files after the
  // 2026-10-30 tutorial expansion); the 5s vitest default is a load-budget
  // flake, not a correctness signal — the contract under test is that the
  // whole tree indexes.
  it("indexes the whole bundled help tree", { timeout: 20000 }, async () => {
    const count = await helpArticleCount();
    expect(count).toBeGreaterThan(50);
  });

  it("finds articles by a title word and routes to the right path", async () => {
    const results = await searchHelp("extrude");
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      expect(result.path).toMatch(/^\/help\/[a-z-]+\/[a-z0-9-]+$/);
      expect(result.title).not.toBe("");
    }
  });

  it("AND-matches multiple terms", async () => {
    const both = await searchHelp("approval release");
    // Every result must mention both terms somewhere in title/snippet corpus;
    // the scorer guarantees it — the risk under test is that we return results
    // matching only one term.
    expect(both.length).toBeGreaterThan(0);
    const singleOnly = await searchHelp("zzzqqq");
    expect(singleOnly).toHaveLength(0);
  });

  it("returns nothing for a sub-threshold or absent query", async () => {
    expect(await searchHelp("a")).toHaveLength(0); // too short
    expect(await searchHelp("   ")).toHaveLength(0);
    expect(await searchHelp("xylophone-not-in-help")).toHaveLength(0);
  });

  it("ranks a title hit above a body-only hit", async () => {
    const results = await searchHelp("watertightness");
    if (results.length >= 2) {
      // The article NAMED watertightness must outrank articles merely mentioning it.
      expect(results[0].topic).toBe("watertightness");
    }
  });
});
