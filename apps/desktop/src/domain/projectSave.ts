// D0 — the ONE authoritative save action.
//
// File→Save, Ctrl+S, and the Save button are three entry points into THIS
// function; none of them may click another control, navigate to a query
// parameter, or read UI disabled state. The mounted project surface
// (workbench) registers its save implementation here on mount; the shell and
// menus call saveCurrentProject() directly.

export type SaveMode = "current" | "saveAs";

export type ProjectSaveHandler = (mode: SaveMode) => Promise<void>;

let handler: ProjectSaveHandler | null = null;

/** The workbench registers its real save implementation while mounted. */
export function registerProjectSaveHandler(fn: ProjectSaveHandler | null): void {
  handler = fn;
}

/** Invoke the authoritative save. Throws a named error when no project
 * surface is mounted — never silently no-ops. */
export async function saveCurrentProject(mode: SaveMode = "current"): Promise<void> {
  if (!handler) {
    throw new Error("SAVE_UNAVAILABLE: no open project surface can save right now");
  }
  await handler(mode);
}
