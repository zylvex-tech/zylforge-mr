import { useRef } from "react";
import { THEME_METADATA, useTheme } from "../contexts/ThemeContext";
import { THEME_TOKENS } from "../domain/theme";
import type { ThemeId } from "../domain/theme";

/** Mini UI preview showing representative elements for a theme. */
function ThemePreviewCard({ themeId }: { themeId: ThemeId }) {
  const tokens = THEME_TOKENS[themeId];
  return (
    <div
      className="theme-preview-card"
      style={{
        backgroundColor: tokens["--zf-surface-app"],
        border: `1px solid ${tokens["--zf-border-default"]}`,
        borderRadius: 6,
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 4,
        minWidth: 140,
      }}
    >
      {/* Title bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            backgroundColor: tokens["--zf-accent"],
          }}
        />
        <span
          style={{
            fontSize: 9,
            fontWeight: 600,
            color: tokens["--zf-text-primary"],
            fontFamily: "inherit",
          }}
        >
          {THEME_METADATA[themeId].label}
        </span>
      </div>
      {/* Panel */}
      <div
        style={{
          backgroundColor: tokens["--zf-surface-panel"],
          borderRadius: 3,
          padding: "4px 6px",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <span style={{ fontSize: 7, color: tokens["--zf-text-secondary"] }}>
          Panel surface
        </span>
        <div style={{ display: "flex", gap: 2 }}>
          <div
            style={{
              width: 20,
              height: 8,
              borderRadius: 2,
              backgroundColor: tokens["--zf-accent"],
            }}
          />
          <div
            style={{
              width: 20,
              height: 8,
              borderRadius: 2,
              border: `1px solid ${tokens["--zf-border-default"]}`,
              backgroundColor: tokens["--zf-surface-panel-raised"],
            }}
          />
        </div>
      </div>
      {/* Status row */}
      <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            backgroundColor: tokens["--zf-status-success"],
          }}
        />
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            backgroundColor: tokens["--zf-status-warning"],
          }}
        />
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            backgroundColor: tokens["--zf-status-error"],
          }}
        />
        <span style={{ fontSize: 7, color: tokens["--zf-text-muted"] }}>
          Status
        </span>
      </div>
    </div>
  );
}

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
                className={`theme-option ${selected ? "theme-option-selected" : ""}`}
                aria-pressed={selected}
                onClick={() => {
                  setTheme(themeId);
                  detailsRef.current?.removeAttribute("open");
                }}
              >
                <ThemePreviewCard themeId={themeId} />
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
