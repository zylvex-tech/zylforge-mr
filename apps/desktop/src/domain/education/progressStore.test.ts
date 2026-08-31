import { describe, expect, it } from "vitest";
import {
  applyModuleCompleted,
  applyTaskPassed,
  deriveBadges,
  EMPTY_PROGRESS,
  kernelTaskId,
  parseEducationProgress,
  serializeEducationProgress,
  summarizeCompletion,
} from "./progressStore";

describe("education progress — pure reducer + persistence shape", () => {
  it("builds a stable composite task id", () => {
    expect(kernelTaskId("step-import-inspection", "volume-area-bounding-box")).toBe(
      "step-import-inspection:volume-area-bounding-box",
    );
  });

  it("derives module badges plus kernel-operator only from real achievement", () => {
    expect(deriveBadges([], [])).toEqual([]);
    expect(deriveBadges(["step-import-inspection"], [])).toEqual(["geometry-inspector"]);
    // Any passed hands-on task confers kernel-operator (sorted output).
    expect(deriveBadges(["cad-sketching-primitives"], ["cad-sketching-primitives:extrusion"])).toEqual([
      "cad-modeler",
      "kernel-operator",
    ]);
    // An unmapped module confers no badge.
    expect(deriveBadges(["unknown-module"], [])).toEqual([]);
  });

  it("records passed tasks idempotently and re-derives badges", () => {
    const once = applyTaskPassed(EMPTY_PROGRESS, "cad-sketching-primitives:extrusion");
    expect(once.passedTaskIds).toEqual(["cad-sketching-primitives:extrusion"]);
    expect(once.badges).toContain("kernel-operator");

    // Re-recording the same task is a no-op (referential identity preserved).
    const again = applyTaskPassed(once, "cad-sketching-primitives:extrusion");
    expect(again).toBe(once);
  });

  it("records completed modules idempotently and confers the mapped badge", () => {
    const done = applyModuleCompleted(EMPTY_PROGRESS, "materials-selection");
    expect(done.completedModuleIds).toEqual(["materials-selection"]);
    expect(done.badges).toEqual(["materials-selector"]);
    expect(applyModuleCompleted(done, "materials-selection")).toBe(done);
  });

  it("round-trips through the native wire shape and re-derives badges", () => {
    const state = applyModuleCompleted(
      applyTaskPassed(EMPTY_PROGRESS, "step-import-inspection:volume-area-bounding-box"),
      "step-import-inspection",
    );
    const wire = serializeEducationProgress(state);
    const parsedWire = JSON.parse(wire);
    expect(parsedWire.schema_version).toBe(1);
    expect(parsedWire.completed_module_ids).toEqual(["step-import-inspection"]);

    const restored = parseEducationProgress(wire);
    expect(restored.completedModuleIds).toEqual(state.completedModuleIds);
    expect(restored.passedTaskIds).toEqual(state.passedTaskIds);
    expect(restored.badges).toEqual(state.badges);
    expect(restored.badges).toEqual(["geometry-inspector", "kernel-operator"]);
  });

  it("treats corrupt or non-array persisted state as empty progress", () => {
    expect(parseEducationProgress("not json")).toEqual(EMPTY_PROGRESS);
    expect(parseEducationProgress("{}")).toEqual(EMPTY_PROGRESS);
    // Non-string array members are filtered out.
    const dirty = JSON.stringify({
      schema_version: 1,
      completed_module_ids: ["ok", 42, null],
      passed_task_ids: "nope",
    });
    expect(parseEducationProgress(dirty).completedModuleIds).toEqual(["ok"]);
    expect(parseEducationProgress(dirty).passedTaskIds).toEqual([]);
  });

  it("summarizes completion order-independently and ignores unknown ids", () => {
    const all = ["a", "b", "c"];
    expect(summarizeCompletion(all, [])).toEqual({ completed: 0, total: 3 });
    expect(summarizeCompletion(all, ["c", "a"])).toEqual({ completed: 2, total: 3 });
    expect(summarizeCompletion(all, ["a", "z"])).toEqual({ completed: 1, total: 3 });
  });
});
