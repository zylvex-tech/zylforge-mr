import { describe, expect, it } from "vitest";
import { commandByShortcut, commandIdsAreUnique, commandRoutesAreRegistered, enabledCommandsHaveActions, PRODUCT_COMMANDS, shortcutFromKeyboardEvent } from "./productRegistry";

describe("product command registry", () => {
  it("does not silently duplicate command identities", () => {
    expect(commandIdsAreUnique()).toBe(true);
  });

  it("gives every user-invokable command an executable action", () => {
    expect(enabledCommandsHaveActions()).toBe(true);
    expect(PRODUCT_COMMANDS.filter((command) => command.status === "DISABLED" || command.status === "BLOCKED").every((command) => !command.action || command.action.kind === "navigate")).toBe(true);
  });

  it("maps keyboard shortcuts to the same registered command actions", () => {
    const shortcut = shortcutFromKeyboardEvent({ ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, key: "o" });
    expect(shortcut).toBe("Ctrl+O");
    expect(commandByShortcut(shortcut!)?.id).toBe("file.open-project");
    expect(commandByShortcut("Ctrl+S")?.id).toBe("file.save");
  });

  it("references only routes present in the route catalog", () => {
    expect(commandRoutesAreRegistered()).toBe(true);
    expect(commandRoutesAreRegistered([{ ...PRODUCT_COMMANDS[0], action: { kind: "navigate", to: "/missing" } }])).toBe(false);
  });

  it("never claims LIVE for the clipboard commands no surface handles", () => {
    // edit.cut/copy/paste have no bus handler anywhere (the menu already grays
    // them via handlerCounts, and the shell must not intercept their keys).
    // Until a real handler exists they stay PLANNED — never an aspirational
    // LIVE claim.
    for (const id of ["edit.cut", "edit.copy", "edit.paste"]) {
      expect(PRODUCT_COMMANDS.find((command) => command.id === id)?.status).toBe("PLANNED");
    }
  });
});
