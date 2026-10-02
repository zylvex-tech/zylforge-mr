import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

import ApplicationMenu from "./ApplicationMenu";
import { onCommand, useCommandBus } from "../domain/commandBus";

const saveCurrentProjectMock = vi.fn();
vi.mock("../domain/projectSave", () => ({
  saveCurrentProject: (...args: unknown[]) => saveCurrentProjectMock(...args),
}));
saveCurrentProjectMock.mockResolvedValue(undefined);

function openMenu(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

// Menu items render with role="menuitem" inside role="menu"; the triggers are
// plain buttons. Queries below use the real accessible roles.

describe("ApplicationMenu — Command Palette item", () => {
  afterEach(() => {
    cleanup();
    navigateMock.mockClear();
  });

  // Trust bug (Group 1): the "Command Palette" item was labelled IMPLEMENTED but
  // had no `to` and no handler, so it rendered as an enabled-looking control that
  // did nothing. It must now actually open the palette.
  it("renders the Command Palette entry as a real, actionable menuitem", () => {
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    openMenu("Go");
    const item = screen.getByRole("menuitem", { name: /command palette/i });
    expect(item).toBeTruthy();
    expect((item as HTMLButtonElement).disabled).toBe(false);
  });

  it("invokes the palette callback when clicked", () => {
    const onOpen = vi.fn();
    render(<ApplicationMenu onOpenCommandPalette={onOpen} />);
    openMenu("Go");
    fireEvent.click(screen.getByRole("menuitem", { name: /command palette/i }));

    expect(onOpen).toHaveBeenCalledTimes(1);
    // It opens the palette rather than pretending to navigate somewhere.
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("routes real file workflows to the engineering workbench", () => {
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);

    // Each item click closes the menu (it is not hover-locked), so the menu is
    // re-opened before every item — exactly how a user would drive it.
    //
    // D0 semantic change: Save is NO LONGER a navigation — File→Save and
    // File→Save As… invoke the authoritative saveCurrentProject() directly
    // (no routing, no DOM simulation). Save As is asserted in its own test
    // below; here only the still-navigating workflows are checked.
    const fileWorkflows: Array<[RegExp, string]> = [
      [/^New Project/i, "/app/engineering/workbench?zf_action=new"],
      [/^Open Project/i, "/app/engineering/workbench?zf_action=open-project"],
      [/^Import/i, "/app/engineering/workbench?zf_action=import-step"],
      [/^Export/i, "/app/engineering/workbench?zf_action=export-step"],
    ];
    for (const [name, destination] of fileWorkflows) {
      openMenu("File");
      fireEvent.click(screen.getByRole("menuitem", { name }));
      expect(navigateMock).toHaveBeenLastCalledWith(destination);
    }

    expect(navigateMock.mock.calls).toEqual([
      ["/app/engineering/workbench?zf_action=new"],
      ["/app/engineering/workbench?zf_action=open-project"],
      ["/app/engineering/workbench?zf_action=import-step"],
      ["/app/engineering/workbench?zf_action=export-step"],
    ]);
  });

  it("invokes the authoritative save actions for Save and Save As…", () => {
    // Save As is a command-kind item: it is DISABLED until a surface mounts a
    // project:save-as handler (the workbench does). Simulate the mounted
    // workbench exactly as the real app has it.
    const off = onCommand("project:save-as", () => {});
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);

    openMenu("File");
    fireEvent.click(screen.getByRole("menuitem", { name: /^Save$/i }));
    openMenu("File");
    fireEvent.click(screen.getByRole("menuitem", { name: /^Save As…/i }));

    expect(saveCurrentProjectMock).toHaveBeenNthCalledWith(1, "current");
    expect(saveCurrentProjectMock).toHaveBeenNthCalledWith(2, "saveAs");
    // Save must never navigate — it acts, it does not move the user.
    expect(navigateMock).not.toHaveBeenCalled();
    off();
  });

  it("renders Save As… as disabled until a project:save-as handler is mounted (no silent no-op)", () => {
    saveCurrentProjectMock.mockClear();
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    openMenu("File");
    const item = screen.getByRole("menuitem", { name: /^Save As…/i });
    expect(item.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(item);
    expect(saveCurrentProjectMock).not.toHaveBeenCalled();
  });
});

describe("ApplicationMenu — context command gating", () => {
  afterEach(() => {
    cleanup();
    useCommandBus.setState({ listeners: [], handlerCounts: {} });
  });

  it("disables a context command that has no mounted handler (no silent no-op)", () => {
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    const zoom = screen.getByRole("menuitem", { name: /zoom to fit/i }) as HTMLButtonElement;
    expect(zoom.disabled).toBe(true);
    expect(zoom.title).toMatch(/not available/i);
  });

  it("enables a context command once its handler is mounted (as the workbench does)", () => {
    const off = onCommand("viewport:zoom-fit", () => {});
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    const zoom = screen.getByRole("menuitem", { name: /zoom to fit/i }) as HTMLButtonElement;
    expect(zoom.disabled).toBe(false);
    off();
  });

  // P1-1 regression: Cut/Copy/Paste were registered as available commands with
  // no handler anywhere, so they rendered as enabled controls that silently
  // no-oped ("menu deception"). They are PLANNED and must render DISABLED until
  // a real handler is mounted — there is no silent no-op path.
  it("renders Cut/Copy/Paste as disabled while no clipboard handler exists", () => {
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    openMenu("Edit");
    for (const name of [/^Cut$/i, /^Copy$/i, /^Paste$/i]) {
      const item = screen.getByRole("menuitem", { name }) as HTMLButtonElement;
      expect(item.disabled).toBe(true);
      expect(item.title).toMatch(/not available/i);
    }
  });

  it("does not dispatch a clipboard command from a disabled menu item", () => {
    const off = onCommand("edit:copy", () => {
      throw new Error("a handler must not exist in this scenario");
    });
    off(); // mount-then-unmount: count returns to zero → item stays disabled
    render(<ApplicationMenu onOpenCommandPalette={() => {}} />);
    openMenu("Edit");
    const copy = screen.getByRole("menuitem", { name: /^Copy$/i }) as HTMLButtonElement;
    expect(copy.disabled).toBe(true);
    fireEvent.click(copy);
    // Disabled buttons swallow the click; nothing reached a handler.
    expect(useCommandBus.getState().handlerCounts["edit:copy"]).toBeUndefined();
  });
});
