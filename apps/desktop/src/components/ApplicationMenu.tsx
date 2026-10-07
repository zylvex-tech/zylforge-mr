import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  commandsForMenu,
  type MenuPlacement,
  type ProductCommand,
} from "../domain/productRegistry";
import { dispatchCommand, useCommandBus } from "../domain/commandBus";
import { saveCurrentProject } from "../domain/projectSave";
import { pushNotification } from "../domain/notifications";

export const MENU_ORDER: readonly MenuPlacement[] = ["File", "Edit", "Selection", "View", "Go", "Run", "Tools", "Window", "Help"];

function ApplicationMenu({ onOpenCommandPalette }: { onOpenCommandPalette: () => void }) {
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<MenuPlacement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Reactive: re-renders when a screen mounts/unmounts its command handlers, so
  // context commands enable/disable as the user navigates.
  const handlerCounts = useCommandBus((state) => state.handlerCounts);

  // A command-kind item is available only when a handler is currently mounted
  // for its event (e.g. the engineering workbench owns viewport/geometry
  // commands). navigate / command-palette items are always available. A
  // disabled item never dispatches — there is no silent no-op.
  const isItemDisabled = (item: ProductCommand): boolean => {
    if (item.status === "DISABLED" || item.status === "BLOCKED") return true;
    if (item.action?.kind === "command") {
      return (handlerCounts[item.action.event.kind] ?? 0) === 0;
    }
    return false;
  };

  // Close on outside click / Escape. Menus are click-to-open AND keyboard
  // operable — never hover-only, never uncloseable.
  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const invokeItem = (item: ProductCommand) => {
    if (isItemDisabled(item)) return;
    setOpenMenu(null);
    if (item.action?.kind === "openCommandPalette") {
      onOpenCommandPalette();
    } else if (item.id === "file.save") {
      // D0: File→Save invokes the ONE authoritative save action directly —
      // no navigation, no DOM simulation.
      void saveCurrentProject("current").catch((error: unknown) => {
        pushNotification("error", "Save failed", String(error));
      });
    } else if (item.id === "file.save-as") {
      // D0: File→Save As… — same authoritative path, ask-for-destination mode.
      void saveCurrentProject("saveAs").catch((error: unknown) => {
        pushNotification("error", "Save As failed", String(error));
      });
    } else if (item.action?.kind === "navigate") {
      navigate(item.action.to);
    } else if (item.action?.kind === "command") {
      dispatchCommand(item.action.event);
    }
  };

  const onMenuTriggerKeyDown = (menu: MenuPlacement) => (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpenMenu(openMenu === menu ? null : menu);
    } else if (event.key === "ArrowRight") {
      const next = MENU_ORDER[(MENU_ORDER.indexOf(menu) + 1) % MENU_ORDER.length];
      setOpenMenu(next);
    } else if (event.key === "ArrowLeft") {
      const prev = MENU_ORDER[(MENU_ORDER.indexOf(menu) - 1 + MENU_ORDER.length) % MENU_ORDER.length];
      setOpenMenu(prev);
    }
  };

  const onItemKeyDown = (item: ProductCommand) => (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      invokeItem(item);
    } else if (event.key === "Escape") {
      setOpenMenu(null);
    }
  };

  const menus = MENU_ORDER.map((label) => ({ label, items: commandsForMenu(label) }));

  return (
    <div className="application-menu" ref={rootRef}>
      <nav className="menu-bar" aria-label="Application menu">
        {menus.map((menu) => {
          const isOpen = openMenu === menu.label;
          const isEmpty = menu.items.length === 0;
          return (
            <div className={`menu${isOpen ? " open" : ""}`} key={menu.label}>
              <button
                className="menu-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                disabled={isEmpty}
                title={isEmpty ? "No commands in this menu yet" : undefined}
                onClick={() => setOpenMenu(isOpen ? null : menu.label)}
                onKeyDown={onMenuTriggerKeyDown(menu.label)}
              >
                {menu.label}
              </button>
              {isOpen && !isEmpty && (
                <div
                  className="menu-dropdown"
                  role="menu"
                  ref={(el) => {
                    // The dropdown is a scroll container (max-height). Open it
                    // at the TOP every time: a retained scroll offset hid the
                    // first items (Workspace…Sketch) behind the fold, which
                    // read as "the Go menu has no Sketch" (owner retest #4).
                    if (el) el.scrollTop = 0;
                  }}
                >
                  {menu.items.map((item: ProductCommand) => {
                    const disabled = isItemDisabled(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        className={`menu-item${disabled ? " menu-item-disabled" : ""}`}
                        aria-label={item.label}
                        aria-disabled={disabled}
                        disabled={disabled}
                        title={disabled ? "Not available in this context" : undefined}
                        onClick={() => invokeItem(item)}
                        onKeyDown={onItemKeyDown(item)}
                      >
                        <span className="menu-item-label">{item.label}</span>
                        {item.shortcut && <span className="menu-item-shortcut">{item.shortcut}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export default ApplicationMenu;
