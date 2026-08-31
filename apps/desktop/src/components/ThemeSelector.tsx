import { useRef } from "react";
import { THEME_METADATA, useTheme } from "../contexts/ThemeContext";

function ThemeSelector() {
  const { theme, themes, setTheme } = useTheme();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const activeTheme = THEME_METADATA[theme];

  return (
    <details className="theme-selector" ref={detailsRef}>
      <summary aria-label={`Color scheme: ${activeTheme.label}`}>
        <span className="theme-selector-swatch" aria-hidden="true">
          {activeTheme.preview.map((color) => (
            <span key={color} style={{ backgroundColor: color }} />
          ))}
        </span>
        <span className="theme-selector-current">{activeTheme.shortLabel}</span>
        <span className="theme-selector-chevron" aria-hidden="true">⌄</span>
      </summary>

      <div className="theme-menu" role="group" aria-label="Choose a color scheme">
        <div className="theme-menu-header">
          <span className="theme-menu-eyebrow">Interface color</span>
          <strong>Six precision environments</strong>
          <span>Semantic validation colors remain consistent across every scheme.</span>
        </div>
        <div className="theme-menu-grid">
          {themes.map((themeId) => {
            const metadata = THEME_METADATA[themeId];
            const selected = themeId === theme;
            return (
              <button
                key={themeId}
                type="button"
                className="theme-option"
                aria-pressed={selected}
                onClick={() => {
                  setTheme(themeId);
                  detailsRef.current?.removeAttribute("open");
                }}
              >
                <span className="theme-option-preview" aria-hidden="true">
                  <span style={{ backgroundColor: metadata.preview[0] }} />
                  <span style={{ backgroundColor: metadata.preview[1] }} />
                  <span style={{ backgroundColor: metadata.preview[2] }} />
                </span>
                <span className="theme-option-copy">
                  <strong>{metadata.label}</strong>
                  <span>{metadata.description}</span>
                </span>
                <span className="theme-option-check" aria-hidden="true">
                  {selected ? "✓" : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </details>
  );
}

export default ThemeSelector;
