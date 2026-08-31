import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));
vi.mock("../contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({
    workspace: { availableWorkspaces: [], currentWorkspaceId: null },
    setCurrentWorkspace: vi.fn(),
    addWorkspace: vi.fn(),
    createWorkspace: vi.fn((name: string) => ({ id: "created-1", name, type: "personal", ownerId: "local-user", memberCount: 1, plan: "free", createdAt: new Date() })),
    getWorkspaceRole: vi.fn(),
  }),
}));
vi.mock("../contexts/AuthenticationContext", () => ({ useAuthentication: () => ({ authentication: { userId: null } }) }));
vi.mock("../contexts/CapabilityContext", () => ({ useCapability: () => ({ hasWorkspacePermission: () => true }) }));

import WorkspaceSwitcher from "./WorkspaceSwitcher";

describe("WorkspaceSwitcher", () => {
  afterEach(cleanup);

  it("dismisses when the user clicks outside the dialog", () => {
    const onClose = vi.fn();
    render(<WorkspaceSwitcher onClose={onClose} />);
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open when the user interacts inside the dialog", () => {
    const onClose = vi.fn();
    render(<WorkspaceSwitcher onClose={onClose} />);
    fireEvent.pointerDown(screen.getByRole("heading", { name: "Switch Workspace" }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
