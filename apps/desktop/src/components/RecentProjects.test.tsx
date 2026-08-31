import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import RecentProjects from "./RecentProjects";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const nativeEntry = JSON.stringify([{
  project_id: "project-1",
  display_name: "Bracket",
  path: "C:/projects/bracket.zylforge.json",
  last_opened_unix_ms: 1_787_316_000_000,
  schema_version: 2,
}]);

describe("RecentProjects", () => {
  beforeEach(() => vi.mocked(invoke).mockReset());
  afterEach(cleanup);

  it("loads native metadata and requests opening through the workbench", async () => {
    vi.mocked(invoke).mockResolvedValueOnce(nativeEntry);
    const onOpen = vi.fn();
    render(<RecentProjects enabled onOpen={onOpen} />);

    fireEvent.click(await screen.findByRole("button", { name: /open recent project bracket/i }));
    expect(onOpen).toHaveBeenCalledWith("C:/projects/bracket.zylforge.json");
  });

  it("removes metadata without deleting the project", async () => {
    vi.mocked(invoke).mockResolvedValueOnce(nativeEntry).mockResolvedValueOnce(undefined);
    render(<RecentProjects enabled onOpen={() => undefined} />);

    fireEvent.click(await screen.findByRole("button", { name: /remove bracket from recent projects/i }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("remove_recent_project", { projectId: "project-1" }));
    expect(await screen.findByText("No recent projects")).toBeTruthy();
  });

  it("clears recent-project history", async () => {
    vi.mocked(invoke).mockResolvedValueOnce(nativeEntry).mockResolvedValueOnce(undefined);
    render(<RecentProjects enabled onOpen={() => undefined} />);
    fireEvent.click(await screen.findByRole("button", { name: /clear recent project history/i }));
    expect(await screen.findByText("No recent projects")).toBeTruthy();
  });

  it("reports native load failures explicitly", async () => {
    vi.mocked(invoke).mockRejectedValueOnce(new Error("app data unavailable"));
    render(<RecentProjects enabled onOpen={() => undefined} />);
    expect((await screen.findByRole("alert")).textContent).toContain("Could not load recent projects");
  });
});
