// Workspace persistence — the workspace of record lives in native app-data.
//
// The renderer previously kept workspace state in `localStorage` only, while a
// fully-built, validated, atomic native store (`workspace.json` with a `.bak`
// sibling) sat unused. localStorage lives inside the WebView2 profile: it is wiped
// by a browser-data reset or a WebView2 reinstall, and it is not in the app-data
// directory an institution backs up. For an offline field install that is the
// difference between a recoverable workspace and a lost one.
//
// This module makes native the authority and keeps localStorage as a mirror so
// browser preview still works. First run on an existing install migrates the
// localStorage value into the native store.

import { invokeCommand, isTauriRuntime } from "./ai/runtime";

export const WORKSPACE_STORAGE_KEY = "zylforge-workspace";

/** The shape the native validator requires: `availableWorkspaces` must be an array. */
export function isPersistableWorkspaceState(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  return Array.isArray((value as Record<string, unknown>).availableWorkspaces);
}

function readLocalMirror(storage: Pick<Storage, "getItem">): unknown | null {
  try {
    const raw = storage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPersistableWorkspaceState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Synchronous mirror read, used for the first paint so the UI never renders an
 * empty workspace while the native store is being read. Returns null when the
 * mirror is absent or unparseable.
 */
export function readWorkspaceMirror(
  storage: Pick<Storage, "getItem"> | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : undefined,
): unknown | null {
  return storage ? readLocalMirror(storage) : null;
}

/** Synchronous mirror write. The native store is written separately and async. */
export function writeWorkspaceMirror(
  state: unknown,
  storage: Pick<Storage, "setItem"> | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : undefined,
): boolean {
  if (!storage || !isPersistableWorkspaceState(state)) return false;
  try {
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Read the native store only. Returns null when unavailable, absent, or corrupt —
 * a corrupt store is never surfaced as if it were valid.
 */
export async function readNativeWorkspaceState(
  deps: { invoke?: typeof invokeCommand; isNative?: () => boolean } = {},
): Promise<unknown | null> {
  const invoke = deps.invoke ?? invokeCommand;
  const isNative = deps.isNative ?? isTauriRuntime;
  if (!isNative()) return null;
  try {
    const raw = await invoke<string>("workspace_store_load");
    const parsed: unknown = JSON.parse(raw);
    return isPersistableWorkspaceState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export type WorkspaceLoadResult = {
  state: unknown | null;
  /** Where the returned state came from — surfaced honestly, never guessed. */
  source: "native" | "local-mirror" | "none";
};

/**
 * Load workspace state, preferring the native store and falling back to the
 * localStorage mirror (the migration path for installs that predate native
 * persistence). Used by callers that need the provenance of what they loaded;
 * `WorkspaceProvider` instead composes `readWorkspaceMirror` (synchronous first
 * paint) with `readNativeWorkspaceState` (authoritative, async).
 */
export async function loadWorkspaceState(
  deps: {
    invoke?: typeof invokeCommand;
    isNative?: () => boolean;
    storage?: Pick<Storage, "getItem">;
  } = {},
): Promise<WorkspaceLoadResult> {
  const storage = deps.storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  const native = await readNativeWorkspaceState(deps);
  if (native) return { state: native, source: "native" };
  const mirrored = storage ? readLocalMirror(storage) : null;
  if (mirrored) return { state: mirrored, source: "local-mirror" };
  return { state: null, source: "none" };
}

/**
 * Persist workspace state. Always mirrors to localStorage (keeps browser preview
 * working); additionally writes the native store when running under Tauri.
 * Returns whether the native write succeeded so a caller can report truthfully
 * rather than claiming a save that did not happen.
 */
export async function saveWorkspaceState(
  state: unknown,
  deps: {
    invoke?: typeof invokeCommand;
    isNative?: () => boolean;
    storage?: Pick<Storage, "setItem">;
  } = {},
): Promise<{ mirrored: boolean; persistedNatively: boolean }> {
  const invoke = deps.invoke ?? invokeCommand;
  const isNative = deps.isNative ?? isTauriRuntime;
  const storage = deps.storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);

  // The native validator rejects a state without `availableWorkspaces`; do not
  // attempt a write we know will fail.
  if (!isPersistableWorkspaceState(state)) {
    return { mirrored: false, persistedNatively: false };
  }

  const serialized = JSON.stringify(state);
  let mirrored = false;
  try {
    storage?.setItem(WORKSPACE_STORAGE_KEY, serialized);
    mirrored = storage !== undefined;
  } catch {
    mirrored = false;
  }

  if (!isNative()) return { mirrored, persistedNatively: false };
  try {
    await invoke<void>("workspace_store_save", { state: serialized });
    return { mirrored, persistedNatively: true };
  } catch {
    return { mirrored, persistedNatively: false };
  }
}
