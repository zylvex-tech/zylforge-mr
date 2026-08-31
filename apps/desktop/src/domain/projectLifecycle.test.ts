import { describe, expect, it } from "vitest";
import { transitionProjectLifecycle, type ProjectLifecycleState } from "./projectLifecycle";

function run(state: ProjectLifecycleState, ...events: Parameters<typeof transitionProjectLifecycle>[1][]): ProjectLifecycleState {
  return events.reduce(transitionProjectLifecycle, state);
}

describe("project lifecycle transitions", () => {
  it("keeps cancellation and failure from changing project identity state", () => {
    expect(run("PROJECT_DIRTY", { type: "save_as_started" }, { type: "save_cancelled" })).toBe("PROJECT_DIRTY");
    expect(run("PROJECT_DIRTY", { type: "save_as_started" }, { type: "save_failed" })).toBe("SAVE_FAILED");
  });

  it("requires a successful save before returning clean", () => {
    expect(run("PROJECT_DIRTY", { type: "save_started" }, { type: "save_failed" }, { type: "save_succeeded" })).toBe("SAVE_FAILED");
    expect(run("PROJECT_DIRTY", { type: "save_as_started" }, { type: "save_succeeded" })).toBe("PROJECT_LOADED_CLEAN");
  });

  it("prevents invalid transitions", () => {
    expect(transitionProjectLifecycle("NO_PROJECT", { type: "save_succeeded" })).toBe("NO_PROJECT");
    expect(transitionProjectLifecycle("PROJECT_CLOSING", { type: "save_succeeded" })).toBe("PROJECT_CLOSING");
  });
});

