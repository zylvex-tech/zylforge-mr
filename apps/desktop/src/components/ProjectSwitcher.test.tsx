import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProjectSwitcher from "./ProjectSwitcher";

vi.mock("react-router-dom", () => ({
  Link: ({ children, ...props }: { children: ReactNode; [key: string]: unknown }) => <a {...props}>{children}</a>,
  useNavigate: () => vi.fn(),
}));

vi.mock("../contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ workspace: { availableWorkspaces: [], currentWorkspaceId: null } }),
}));

vi.mock("../contexts/AuthenticationContext", () => ({
  useAuthentication: () => ({ authentication: { isAuthenticated: false } }),
}));

// The switcher is real; in this test we stub it to a marker so we can assert
// that the guest button actually opens it (the task mandate: guests must be
// able to create/switch workspaces).
vi.mock("./WorkspaceSwitcher", () => ({
  default: () => <div data-testid="workspace-switcher" />,
}));

describe("ProjectSwitcher", () => {
  afterEach(() => cleanup());

  it("identifies guest work as local demo data instead of implying a production workspace", () => {
    render(<ProjectSwitcher />);

    expect(screen.getByRole("button", { name: /local demo/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /local demo/i }).getAttribute("title")).toContain(
      "Local demo workspace — saved on this device only",
    );
    expect(screen.queryByText("Demo Mode")).toBeNull();
  });

  it("opens the workspace switcher from the guest Local Demo button so guests can create or switch workspaces", () => {
    render(<ProjectSwitcher />);
    expect(screen.queryByTestId("workspace-switcher")).toBeNull();
    // The guest button must not be a dead control — clicking it opens the
    // workspace switcher (same as for signed-in users).
    const guestButton = screen.getByRole("button", { name: /local demo/i });
    fireEvent.click(guestButton);
    expect(screen.getByTestId("workspace-switcher")).toBeTruthy();
  });
});
