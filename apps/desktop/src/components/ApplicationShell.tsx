import { useEffect, useRef, useState } from "react";
import { setSystemPromptLiveState } from "../domain/ai/chatStore";
import { useExperience } from "../contexts/ExperienceContext";
import { Outlet, Link, useNavigate } from "react-router-dom";
import ScrollTopOnRouteChange from "./ScrollTopOnRouteChange";
import NotificationToasts from "./NotificationToasts";
import { contextHelpPath, isHelpRoute } from "../domain/helpTopics";
import { invoke } from "@tauri-apps/api/core";
import MainNavigation from "./MainNavigation";
import ProjectSwitcher from "./ProjectSwitcher";
import ApplicationMenu from "./ApplicationMenu";
import CommandPalette from "./CommandPalette";
import Notifications from "./Notifications";
import StatusBar from "./StatusBar";
import ExperienceModeSwitcher from "./ExperienceModeSwitcher";
import ThemeSelector from "./ThemeSelector";
import ErrorBoundary from "./ErrorBoundary";
import { useAuthentication } from "../contexts/AuthenticationContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { useNotifications } from "../domain/notifications";
import { commandByShortcut, shortcutFromKeyboardEvent } from "../domain/productRegistry";
import { onCommand, dispatchCommand, shouldInterceptAction } from "../domain/commandBus";
import { parseLocalSettings } from "../domain/settings";
import { useUndoRedo } from "../hooks/useUndoRedo";
import { useProjectStatusStore } from "../domain/projectStatus";
import { saveCurrentProject } from "../domain/projectSave";
import markUrl from "../assets/zylforge-mark.svg";
import AIContextSidebar from "./AIContextSidebar";

export const APPLICATION_HOME_ROUTE = "/app/engineering";

export type WindowControlAction = "minimize" | "maximize-toggle" | "close";

export const WINDOW_CONTROL_LABELS: Record<WindowControlAction, string> = {
  minimize: "Minimize window",
  "maximize-toggle": "Maximize / restore window",
  close: "Close window",
};

// Native window control through the guarded `window_control` command. Never
// throws into the UI: if the command is not registered yet (the Rust side is
// built in parallel) the attempt fails softly and the user sees an honest
// notification instead of a dead control or an unhandled rejection.
export async function windowControl(action: WindowControlAction): Promise<void> {
  if (!("__TAURI_INTERNALS__" in window)) return;
  try {
    await invoke("window_control", { action });
  } catch (error) {
    const notifications = useNotifications.getState();
    notifications.push("error", "Window control unavailable", `The native window command is not registered in this build: ${String(error)}`);
  }
}

