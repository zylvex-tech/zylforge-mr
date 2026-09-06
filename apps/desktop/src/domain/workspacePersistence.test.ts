import { describe, expect, it, vi } from "vitest";
import {
  WORKSPACE_STORAGE_KEY,
  isPersistableWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from "./workspacePersistence";

const validState = { availableWorkspaces: [{ id: "w1", name: "Personal" }], currentWorkspaceId: "w1" };

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

describe("isPersistableWorkspaceState", () => {
  it("requires availableWorkspaces to be an array (what the native validator enforces)", () => {
    expect(isPersistableWorkspaceState(validState)).toBe(true);
    expect(isPersistableWorkspaceState({ availableWorkspaces: "nope" })).toBe(false);
    expect(isPersistableWorkspaceState({})).toBe(false);
    expect(isPersistableWorkspaceState(null)).toBe(false);
  });
});

describe("loadWorkspaceState", () => {
  it("prefers the native store when it holds a valid workspace", async () => {
    const invoke = vi.fn().mockResolvedValue(JSON.stringify(validState));
    const storage = fakeStorage({ [WORKSPACE_STORAGE_KEY]: JSON.stringify({ availableWorkspaces: [] }) });
    const result = await loadWorkspaceState({ invoke, isNative: () => true, storage });
    expect(result.source).toBe("native");
    expect(result.state).toEqual(validState);
    expect(invoke).toHaveBeenCalledWith("workspace_store_load");
  });

  it("migrates from the localStorage mirror when the native store is empty", async () => {
    const invoke = vi.fn().mockResolvedValue("{}");
    const storage = fakeStorage({ [WORKSPACE_STORAGE_KEY]: JSON.stringify(validState) });
    const result = await loadWorkspaceState({ invoke, isNative: () => true, storage });
    expect(result.source).toBe("local-mirror");
    expect(result.state).toEqual(validState);
  });

  it("treats a corrupt native store as absent rather than valid", async () => {
    const invoke = vi.fn().mockResolvedValue("{ not json");
    const storage = fakeStorage();
    const result = await loadWorkspaceState({ invoke, isNative: () => true, storage });
    expect(result.source).toBe("none");
    expect(result.state).toBeNull();
  });

  it("uses the mirror without touching the kernel in browser preview", async () => {
    const invoke = vi.fn();
    const storage = fakeStorage({ [WORKSPACE_STORAGE_KEY]: JSON.stringify(validState) });
    const result = await loadWorkspaceState({ invoke, isNative: () => false, storage });
    expect(invoke).not.toHaveBeenCalled();
    expect(result.source).toBe("local-mirror");
  });
});

describe("saveWorkspaceState", () => {
  it("writes the native store and mirrors to localStorage", async () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    const storage = fakeStorage();
    const result = await saveWorkspaceState(validState, { invoke, isNative: () => true, storage });
    expect(result).toEqual({ mirrored: true, persistedNatively: true });
    expect(invoke).toHaveBeenCalledWith("workspace_store_save", {
      state: JSON.stringify(validState),
    });
    expect(storage.map.get(WORKSPACE_STORAGE_KEY)).toBe(JSON.stringify(validState));
  });

  it("reports honestly when the native write fails but the mirror succeeds", async () => {
    const invoke = vi.fn().mockRejectedValue(new Error("disk full"));
    const storage = fakeStorage();
    const result = await saveWorkspaceState(validState, { invoke, isNative: () => true, storage });
    expect(result).toEqual({ mirrored: true, persistedNatively: false });
  });

  it("refuses a state the native validator would reject instead of attempting the write", async () => {
    const invoke = vi.fn();
    const storage = fakeStorage();
    const result = await saveWorkspaceState({ nope: true }, { invoke, isNative: () => true, storage });
    expect(result).toEqual({ mirrored: false, persistedNatively: false });
    expect(invoke).not.toHaveBeenCalled();
    expect(storage.map.size).toBe(0);
  });

  it("mirrors only, and claims no native persistence, in browser preview", async () => {
    const invoke = vi.fn();
    const storage = fakeStorage();
    const result = await saveWorkspaceState(validState, { invoke, isNative: () => false, storage });
    expect(result).toEqual({ mirrored: true, persistedNatively: false });
    expect(invoke).not.toHaveBeenCalled();
  });
});
