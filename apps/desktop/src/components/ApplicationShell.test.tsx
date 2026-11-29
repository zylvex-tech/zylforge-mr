// P2-6: the shell owns the global keyboard contract (Ctrl+K palette, Ctrl+S
// save, route shortcuts, and the guard that leaves native Ctrl+A/C/X/V alone
// when no viewport handler is mounted). This test pins those behaviours
// without mounting the real routed screens.
import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  saveCurrentProject: vi.fn(() => Promise.resolve()),
  dispatchCommand: vi.fn(),
  shouldInterceptAction: vi.fn(() => false),
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mocks.navigate };
});

vi.mock("../domain/ai/chatStore", () => ({ setSystemPromptLiveState: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(() => Promise.reject(new Error("preview"))) }));
vi.mock("../contexts/ExperienceContext", () => ({
  useExperience: () => ({ experience: { mode: "professional" } }),
}));
vi.mock("../contexts/AuthenticationContext", () => ({
  useAuthentication: () => ({ authentication: { signedIn: false }, signOut: vi.fn() }),
}));
vi.mock("../contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({
    workspace: { availableWorkspaces: [], currentWorkspaceId: null },
  }),
}));
vi.mock("../domain/notifications", () => {
  const push = vi.fn();
  const state = { push, toggleOpen: vi.fn(), open: false };
  const hook = (selector?: (value: typeof state) => unknown) =>
    selector ? selector(state) : state;
  hook.getState = () => state;
  return { useNotifications: hook };
});
vi.mock("../hooks/useUndoRedo", () => ({
  useUndoRedo: () => ({
    canUndo: false,
    canRedo: false,
    undoDescription: null,
    redoDescription: null,
  }),
}));
vi.mock("../domain/projectStatus", () => {
  const store = Object.assign(
    () => ({ projectName: null, dirty: false }),
    { getState: () => ({ refresh: vi.fn(() => Promise.resolve()) }) },
  );
  return { useProjectStatusStore: store };
});
vi.mock("../domain/projectSave", () => ({ saveCurrentProject: mocks.saveCurrentProject }));
vi.mock("../domain/commandBus", () => ({
  onCommand: vi.fn(() => () => undefined),
  dispatchCommand: mocks.dispatchCommand,
  shouldInterceptAction: mocks.shouldInterceptAction,
}));

// The routed chrome is irrelevant here; stub it so the shell renders alone.
vi.mock("./ScrollTopOnRouteChange", () => ({ default: () => null }));
vi.mock("./NotificationToasts", () => ({ default: () => null }));
vi.mock("./MainNavigation", () => ({ default: () => null }));
vi.mock("./ProjectSwitcher", () => ({ default: () => null }));
vi.mock("./ApplicationMenu", () => ({ default: () => null }));
vi.mock("./Notifications", () => ({ default: () => null }));
vi.mock("./StatusBar", () => ({ default: () => null }));
vi.mock("./ExperienceModeSwitcher", () => ({ default: () => null }));
vi.mock("./ThemeSelector", () => ({ default: () => null }));
vi.mock("./ErrorBoundary", () => ({
  default: ({ children }: { children?: unknown }) => <>{children}</>,
}));
vi.mock("./AIContextSidebar", () => ({ default: () => null }));
vi.mock("./CommandPalette", () => ({
  default: ({ open }: { open: boolean }) => (
    <div data-testid="palette-state">{String(open)}</div>
  ),
}));

import ApplicationShell from "./ApplicationShell";

function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

function renderShell() {
  render(
    <MemoryRouter>
      <ApplicationShell />
    </MemoryRouter>,
  );
}

describe("ApplicationShell keyboard contract", () => {
  beforeEach(() => {
    mocks.navigate.mockClear();
    mocks.saveCurrentProject.mockClear();
    mocks.dispatchCommand.mockClear();
    mocks.shouldInterceptAction.mockReset();
    mocks.shouldInterceptAction.mockReturnValue(false);
  });
  afterEach(cleanup);

  it("toggles the command palette on Ctrl+K", () => {
    renderShell();
    expect(screen.getByTestId("palette-state").textContent).toBe("false");
    press("k", { ctrlKey: true });
    expect(screen.getByTestId("palette-state").textContent).toBe("true");
    press("k", { ctrlKey: true });
    expect(screen.getByTestId("palette-state").textContent).toBe("false");
  });

  it("routes Ctrl+S through the authoritative save action", () => {
    renderShell();
    const event = press("s", { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(mocks.saveCurrentProject).toHaveBeenCalledWith("current");
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it("navigates on a route shortcut (Ctrl+N)", () => {
    renderShell();
    const event = press("n", { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(mocks.navigate).toHaveBeenCalledWith("/app/engineering/workbench?zf_action=new");
  });

  it("leaves Ctrl+A native when no viewport handler is mounted", () => {
    renderShell();
    mocks.shouldInterceptAction.mockReturnValue(false);
    const event = press("a", { ctrlKey: true });
    expect(event.defaultPrevented).toBe(false);
    expect(mocks.dispatchCommand).not.toHaveBeenCalled();
  });

  it("intercepts Ctrl+A only when a viewport handler is mounted", () => {
    renderShell();
    mocks.shouldInterceptAction.mockReturnValue(true);
    const event = press("a", { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(mocks.dispatchCommand).toHaveBeenCalledWith({ kind: "selection:select-all" });
  });
});
