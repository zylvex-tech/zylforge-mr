import { cleanup, render } from "@testing-library/react";
import { act } from "react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { createRef } from "react";
import ScrollTopOnRouteChange from "./ScrollTopOnRouteChange";

/**
 * Regression: the D1.4 owner manual persistence gate was BLOCKED because the
 * persistent `.shell-content` scroll container retained the workbench's scroll
 * offset across navigation — the sketch route opened with its toolbar 217px
 * above the fold (buttons present in the DOM, visually unreachable) at a
 * 1550×830 window. Navigation must reset the shell scroll.
 */

afterEach(cleanup);

// React 18 act() support in this environment.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness(): React.ReactElement {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("/app/engineering/sketch")}>go-sketch</button>
      <button onClick={() => navigate("/app/engineering/workbench")}>go-workbench</button>
      <Routes>
        <Route path="/app/engineering/sketch" element={<div>sketch route</div>} />
        <Route path="/app/engineering/workbench" element={<div>workbench route</div>} />
      </Routes>
    </>
  );
}

describe("ScrollTopOnRouteChange — the shell never inherits another route's scroll", () => {
  it("resets the container scroll when the route changes", () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText } = render(
      <MemoryRouter initialEntries={["/app/engineering/workbench"]}>
        {/* The scroll container, pre-scrolled as the workbench would leave it. */}
        <div ref={ref} data-testid="shell-scroll" style={{ overflow: "auto", height: 100 }}>
          <ScrollTopOnRouteChange targetRef={ref} />
          <Harness />
          <div style={{ height: 2000 }}>tall content</div>
        </div>
      </MemoryRouter>,
    );
    const container = getByText("tall content").parentElement as HTMLDivElement;
    act(() => {
      container.scrollTop = 217; // the observed off-screen toolbar offset
    });
    expect(container.scrollTop).toBe(217);

    act(() => {
      getByText("go-sketch").click();
    });
    // The route changed: the scroll container MUST be back at the top, so the
    // sketch toolbar (the first thing in the route) is on screen.
    expect(container.scrollTop).toBe(0);
  });

  it("resets again on every subsequent navigation (not just the first mount)", () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText } = render(
      <MemoryRouter initialEntries={["/app/engineering/sketch"]}>
        <div ref={ref} style={{ overflow: "auto", height: 100 }}>
          <ScrollTopOnRouteChange targetRef={ref} />
          <Harness />
          <div style={{ height: 2000 }}>tall content</div>
        </div>
      </MemoryRouter>,
    );
    const container = getByText("tall content").parentElement as HTMLDivElement;
    act(() => {
      getByText("go-workbench").click();
    });
    // The user scrolls the workbench after arriving.
    act(() => {
      container.scrollTop = 500;
    });
    expect(container.scrollTop).toBe(500);
    act(() => {
      getByText("go-sketch").click();
    });
    expect(container.scrollTop).toBe(0);
  });

  it("does nothing while the route is unchanged (user scroll is respected)", () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText } = render(
      <MemoryRouter initialEntries={["/app/engineering/sketch"]}>
        <div ref={ref} style={{ overflow: "auto", height: 100 }}>
          <ScrollTopOnRouteChange targetRef={ref} />
          <Harness />
          <div style={{ height: 2000 }}>tall content</div>
        </div>
      </MemoryRouter>,
    );
    const container = getByText("tall content").parentElement as HTMLDivElement;
    act(() => {
      container.scrollTop = 120;
    });
    // No navigation happened; the effect must not fight the user's scroll.
    expect(container.scrollTop).toBe(120);
  });
});
