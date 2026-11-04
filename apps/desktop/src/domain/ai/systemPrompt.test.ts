import { describe, expect, it } from "vitest";
import {
  buildSystemPrompt,
  fillPlaceholders,
  formatToolList,
  SYSTEM_PROMPT_TEMPLATE,
} from "./systemPrompt";

describe("fillPlaceholders", () => {
  it("substitutes live values", () => {
    expect(fillPlaceholders("Units: {{UNITS}}. Mode: {{AUTONOMY_MODE}}.", { UNITS: "mm", AUTONOMY_MODE: "Manual" })).toBe(
      "Units: mm. Mode: Manual.",
    );
  });

  it("degrades unknown placeholders honestly, never invents", () => {
    const out = fillPlaceholders("Kernel: {{KERNEL_STATUS}}. Doc: {{DOC_SUMMARY}}.", {});
    expect(out).toContain("unknown (not reported this session)");
    expect(out).not.toMatch(/connected|ready/i);
  });

  it("leaves nothing behind: every {{TOKEN}} is replaced", () => {
    const out = fillPlaceholders(SYSTEM_PROMPT_TEMPLATE, {});
    expect(out).not.toContain("{{");
  });

  it("trims whitespace around provided values", () => {
    expect(fillPlaceholders("X: {{A}}", { A: "  value " })).toBe("X: value");
  });
});

describe("formatToolList", () => {
  it("joins name and description", () => {
    expect(formatToolList([{ name: "explain_model", description: "kernel facts" }])).toBe(
      "explain_model — kernel facts",
    );
  });

  it("handles an empty tool list honestly", () => {
    expect(formatToolList([])).toContain("none are currently exposed");
  });
});

describe("buildSystemPrompt", () => {
  it("contains the prime directives and the loop in order", () => {
    const out = buildSystemPrompt({ experienceLevel: "expert", autonomyMode: "Manual" });
    const idxTruth = out.indexOf("1. TRUTH");
    const idxApproval = out.indexOf("2. APPROVAL");
    const idxLoop = out.indexOf("UNDERSTAND, then CLARIFY");
    expect(idxTruth).toBeGreaterThan(-1);
    expect(idxApproval).toBeGreaterThan(idxTruth);
    expect(idxLoop).toBeGreaterThan(idxApproval);
  });

  it("injects the live session context block", () => {
    const out = buildSystemPrompt({
      experienceLevel: "guided",
      autonomyMode: "Manual",
      kernelStatus: "connected",
      providerModel: "deepseek-chat",
      docSummary: "1 body, 6 faces",
      selection: "none",
    });
    expect(out).toContain("Experience level: guided");
    expect(out).toContain("Autonomy mode: Manual");
    expect(out).toContain("Kernel: connected");
    expect(out).toContain("deepseek-chat");
    expect(out).toContain("1 body, 6 faces");
  });

  it("defaults units to millimetres and student mode to OFF", () => {
    const out = buildSystemPrompt({});
    expect(out).toContain("Default to millimetres (mm)");
    expect(out).toContain("Student mode (OFF)");
    expect(out).toContain("voice is active (inactive)");
  });

  it("appends the tool catalog when tools are provided", () => {
    const out = buildSystemPrompt(
      {},
      [{ name: "create_primitive_box", description: "box from the origin" }],
    );
    expect(out).toContain("## 11. Kernel tool catalog");
    expect(out).toContain("create_primitive_box — box from the origin");
  });

  it("never reveals the placeholder machinery in the final prompt", () => {
    const out = buildSystemPrompt({});
    expect(out).not.toContain("{{TOOL_LIST}}");
    expect(out).not.toContain("{{KERNEL_STATUS}}");
  });
});
