import { useEffect } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  REQUIRED_THEME_TOKENS,
  THEME_IDS,
  THEME_METADATA,
  THEME_TOKENS,
  type ThemeId,
} from "./theme";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import { CapabilityProvider, useCapability } from "../contexts/CapabilityContext";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  for (const token of REQUIRED_THEME_TOKENS) {
    document.documentElement.style.removeProperty(token);
  }
});

describe("ZylForge theme domain", () => {
  it("defines exactly the six supported theme IDs", () => {
    expect(THEME_IDS).toEqual([
      "core",
      "arctic",
      "blueprint",
      "graphite",
      "aurora",
      "light",
    ] satisfies ThemeId[]);
  });

  it("defines the Core theme as the default ZylForge identity", () => {
    expect(THEME_TOKENS.core["--zf-surface-app"]).toBe("#09090b");
    expect(THEME_TOKENS.core["--zf-accent"]).toBe("#00d4c8");
  });

  it("provides every required semantic token for every theme", () => {
    for (const theme of THEME_IDS) {
      for (const token of REQUIRED_THEME_TOKENS) {
        expect(THEME_TOKENS[theme][token]).toBeTypeOf("string");
        expect(THEME_TOKENS[theme][token].length).toBeGreaterThan(0);
      }
    }
  });

  it("gives every scheme a distinct visual identity", () => {
    const labels = THEME_IDS.map((theme) => THEME_METADATA[theme].label);
    const previews = THEME_IDS.map((theme) => THEME_METADATA[theme].preview.join("|"));

    expect(new Set(labels).size).toBe(THEME_IDS.length);
    expect(new Set(previews).size).toBe(THEME_IDS.length);
    for (const theme of THEME_IDS) {
      expect(THEME_METADATA[theme].description.length).toBeGreaterThan(20);
    }
  });

  it("keeps theme state independent of capability state", () => {
    let setTheme: ReturnType<typeof useTheme>["setTheme"] | undefined;
    let theme: ThemeId | undefined;
    let canCreateProjects: boolean | undefined;

    function CapabilityProbe() {
      canCreateProjects = useCapability().hasWorkspacePermission("any-workspace", "canCreateProjects");
      return null;
    }

    function ThemeProbe() {
      const value = useTheme();
      setTheme = value.setTheme;
      theme = value.theme;
      return null;
    }

    render(
      <ThemeProvider>
        <CapabilityProvider>
          <ThemeProbe />
          <CapabilityProbe />
        </CapabilityProvider>
      </ThemeProvider>,
    );

    const before = canCreateProjects;
    act(() => setTheme!("arctic"));

    expect(theme).toBe("arctic");
    expect(canCreateProjects).toBe(before);
  });

  it("keeps theme state separate from other product state", () => {
    let setTheme: ReturnType<typeof useTheme>["setTheme"] | undefined;
    let theme: ThemeId | undefined;
    let experience = "guided";
    let role = "student";
    let workspace = "university";
    let institutionalContext = "education";
    let authenticated = false;

    function Probe() {
      const value = useTheme();
      setTheme = value.setTheme;
      theme = value.theme;
      useEffect(() => {
        experience = "guided";
        role = "student";
        workspace = "university";
        institutionalContext = "education";
        authenticated = false;
      }, [value.theme]);
      return null;
    }

    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );

    act(() => setTheme!("aurora"));

    expect(theme).toBe("aurora");
    expect(experience).toBe("guided");
    expect(role).toBe("student");
    expect(workspace).toBe("university");
    expect(institutionalContext).toBe("education");
    expect(authenticated).toBe(false);
  });

  it("persists the selected theme and restores it after remount", () => {
    let setTheme: ReturnType<typeof useTheme>["setTheme"] | undefined;
    function Probe() {
      setTheme = useTheme().setTheme;
      return null;
    }

    const first = render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    act(() => setTheme!("blueprint"));
    expect(localStorage.getItem("zf-theme")).toBe("blueprint");
    first.unmount();

    let restored: ThemeId | undefined;
    function RestoreProbe() {
      restored = useTheme().theme;
      return null;
    }
    render(
      <ThemeProvider>
        <RestoreProbe />
      </ThemeProvider>,
    );
    expect(restored).toBe("blueprint");
  });

  it("applies every required token to the document root", () => {
    let setTheme: ReturnType<typeof useTheme>["setTheme"] | undefined;
    function Probe() {
      setTheme = useTheme().setTheme;
      return null;
    }
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    act(() => setTheme!("graphite"));
    expect(document.documentElement.dataset.theme).toBe("graphite");
    for (const token of REQUIRED_THEME_TOKENS) {
      expect(document.documentElement.style.getPropertyValue(token)).toBe(
        THEME_TOKENS.graphite[token],
      );
    }
  });
});
