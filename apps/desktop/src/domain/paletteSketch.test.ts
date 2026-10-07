import { describe, expect, it } from "vitest";
import { PALETTE_COMMANDS, PRODUCT_COMMANDS, commandsForMenu } from "./productRegistry";
import { PALETTE_COMMANDS as PALETTE_SOURCE, filterCommands } from "../components/CommandPalette";

/**
 * OWNER RETEST #4 regression guard: the Sketch destination must survive the
 * ENTIRE discovery pipeline — registry → Go menu → palette source → search —
 * in every state.
 */
describe("sketch navigation discovery pipeline", () => {
  it("registry contains the canonical Sketch command", () => {
    const cmd = PRODUCT_COMMANDS.find((c) => c.id === "go.sketch");
    expect(cmd).toBeTruthy();
    expect(cmd!.status).toBe("LIVE");
    expect(cmd!.placement).toBe("Go");
  });

  it("Go menu exposes it", () => {
    const go = commandsForMenu("Go").map((c) => c.id);
    expect(go).toContain("go.sketch");
  });

  it("palette source includes it and search finds 'ske'", () => {
    const inSource = PALETTE_SOURCE.find((c) => c.to === "/app/engineering/sketch");
    expect(inSource, "palette source must include the sketch route").toBeTruthy();
    const hits = filterCommands(
      PALETTE_SOURCE.map((c) => ({ label: c.label, to: String(c.to) })),
      "ske",
    ).map((c) => c.label);
    expect(hits).toContain("Go to Sketch");
  });

  it("palette component source (Go/Help navigate subset) still includes it", () => {
    const paletteCommands = PALETTE_COMMANDS.filter(
      (c) => c.action?.kind === "navigate",
    ).map((c) => ({
      label: c.label,
      to: c.action?.kind === "navigate" ? c.action.to : "",
    }));
    const hits = filterCommands(paletteCommands, "ske").map((c) => c.label);
    expect(hits).toContain("Go to Sketch");
  });
});
