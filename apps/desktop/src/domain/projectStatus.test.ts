// D0 project-status store tests: the dirty verdict comes from the backend's
// fingerprint comparison; the store surfaces it and never invents state.

import { describe, expect, it, vi, beforeEach } from "vitest";

const invokeMock = vi.fn();
vi.mock("./ai/runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./ai/runtime")>();
  return { ...actual, isTauriRuntime: () => true, invokeCommand: (...args: unknown[]) => invokeMock(...args) };
});

import {
  PROJECT_STATUS_DEFAULT,
  notifyEngineeringStateChanged,
  UNDO_STATE_CHANGED_EVENT,
  useProjectStatusStore,
} from "./projectStatus";

describe("projectStatus store", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    useProjectStatusStore.setState({ ...PROJECT_STATUS_DEFAULT });
  });

  it("reflects the backend dirty verdict verbatim", async () => {
    invokeMock.mockResolvedValue(
      JSON.stringify({
        project_id: "p-1",
        has_model: true,
        feature_count: 2,
        saved_fingerprint: "aaa",
        current_fingerprint: "bbb",
        dirty: true,
      }),
    );
    await useProjectStatusStore.getState().refresh();
    const state = useProjectStatusStore.getState();
    expect(state.dirty).toBe(true);
    expect(state.projectId).toBe("p-1");
    expect(state.featureCount).toBe(2);
    expect(state.savedFingerprint).toBe("aaa");
  });

  it("clean project (saved == current) stays clean", async () => {
    invokeMock.mockResolvedValue(
      JSON.stringify({
        project_id: "p-1",
        has_model: true,
        feature_count: 1,
        saved_fingerprint: "same",
        current_fingerprint: "same",
        dirty: false,
      }),
    );
    await useProjectStatusStore.getState().refresh();
    expect(useProjectStatusStore.getState().dirty).toBe(false);
  });

  it("keeps the display name across backend refreshes", async () => {
    invokeMock.mockResolvedValue(JSON.stringify({ dirty: false, feature_count: 0 }));
    useProjectStatusStore.getState().setProjectName("D0 Production Core Loop");
    await useProjectStatusStore.getState().refresh();
    expect(useProjectStatusStore.getState().projectName).toBe("D0 Production Core Loop");
  });

  it("a backend failure keeps the last known state (non-fatal)", async () => {
    useProjectStatusStore.setState({ dirty: true, featureCount: 3 });
    invokeMock.mockRejectedValue("kernel not ready");
    await useProjectStatusStore.getState().refresh();
    expect(useProjectStatusStore.getState().dirty).toBe(true);
    expect(useProjectStatusStore.getState().featureCount).toBe(3);
  });

  it("state-changed event constant is stable for cross-component wiring", () => {
    expect(UNDO_STATE_CHANGED_EVENT).toBe("zylforge:undo-state-changed");
    // Dispatching must not throw outside React.
    expect(() => notifyEngineeringStateChanged()).not.toThrow();
  });
});
