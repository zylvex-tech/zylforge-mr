// projectFileDialog — Tauri v2 native dialog implementation.
//
// Replaces the unavailableProjectFileDialogService stub when running inside
// the Tauri desktop app. Uses @tauri-apps/plugin-dialog for native OS file
// pickers (Windows Explorer, macOS Finder, etc.).

import { open, save } from "@tauri-apps/plugin-dialog";
import { isTauriRuntime } from "./ai/runtime";

export type ProjectFileDialogResult =
  | { status: "CANCELLED" }
  | { status: "UNAVAILABLE"; code: "NATIVE_DIALOGS_UNAVAILABLE"; message: string }
  | { status: "SELECTED"; path: string };

export type ProjectFileDialogService = {
  openProject(): Promise<ProjectFileDialogResult>;
  saveProject(): Promise<ProjectFileDialogResult>;
  saveProjectAs(): Promise<ProjectFileDialogResult>;
};

const ZYLFORGE_FILTERS = [
  { name: "ZylForge Project", extensions: ["zylforge.json"] },
  { name: "STEP Files", extensions: ["step", "stp"] },
  { name: "All Files", extensions: ["*"] },
];

const SAVE_FILTERS = [
  { name: "ZylForge Project", extensions: ["zylforge.json"] },
];

/** Real dialog service backed by Tauri native file pickers. */
export const nativeProjectFileDialogService: ProjectFileDialogService = {
  async openProject() {
    if (!isTauriRuntime()) {
      return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native dialogs require the desktop app." };
    }
    try {
      const selected = await open({
        title: "Open ZylForge Project",
        filters: ZYLFORGE_FILTERS,
        multiple: false,
        directory: false,
      });
      if (selected === null) return { status: "CANCELLED" };
      const filePath = typeof selected === "string" ? selected : (selected as { path: string }).path;
      return { status: "SELECTED", path: filePath };
    } catch (error) {
      return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: String(error) };
    }
  },

  async saveProject() {
    // Save (not Save As) — uses the current path; for new projects, falls
    // through to saveProjectAs.
    return this.saveProjectAs();
  },

  async saveProjectAs() {
    if (!isTauriRuntime()) {
      return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native dialogs require the desktop app." };
    }
    try {
      const selected = await save({
        title: "Save ZylForge Project",
        filters: SAVE_FILTERS,
      });
      if (selected === null) return { status: "CANCELLED" };
      return { status: "SELECTED", path: selected };
    } catch (error) {
      return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: String(error) };
    }
  },
};

/** Stub for browser preview / non-Tauri environments. */
export const unavailableProjectFileDialogService: ProjectFileDialogService = {
  async openProject() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
  async saveProject() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
  async saveProjectAs() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
};
