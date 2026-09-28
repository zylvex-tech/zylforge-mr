import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

import CommandPalette, { PALETTE_COMMANDS, filterCommands } from "./CommandPalette";

describe("filterCommands", () => {
  it("returns every command for an empty or whitespace query", () => {
    expect(filterCommands(PALETTE_COMMANDS, "")).toHaveLength(PALETTE_COMMANDS.length);
    expect(filterCommands(PALETTE_COMMANDS, "   ")).toHaveLength(PALETTE_COMMANDS.length);
  });

  it("matches case-insensitively on any part of the label", () => {
    const matches = filterCommands(PALETTE_COMMANDS, "WORKBENCH");
    expect(matches).toEqual([
      { label: "Go to Engineering Workbench", to: "/app/engineering/workbench" },
    ]);
  });

  it("returns nothing when no label contains the query", () => {
    expect(filterCommands(PALETTE_COMMANDS, "nonexistent-command")).toEqual([]);
  });

  it("advertises every live product surface as an executable palette command", () => {
    expect(filterCommands(PALETTE_COMMANDS, "education")).toEqual([
      { label: "Go to Education", to: "/app/education" },
      { label: "Go to Engineering Education", to: "/app/education/engineering" },
    ]);
    expect(filterCommands(PALETTE_COMMANDS, "immersive")).toEqual([
      { label: "Go to Immersive", to: "/app/xr" },
    ]);
  });
});

describe("CommandPalette", () => {
  afterEach(() => {
    cleanup();
    navigateMock.mockClear();
  });

  it("renders nothing while closed", () => {
    const { container } = render(<CommandPalette open={false} onClose={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it("filters the visible commands as the user types", () => {
    render(<CommandPalette open onClose={() => {}} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "workbench" } });

    expect(screen.getByText("Go to Engineering Workbench")).toBeTruthy();
    expect(screen.queryByText("Go to Workspace")).toBeNull();
  });

  it("shows an honest empty state when nothing matches", () => {
    render(<CommandPalette open onClose={() => {}} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });

    expect(screen.getByRole("status").textContent).toContain("No commands match");
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("activates the highlighted result on Enter and closes", () => {
    const onClose = vi.fn();
    render(<CommandPalette open onClose={onClose} />);
    const input = screen.getByRole("combobox");

    // Narrow to a single result, then commit it with the keyboard only.
    fireEvent.change(input, { target: { value: "workbench" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(navigateMock).toHaveBeenCalledWith("/app/engineering/workbench");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("moves the highlight with the arrow keys before committing", () => {
    render(<CommandPalette open onClose={() => {}} />);
    const input = screen.getByRole("combobox");

    // Full list: ArrowDown moves from the first command to the second.
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(navigateMock).toHaveBeenCalledWith(PALETTE_COMMANDS[1].to);
  });
});
