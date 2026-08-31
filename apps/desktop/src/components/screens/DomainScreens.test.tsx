import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
let locationSearch = "";
vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to?: string; [key: string]: unknown }) => (
    <a {...props} href={to}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
  useLocation: () => ({ pathname: "/app/projects", search: locationSearch }),
}));

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(() => Promise.reject(new Error("no kernel in test"))) }));
vi.mock("@tauri-apps/api/path", () => ({ appDataDir: vi.fn(() => Promise.reject(new Error("no app data dir in test"))) }));

import { ProjectsScreen, WorkspaceScreen } from "./DomainScreens";
import { WorkspaceProvider } from "../../contexts/WorkspaceContext";

describe("ProjectsScreen — real project explorer", () => {
  afterEach(() => {
    cleanup();
    navigateMock.mockClear();
    locationSearch = "";
  });

  it("renders the explorer and New Project navigates to the workbench", () => {
    render(<ProjectsScreen />);
    expect(screen.getByRole("heading", { name: "Projects" })).toBeTruthy();
    expect(screen.getByText("Recent projects")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /new project/i }));
    expect(navigateMock).toHaveBeenCalledWith("/app/engineering/workbench?zf_action=open-project");
  });

  it("handles the ?zf_action=new deep link with a real workbench CTA", () => {
    locationSearch = "?zf_action=new";
    render(<ProjectsScreen />);
    expect(screen.getByText(/A project is created in the workbench/)).toBeTruthy();
    const cta = screen.getByRole("link", { name: /start in the workbench/i });
    expect(cta.getAttribute("href")).toContain("/app/engineering/workbench");
  });
});

describe("WorkspaceScreen — local workspaces", () => {
  beforeEach(() => localStorage.removeItem("zylforge-workspace"));
  afterEach(() => {
    cleanup();
    localStorage.removeItem("zylforge-workspace");
    navigateMock.mockClear();
  });

  it("shows the hydrated personal workspace and creates a new one synchronously", () => {
    render(
      <WorkspaceProvider>
        <WorkspaceScreen />
      </WorkspaceProvider>,
    );
    expect(screen.getAllByText(/Personal Engineering/).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("New workspace name"), { target: { value: "Team Alpha" } });
    fireEvent.click(screen.getByRole("button", { name: /create workspace/i }));

    expect(screen.getAllByText(/Team Alpha/).length).toBeGreaterThan(0);
    const persisted = JSON.parse(localStorage.getItem("zylforge-workspace") ?? "{}");
    expect(persisted.availableWorkspaces.map((w: { name: string }) => w.name)).toContain("Team Alpha");
  });
});