function ApplicationShell() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  // The AI context rail is persisted per user choice and defaults COLLAPSED:
  // it must never occupy a permanent column on every unrelated surface. The
  // user opens it deliberately (chevron, View menu, or Ctrl+Alt+A command).
  const [aiSidebarCollapsed, setAiSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("zf-ai-sidebar-collapsed") !== "false";
    } catch {
      return true;
    }
  });
  const [statusBarVisible, setStatusBarVisible] = useState(true);
  const [kernelLabel, setKernelLabel] = useState<string>("Kernel: checking…");
  // W-5 prompt overhaul: feed the AI Engineer charter LIVE session state —
  // the send path reads this at request-build time, so the system prompt
  // always describes the session as it is. Kernel status arrives below via
  // get_kernel_status; selection arrives from the viewport store; the doc
  // summary is injected by the existing project-context cache.
  const { experience } = useExperience();
  const navigate = useNavigate();
  const { authentication, signOut } = useAuthentication();
  const { workspace } = useWorkspace();
  const toggleNotifications = useNotifications((state) => state.toggleOpen);
  const { canUndo, canRedo, undoDescription, redoDescription } = useUndoRedo();
  // D0: project title + dirty indicator. The dirty verdict is the BACKEND's
  // fingerprint comparison (current vs saved), surfaced through this store.
  const projectStatus = useProjectStatusStore();
  const projectStatusLabel = projectStatus.projectName
    ? `${projectStatus.projectName}${projectStatus.dirty ? " *" : ""}`
    : null;

  useEffect(() => {
    void useProjectStatusStore.getState().refresh();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("zf-ai-sidebar-collapsed", aiSidebarCollapsed ? "true" : "false");
    } catch {
      // localStorage unavailable (preview): the choice is session-only.
    }
  }, [aiSidebarCollapsed]);

  const workspaceName =
    workspace.availableWorkspaces.find((w) => w.id === workspace.currentWorkspaceId)?.name ??
    "No workspace";

  // Context chip data: units come from the local settings store; the kernel
  // status comes from the guarded native command so the chip never claims a
  // kernel that is not there.
  const unitSystem = parseLocalSettings(localStorage.getItem("zf-local-settings")).unitSystem;
  const unitsLabel = unitSystem === "inches" ? "inches" : "mm";

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      setKernelLabel("Kernel: preview mode");
      return;
    }
    invoke<string>("get_kernel_status")
      .then((status) => {
        setKernelLabel(`Kernel: ${status}`);
        setSystemPromptLiveState({ kernelStatus: status });
      })
      .catch(() => setKernelLabel("Kernel: unavailable"));
  }, []);

  // Keep the AI charter's session-context block current (prompt §10).
  useEffect(() => {
    setSystemPromptLiveState({ experienceLevel: experience.mode });
  }, [experience.mode]);

  // UI chrome commands: the shell owns the AI sidebar, the status bar, and the
  // notifications popover. Window commands go to the native side (guarded).
  useEffect(() => {
    const offs = [
      onCommand("ui:toggle-ai-sidebar", () => setAiSidebarCollapsed((value) => !value)),
      onCommand("ui:toggle-status-bar", () => setStatusBarVisible((value) => !value)),
      onCommand("ui:toggle-notifications", toggleNotifications),
      onCommand("ui:toggle-command-palette", () => setPaletteOpen((open) => !open)),
      onCommand("window:minimize", () => void windowControl("minimize")),
      onCommand("window:maximize-toggle", () => void windowControl("maximize-toggle")),
      onCommand("window:close", () => void windowControl("close")),
    ];
    return () => offs.forEach((off) => off());
  }, [toggleNotifications]);

  // Keyboard shortcuts. Ctrl+K opens the palette; Ctrl+O / Ctrl+S / Ctrl+N
  // resolve through the same command registry the menus use, so the shell
  // honours exactly the same shortcuts the menu items display.
  // F1 opens CONTEXT-sensitive help for the active route (benchmark parity
  // with SolidWorks/Inventor: help lands on the article for what you are
  // doing, and inside help F1 is left to the browser).
  useEffect(() => {
    const onF1 = (e: KeyboardEvent) => {
      if (e.key !== "F1") return;
      e.preventDefault();
      const route = window.location.hash.replace(/^#/, "") || window.location.pathname;
      if (isHelpRoute(route)) return;
      navigate(contextHelpPath(route));
    };
    window.addEventListener("keydown", onF1);
    return () => window.removeEventListener("keydown", onF1);
  }, [navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const shortcut = shortcutFromKeyboardEvent(e);
      const command = shortcut ? commandByShortcut(shortcut) : undefined;
      if (!command) return;
      if (command.action?.kind === "openCommandPalette") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (command.id === "file.save") {
        // D0: Ctrl+S invokes the ONE authoritative save action directly —
        // no navigation, no DOM simulation.
        e.preventDefault();
        saveCurrentProject("current").catch((error: unknown) => {
          useNotifications.getState().push("error", "Save failed", String(error));
        });
      } else if (command.action?.kind === "navigate") {
        e.preventDefault();
        navigate(command.action.to);
      } else if (command.action?.kind === "command") {
        // Take the keystroke only when a handler is mounted for it — otherwise
        // the browser keeps its native behaviour (Ctrl+A select-all on help
        // pages, the platform clipboard for Ctrl+C/X/V) instead of us
        // preventDefault-ing a dispatch nobody honours.
        if (!shouldInterceptAction(command.action)) return;
        e.preventDefault();
        dispatchCommand(command.action.event);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  // The routed content scrolls HERE (`.shell-content` is the persistent
  // overflow container); ScrollTopOnRouteChange keeps navigation from
  // inheriting the previous route's scroll offset (D1.4 manual-gate blocker).
  const shellContentRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className={`application-shell ${aiSidebarCollapsed ? "ai-sidebar-is-collapsed" : ""}`}>
      <header className="shell-header">
        {/* Row 1 — identity, workspace, primary navigation, quick actions */}
        <div className="shell-row shell-row-top">
          <Link to={APPLICATION_HOME_ROUTE} className="shell-brand" aria-label="ZylForge engineering home">
            <img className="shell-brand-mark" src={markUrl} alt="" aria-hidden="true" />
            <span className="shell-brand-name">ZylForge</span>
          </Link>

          <ProjectSwitcher />
          {projectStatusLabel && (
            <span
              className="context-chip shell-project-status"
              title={
                projectStatus.dirty
                  ? "Unsaved engineering changes — the current state differs from the last save"
                  : "Project matches the last saved engineering state"
              }
            >
              {projectStatusLabel}
            </span>
          )}
          <MainNavigation />

          <div className="shell-actions">
            <button
              className="shell-icon-btn"
              disabled={!canUndo}
              onClick={() => dispatchCommand({ kind: "edit:undo" })}
              title={canUndo ? `Undo: ${undoDescription ?? "previous state"}` : "Nothing to undo"}
              aria-label="Undo"
            >
              ↶
            </button>
            <button
              className="shell-icon-btn"
              disabled={!canRedo}
              onClick={() => dispatchCommand({ kind: "edit:redo" })}
              title={canRedo ? `Redo: ${redoDescription ?? "next state"}` : "Nothing to redo"}
              aria-label="Redo"
            >
              ↷
            </button>
            <ThemeSelector />
            <ExperienceModeSwitcher />
            <Notifications />
            {authentication.isAuthenticated ? (
              <button className="shell-auth-btn" onClick={signOut} title="Sign out">
                {authentication.displayName ?? authentication.email ?? "Account"} &middot; Sign out
              </button>
            ) : (
              <Link className="shell-auth-btn" to="/auth/signin" title="Sign in">
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Row 2 — command menus, live context chips, native window controls */}
        <div className="shell-row shell-row-bottom">
          <ApplicationMenu onOpenCommandPalette={() => setPaletteOpen(true)} />
          <div className="shell-context-chips" aria-label="Runtime context">
            <span className="context-chip" title="OCCT geometry kernel — live in the desktop app">{kernelLabel}</span>
            <span className="context-chip" title="Current unit system">Units: {unitsLabel}</span>
            <span className="context-chip" title="Current workspace">{workspaceName}</span>
          </div>
          <div className="shell-window-controls" role="group" aria-label="Window controls">
            <button type="button" className="window-control" onClick={() => void windowControl("minimize")} aria-label="Minimize window" title="Minimize">—</button>
            <button type="button" className="window-control" onClick={() => void windowControl("maximize-toggle")} aria-label="Maximize or restore window" title="Maximize / restore">□</button>
            <button type="button" className="window-control window-control-close" onClick={() => void windowControl("close")} aria-label="Close window" title="Close">✕</button>
          </div>
        </div>
      </header>

      <div className="shell-content" ref={shellContentRef}>
        <ScrollTopOnRouteChange targetRef={shellContentRef} />
        <ErrorBoundary label="This screen">
          <Outlet />
        </ErrorBoundary>
      </div>

      <AIContextSidebar collapsed={aiSidebarCollapsed} onToggle={() => setAiSidebarCollapsed((value) => !value)} />

      {statusBarVisible && <StatusBar />}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      {/* The VISIBLE half of pushNotification: errors and events surface
          on-screen (bottom-right) in addition to the bell. Without this, a
          refused action (e.g. Save As with no project session) was a badge
          increment the user never saw — the D1.4 manual-gate "silent
          nothing". */}
      <NotificationToasts />
    </div>
  );
}

export default ApplicationShell;
