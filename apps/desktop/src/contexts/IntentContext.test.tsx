import { useEffect } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { IntentId } from "../domain/firstInteraction";
import { IntentProvider, useIntent } from "./IntentContext";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function Probe({ onIntent }: { onIntent: (intent: IntentId | null) => void }) {
  const { intent } = useIntent();
  useEffect(() => {
    onIntent(intent);
  }, [intent, onIntent]);
  return null;
}

describe("IntentContext", () => {
  it("persists an intent under its own storage key, independent of role/theme", () => {
    let setIntent: ReturnType<typeof useIntent>["setIntent"] | undefined;
    const seen: Array<IntentId | null> = [];

    function SetterProbe() {
      setIntent = useIntent().setIntent;
      return null;
    }

    render(
      <IntentProvider>
        <SetterProbe />
        <Probe onIntent={(v) => seen.push(v)} />
      </IntentProvider>,
    );

    act(() => setIntent!("learn"));
    expect(localStorage.getItem("zylforge-intent")).toBe('"learn"');
    expect(seen[seen.length - 1]).toBe("learn");
  });

  it("restores the persisted intent after remount (reload behavior)", () => {
    localStorage.setItem("zylforge-intent", '"research"');

    let restored: IntentId | null = null;

    function RestoreProbe() {
      restored = useIntent().intent;
      return null;
    }

    render(
      <IntentProvider>
        <RestoreProbe />
      </IntentProvider>,
    );

    expect(restored).toBe("research");
  });

  it("clears the persisted intent when cleared", () => {
    let setIntent: ReturnType<typeof useIntent>["setIntent"] | undefined;
    let clearIntent: ReturnType<typeof useIntent>["clearIntent"] | undefined;

    function SetterProbe() {
      const value = useIntent();
      setIntent = value.setIntent;
      clearIntent = value.clearIntent;
      return null;
    }

    render(
      <IntentProvider>
        <SetterProbe />
      </IntentProvider>,
    );

    act(() => {
      setIntent!("design");
      clearIntent!();
    });

    expect(localStorage.getItem("zylforge-intent")).toBeNull();
  });
});