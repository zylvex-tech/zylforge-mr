// helpTopics tests — F1 context routing must land on REAL articles.

import { describe, expect, it } from "vitest";
import { contextHelpPath, isHelpRoute } from "./helpTopics";

describe("contextHelpPath", () => {
  it("maps engineering routes to the correct real articles", () => {
    expect(contextHelpPath("/app/engineering/modelling")).toBe("/help/user-guide/modelling-operations");
    expect(contextHelpPath("/app/engineering/sketch")).toBe("/help/user-guide/cad");
    expect(contextHelpPath("/app/engineering/production")).toBe("/help/user-guide/cam");
    expect(contextHelpPath("/app/engineering/viewport")).toBe("/help/user-guide/geometry");
  });

  it("prefers the longest matching prefix", () => {
    // /app/engineering/sketch must win over the shorter /app/engineering rule.
    expect(contextHelpPath("/app/engineering/sketch")).toBe("/help/user-guide/cad");
    expect(contextHelpPath("/app/engineering")).toBe("/help/user-guide/cad");
  });

  it("maps education, ai, settings and projects surfaces", () => {
    expect(contextHelpPath("/app/education")).toBe("/help/user-guide/education");
    expect(contextHelpPath("/app/ai")).toBe("/help/user-guide/ai");
    expect(contextHelpPath("/app/settings")).toBe("/help/user-guide/settings");
    expect(contextHelpPath("/app/projects")).toBe("/help/user-guide/projects");
  });

  it("falls back to the help hub for unknown routes (never nothing)", () => {
    expect(contextHelpPath("/somewhere/unmapped")).toBe("/help/tutorials");
    expect(contextHelpPath("")).toBe("/help/tutorials");
  });
});

describe("isHelpRoute", () => {
  it("recognizes help routes so F1 stays with the browser there", () => {
    expect(isHelpRoute("/help")).toBe(true);
    expect(isHelpRoute("/help/user-guide/cad")).toBe(true);
    expect(isHelpRoute("/app/workspace")).toBe(false);
  });
});
