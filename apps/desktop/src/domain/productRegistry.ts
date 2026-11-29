import type { CommandEvent } from "./commandBus";

export type LifecycleStatus = "LIVE" | "PARTIAL" | "SCAFFOLD" | "PLANNED" | "DISABLED" | "BLOCKED";
export type CommandAction =
  | { kind: "navigate"; to: string }
  | { kind: "openCommandPalette" }
  | { kind: "command"; event: CommandEvent };
export type MenuPlacement = "File" | "Edit" | "Selection" | "View" | "Go" | "Run" | "Tools" | "Window" | "Help";
export type ProductRoute = { path: string; status: LifecycleStatus };

export type ProductCommand = {
  id: string;
  label: string;
  placement: MenuPlacement;
  status: LifecycleStatus;
  shortcut?: string;
  action?: CommandAction;
  helpPath?: string;
  primaryNavigation?: boolean;
};

// This is the executable command contract shared by the menus, the palette,
// the primary navigation, and keyboard shortcuts. Every command carries an
// honest lifecycle status — LIVE, PARTIAL, or PLANNED, never an aspirational
// one — and every enabled command has an executable action: navigate, open
// the palette, or dispatch a native command event. Nothing here is a dead trap.
export const PRODUCT_COMMANDS: readonly ProductCommand[] = [
  // ---- File ----
  { id: "file.new-project", label: "New Project", placement: "File", status: "LIVE", shortcut: "Ctrl+N", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=new" } },
  { id: "file.open-project", label: "Open Project", placement: "File", status: "LIVE", shortcut: "Ctrl+O", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=open-project" } },
  { id: "file.save", label: "Save", placement: "File", status: "LIVE", shortcut: "Ctrl+S", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=save-project" } },
  // D0: Save As is a first-class File command (was buried in the collapsed
  // "Load a model" section). No default accelerator — reachable via the menu
  // and keyboard menu navigation; the action routes through the single
  // authoritative saveCurrentProject("saveAs").
  { id: "file.save-as", label: "Save As…", placement: "File", status: "LIVE", action: { kind: "command", event: { kind: "project:save-as" } } },
  { id: "file.import-step", label: "Import", placement: "File", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=import-step" } },
  { id: "file.export-step", label: "Export", placement: "File", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=export-step" } },
  { id: "file.exit", label: "Exit ZylForge", placement: "File", status: "LIVE", action: { kind: "command", event: { kind: "window:close" } } },

  // ---- Edit ----
  { id: "edit.undo", label: "Undo", placement: "Edit", status: "LIVE", shortcut: "Ctrl+Z", action: { kind: "command", event: { kind: "edit:undo" } } },
  { id: "edit.redo", label: "Redo", placement: "Edit", status: "LIVE", shortcut: "Ctrl+Y", action: { kind: "command", event: { kind: "edit:redo" } } },
  // Cut/copy/paste have no bus handler anywhere — the menu grays them through
  // handlerCounts and the shell must not intercept their keys, so the platform
  // clipboard keeps working. They stay PLANNED until a real handler exists.
  { id: "edit.cut", label: "Cut", placement: "Edit", status: "PLANNED", shortcut: "Ctrl+X", action: { kind: "command", event: { kind: "edit:cut" } } },
  { id: "edit.copy", label: "Copy", placement: "Edit", status: "PLANNED", shortcut: "Ctrl+C", action: { kind: "command", event: { kind: "edit:copy" } } },
  { id: "edit.paste", label: "Paste", placement: "Edit", status: "PLANNED", shortcut: "Ctrl+V", action: { kind: "command", event: { kind: "edit:paste" } } },

  // ---- Selection ----
  { id: "selection.select-all", label: "Select All", placement: "Selection", status: "LIVE", shortcut: "Ctrl+A", action: { kind: "command", event: { kind: "selection:select-all" } } },
  { id: "selection.clear", label: "Clear Selection", placement: "Selection", status: "LIVE", action: { kind: "command", event: { kind: "selection:clear" } } },
  { id: "selection.inspect", label: "Inspect Selected", placement: "Selection", status: "LIVE", action: { kind: "command", event: { kind: "viewport:inspect-selection" } } },

  // ---- View ----
  { id: "view.reset-camera", label: "Reset Camera", placement: "View", status: "LIVE", action: { kind: "command", event: { kind: "viewport:reset-camera" } } },
  { id: "view.zoom-fit", label: "Zoom to Fit", placement: "View", status: "LIVE", action: { kind: "command", event: { kind: "viewport:zoom-fit" } } },
  { id: "view.toggle-grid", label: "Toggle Grid", placement: "View", status: "LIVE", action: { kind: "command", event: { kind: "viewport:toggle-grid" } } },
  { id: "view.viewport-3d", label: "3D Viewport", placement: "View", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/viewport" } },
  { id: "view.ai-sidebar", label: "AI Engineer Sidebar", placement: "View", status: "LIVE", action: { kind: "command", event: { kind: "ui:toggle-ai-sidebar" } } },
  { id: "view.status-bar", label: "Status Bar", placement: "View", status: "LIVE", action: { kind: "command", event: { kind: "ui:toggle-status-bar" } } },

  // ---- Go (primary navigation) ----
  { id: "go.command-palette", label: "Command Palette", placement: "Go", status: "LIVE", shortcut: "Ctrl+K", action: { kind: "openCommandPalette" } },
  { id: "go.workspace", label: "Go to Workspace", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/workspace" }, primaryNavigation: true },
  { id: "go.projects", label: "Go to Projects", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/projects" }, primaryNavigation: true },
  { id: "go.engineering", label: "Go to Engineering", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering" }, primaryNavigation: true },
  { id: "go.workbench", label: "Go to Engineering Workbench", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/workbench" } },
  { id: "go.ai", label: "Go to AI Engineer", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/ai" }, primaryNavigation: true },
  { id: "go.education", label: "Go to Education", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education" }, primaryNavigation: true },
  { id: "go.institution", label: "Go to Institution", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/institution" }, primaryNavigation: true },
  { id: "go.collaboration", label: "Go to Collaboration", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/collaboration" }, primaryNavigation: true },
  { id: "go.xr", label: "Go to Immersive", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/xr" }, primaryNavigation: true },
  { id: "go.integrations", label: "Go to Integrations", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/integrations" }, primaryNavigation: true },
  { id: "go.settings", label: "Go to Settings", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/settings" }, primaryNavigation: true },
  { id: "go.modelling", label: "Go to Modelling Workspace", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/modelling" } },
  { id: "go.assembly", label: "Go to Assembly", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/assembly" } },
  // The sketch screen (constraint solver with kernel DOF diagnostics) was routed
  // but unreachable by any navigation (Wave C commissioning, 2026-09-29).
  { id: "go.sketch", label: "Go to Sketch", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/sketch" } },
  { id: "go.release", label: "Go to Release Certificates", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/release" } },
  { id: "go.submission-review", label: "Go to Submission Review", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/lecturer/submission-review" } },
  // Education vertical: the /app/education landing renders the module library
  // only, so these registered screens had no in-app link at all (verified by
  // source sweep 2026-09-25). Go entries keep every screen reachable from the
  // menu bar and the command palette.
  { id: "go.my-progress", label: "Go to My Progress", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/progress" } },
  { id: "go.module-library", label: "Go to Module Library", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/modules" } },
  { id: "go.student-workspace", label: "Go to Student Workspace", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/student/workspace" } },
  { id: "go.student-assignments", label: "Go to Student Assignments", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/student/assignments" } },
  { id: "go.engineering-education", label: "Go to Engineering Education", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/education/engineering" } },
  // FEA analysis had no in-app link at all (source sweep 2026-09-25): FeaScreen
  // at /app/engineering/analysis is routed but nothing navigates to it.
  { id: "go.fea-analysis", label: "Go to FEA Analysis", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/analysis" } },
  { id: "go.admin", label: "Go to Administration", placement: "Go", status: "LIVE", action: { kind: "navigate", to: "/app/admin" }, primaryNavigation: true },

  // ---- Run ----
  { id: "run.plan", label: "Plan Operation", placement: "Run", status: "LIVE", action: { kind: "command", event: { kind: "geometry:plan" } } },
  { id: "run.approve", label: "Approve & Build", placement: "Run", status: "LIVE", action: { kind: "command", event: { kind: "geometry:approve" } } },
  { id: "run.discard", label: "Discard Plan", placement: "Run", status: "LIVE", action: { kind: "command", event: { kind: "geometry:discard" } } },
  { id: "run.export-step", label: "Export STEP", placement: "Run", status: "LIVE", action: { kind: "command", event: { kind: "project:export-step" } } },

  // ---- Tools ----
  { id: "tools.materials", label: "Material Library", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/materials" } },
  { id: "tools.machines", label: "Machine Library", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/machines" } },
  { id: "tools.standards", label: "Standards Profile", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/standards" } },
  { id: "tools.measure", label: "Measure Selection", placement: "Tools", status: "LIVE", action: { kind: "command", event: { kind: "viewport:inspect-selection" } } },
  { id: "tools.modelling", label: "Modelling Workspace", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/modelling" } },
  { id: "tools.sketch", label: "2D Sketch", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/sketch" } },
  { id: "tools.release", label: "Release Certificates", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/release" } },
  { id: "tools.production", label: "Manufacturing Planning", placement: "Tools", status: "LIVE", action: { kind: "navigate", to: "/app/engineering/production" } },

  // ---- Window ----
  { id: "window.minimize", label: "Minimize", placement: "Window", status: "LIVE", action: { kind: "command", event: { kind: "window:minimize" } } },
  { id: "window.maximize", label: "Maximize / Restore", placement: "Window", status: "LIVE", action: { kind: "command", event: { kind: "window:maximize-toggle" } } },
  { id: "window.close", label: "Close Window", placement: "Window", status: "LIVE", action: { kind: "command", event: { kind: "window:close" } } },

  // ---- Help ----
  { id: "help.tutorials", label: "Tutorials", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/tutorials" }, helpPath: "/help/tutorials" },
  { id: "help.learning", label: "Learning Center", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/learning" }, helpPath: "/help/learning" },
  { id: "help.user-guide", label: "User Guide", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/user-guide" }, helpPath: "/help/user-guide" },
  { id: "help.manuals", label: "Engineering Manuals", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/manuals" }, helpPath: "/help/manuals" },
  { id: "help.documentation", label: "Documentation", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/documentation" }, helpPath: "/help/documentation" },
  { id: "help.concepts", label: "Engineering Concepts", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/concepts" }, helpPath: "/help/concepts" },
  { id: "help.commands", label: "Command Reference", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/commands" }, helpPath: "/help/commands" },
  { id: "help.api", label: "API Reference", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/api" }, helpPath: "/help/api" },
  { id: "help.ai-guide", label: "AI Engineering Guide", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/ai-guide" }, helpPath: "/help/ai-guide" },
  { id: "help.troubleshooting", label: "Troubleshooting", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/troubleshooting" }, helpPath: "/help/troubleshooting" },
  { id: "help.whats-new", label: "What's New", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/whats-new" }, helpPath: "/help/whats-new" },
  { id: "help.release-notes", label: "Release Notes", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/release-notes" }, helpPath: "/help/release-notes" },
  { id: "help.report", label: "Report a Problem", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/report" }, helpPath: "/help/report" },
  { id: "help.shortcuts", label: "Keyboard Shortcuts", placement: "Help", status: "LIVE", shortcut: "Ctrl+?", action: { kind: "navigate", to: "/help/shortcuts" }, helpPath: "/help/shortcuts" },
  { id: "help.diagnostics", label: "Diagnostics", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/diagnostics" }, helpPath: "/help/diagnostics" },
  { id: "help.about", label: "About ZylForge", placement: "Help", status: "LIVE", action: { kind: "navigate", to: "/help/about" }, helpPath: "/help/about" },
  { id: "auth.sign-in", label: "Sign In", placement: "Help", status: "PARTIAL", action: { kind: "navigate", to: "/auth/signin" } },
];

// Route paths used by executable commands. Nested application routes are listed
// in their rendered URL form so command targets can be checked without parsing
// React component source in tests.
export const PRODUCT_ROUTES: readonly ProductRoute[] = [
  ...["/app/workspace", "/app/projects", "/app/engineering", "/app/engineering/workbench", "/app/engineering/materials", "/app/engineering/machines", "/app/engineering/standards", "/app/engineering/viewport", "/app/engineering/modelling", "/app/engineering/assembly", "/app/engineering/sketch", "/app/engineering/release", "/app/engineering/production", "/app/education/lecturer/submission-review", "/app/education/progress", "/app/education/modules", "/app/education/student/workspace", "/app/education/student/assignments", "/app/education/engineering", "/app/engineering/analysis", "/app/ai", "/app/education", "/app/institution", "/app/collaboration", "/app/xr", "/app/integrations", "/app/admin", "/app/settings"].map((path) => ({ path, status: "LIVE" as LifecycleStatus })),
  ...["/help/tutorials", "/help/learning", "/help/user-guide", "/help/manuals", "/help/documentation", "/help/concepts", "/help/commands", "/help/api", "/help/ai-guide", "/help/troubleshooting", "/help/whats-new", "/help/release-notes", "/help/report", "/help/shortcuts", "/help/diagnostics", "/help/about"].map((path) => ({ path, status: "LIVE" as LifecycleStatus })),
  { path: "/auth/signin", status: "PARTIAL" },
];

export const PALETTE_COMMANDS = PRODUCT_COMMANDS.filter((command) => command.action?.kind === "navigate");

export function commandIdsAreUnique(commands: readonly ProductCommand[] = PRODUCT_COMMANDS): boolean {
  return new Set(commands.map((command) => command.id)).size === commands.length;
}

export function enabledCommandsHaveActions(commands: readonly ProductCommand[] = PRODUCT_COMMANDS): boolean {
  return commands.every((command) => command.status === "DISABLED" || command.status === "BLOCKED" || command.action !== undefined);
}

export function commandsForMenu(menu: MenuPlacement): ProductCommand[] {
  return PRODUCT_COMMANDS.filter((command) => command.placement === menu);
}

export function primaryNavigationCommands(): ProductCommand[] {
  return PRODUCT_COMMANDS.filter((command) => command.primaryNavigation);
}

export function routePathForAction(action: CommandAction): string | null {
  return action.kind === "navigate" ? action.to.split("?", 1)[0] : null;
}

export function commandRoutesAreRegistered(
  commands: readonly ProductCommand[] = PRODUCT_COMMANDS,
  routes: readonly ProductRoute[] = PRODUCT_ROUTES,
): boolean {
  const registered = new Set(routes.map((route) => route.path));
  return commands.every((command) => {
    const path = command.action ? routePathForAction(command.action) : null;
    return path === null || registered.has(path);
  });
}

export function commandByShortcut(shortcut: string): ProductCommand | undefined {
  return PRODUCT_COMMANDS.find((command) => command.shortcut?.toLowerCase() === shortcut.toLowerCase());
}

export function shortcutFromKeyboardEvent(event: Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "key">): string | null {
  if (!event.ctrlKey && !event.metaKey) return null;
  const modifiers = ["Ctrl"];
  if (event.shiftKey) modifiers.push("Shift");
  if (event.altKey) modifiers.push("Alt");
  modifiers.push(event.key.length === 1 ? event.key.toUpperCase() : event.key);
  return modifiers.join("+");
}
