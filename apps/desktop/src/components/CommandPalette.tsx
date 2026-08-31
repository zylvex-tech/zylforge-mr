import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PALETTE_COMMANDS as REGISTERED_PALETTE_COMMANDS } from "../domain/productRegistry";

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

export type PaletteCommand = { label: string; to: string };

export const PALETTE_COMMANDS: PaletteCommand[] = REGISTERED_PALETTE_COMMANDS
  .filter(({ placement }) => placement === "Go" || placement === "Help")
  .map(({ label, action }) => ({
  label,
  to: action?.kind === "navigate" ? action.to : "",
})).filter((command) => command.to);

/**
 * Case-insensitive substring match on the command label. Pure so the search
 * contract is unit-testable without rendering the dialog — the previous input
 * only looked like it searched (no filtering was wired), which this replaces.
 */
export function filterCommands(commands: PaletteCommand[], query: string): PaletteCommand[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return commands;
  return commands.filter((command) => command.label.toLowerCase().includes(needle));
}

function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const results = useMemo(() => filterCommands(PALETTE_COMMANDS, query), [query]);

  // Reset the search and highlight every time the palette (re)opens so it never
  // reappears carrying a stale query from a previous invocation.
  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  // Keep the highlight inside the filtered range as the result count shrinks.
  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(0, results.length - 1)));
  }, [results.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) go(target.to);
    }
  };

  const activeId = results[activeIndex] ? `cmd-opt-${activeIndex}` : undefined;

  return (
    <div className="command-palette" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="command-palette-overlay" onClick={onClose}></div>
      <div className="command-palette-modal">
        <input
          type="text"
          className="command-palette-input"
          placeholder="Search commands..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKeyDown}
          role="combobox"
          aria-expanded
          aria-controls="command-palette-results"
          aria-activedescendant={activeId}
          autoFocus
        />
        <div className="command-palette-results" id="command-palette-results" role="listbox">
          {results.length === 0 ? (
            <div className="command-palette-empty" role="status">
              No commands match “{query.trim()}”
            </div>
          ) : (
            results.map((cmd, index) => (
              <button
                key={cmd.to}
                id={`cmd-opt-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={index === activeIndex ? "command-palette-item active" : "command-palette-item"}
                onClick={() => go(cmd.to)}
                onMouseEnter={() => setActiveIndex(index)}
              >
                {cmd.label}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
