import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

// The workspace context hydrates from localStorage on mount; clear it so every
// test starts from a fresh first-run state.
function clearStorage(): void {
  localStorage.removeItem("zylforge-workspace");
}

function WorkspaceHarness() {
  const { workspace, createWorkspace, setCurrentWorkspace } = useWorkspace();
  return (
    <div>
      <span data-testid="count">{workspace.availableWorkspaces.length}</span>
      <span data-testid="current">{workspace.currentWorkspaceId ?? "none"}</span>
      <span data-testid="names">{workspace.availableWorkspaces.map((w) => w.name).join("|")}</span>
      <button
        data-testid="create"
        onClick={() => createWorkspace("Team Alpha", "collaborative")}
      >
        create
      </button>
      <button data-testid="switch" onClick={() => setCurrentWorkspace("missing-id")}>switch</button>
    </div>
  );
}

describe("WorkspaceContext — real createWorkspace", () => {
  afterEach(() => {
    cleanup();
    clearStorage();
  });

  it("hydrates a default personal workspace on first run", () => {
    render(
      <WorkspaceProvider>
        <WorkspaceHarness />
      </WorkspaceProvider>,
    );
    expect(screen.getByTestId("count").textContent).toBe("1");
    expect(screen.getByTestId("names").textContent).toContain("Personal Engineering");
    expect(screen.getByTestId("current").textContent).not.toBe("none");
  });

  it("creates a workspace synchronously, switches to it, and persists it", () => {
    render(
      <WorkspaceProvider>
        <WorkspaceHarness />
      </WorkspaceProvider>,
    );
    const before = screen.getByTestId("current").textContent;
    act(() => {
      screen.getByTestId("create").click();
    });
    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getByTestId("names").textContent).toContain("Team Alpha");
    const after = screen.getByTestId("current").textContent;
    expect(after).not.toBe(before);
    expect(after).not.toBe("none");
    const persisted = JSON.parse(localStorage.getItem("zylforge-workspace") ?? "{}");
    expect(persisted.availableWorkspaces.map((w: { name: string }) => w.name)).toContain("Team Alpha");
  });

  it("persists across remounts (localStorage-backed)", () => {
    const first = render(
      <WorkspaceProvider>
        <WorkspaceHarness />
      </WorkspaceProvider>,
    );
    act(() => {
      screen.getByTestId("create").click();
    });
    first.unmount();

    render(
      <WorkspaceProvider>
        <WorkspaceHarness />
      </WorkspaceProvider>,
    );
    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getByTestId("names").textContent).toContain("Team Alpha");
  });
});
