// IPC boundary for the AI engineer slice.
//
// Every Tauri call made by this slice goes through `invokeCommand` /
// `listenFor` instead of importing `@tauri-apps/api` directly. That gives us
// three properties the slice depends on:
//   1. Browser preview fails with a clear, typed error ("the AI kernel runs
//      only in the desktop app") instead of an opaque rejection.
//   2. Every command that is not yet registered by the Rust side surfaces the
//      real rejection, which callers must render honestly.
//   3. Tests can inject fakes by mocking this one module.

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
export type ListenFn = <T>(event: string, handler: (payload: T) => void) => Promise<UnlistenFn>;

/** True when running inside the Tauri desktop webview (the real kernel). */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** The honest failure for any command attempted from a browser preview. */
export function previewError(target: string): Error {
  return new Error(
    `"${target}" is not available in this browser preview — the AI kernel runs only in the desktop app.`,
  );
}

export const invokeCommand: InvokeFn = <T>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<T> => {
  if (!isTauriRuntime()) return Promise.reject(previewError(cmd));
  return invoke<T>(cmd, args);
};

export const listenFor: ListenFn = <T>(
  event: string,
  handler: (payload: T) => void,
): Promise<UnlistenFn> => {
  if (!isTauriRuntime()) return Promise.reject(previewError(event));
  return listen<T>(event, (e) => handler(e.payload));
};

/** Human-readable message from an unknown rejection (string | Error | object). */
export function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  try {
    const serialized = JSON.stringify(error);
    return serialized && serialized !== "{}" ? serialized : "Unknown error";
  } catch {
    return "Unknown error";
  }
}

/** Collision-safe id for chat messages and attachment descriptors. */
export function newId(): string {
  const cryptoObj = globalThis.crypto as { randomUUID?: () => string } | undefined;
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
