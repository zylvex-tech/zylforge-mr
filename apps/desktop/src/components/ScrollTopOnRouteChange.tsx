import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Reset the shell scroll container to the top whenever the route changes.
 *
 * Root cause of the D1.4 manual-gate blocker (2026-10-06): `.shell-content`
 * is a PERSISTENT `overflow: auto` container that wraps the routed Outlet, so
 * it retains the previous route's scroll offset across navigation. The sketch
 * route is taller than the viewport at smaller window sizes (fixed-height
 * canvas + diagnostics blocks), so arriving from a scrolled workbench opened
 * the route with its toolbar 200+ px above the fold — the creation controls
 * were in the DOM but off-screen (observed: toolbar buttons at Y = −217 with
 * the window at 1550×830). Navigating must not inherit arbitrary scroll.
 */
export default function ScrollTopOnRouteChange({
  targetRef,
}: {
  targetRef: React.RefObject<HTMLElement | null>;
}) {
  const { pathname } = useLocation();
  useEffect(() => {
    // scrollTop assignment (not scrollTo) — deterministic under jsdom too.
    if (targetRef.current) targetRef.current.scrollTop = 0;
  }, [pathname, targetRef]);
  return null;
}
