import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// The desktop app is local-first: cold boot enters the real engineering
// workbench without requiring a hosted identity session.
export const DESKTOP_BOOT_ROUTE = "/app/engineering/workbench";

// Whether this fresh webview JS context has already been booted to the
// workbench. Module-scoped so the redirect fires exactly once per genuine
// launch (a fresh page load re-runs this module with the flag reset), and
// never on in-session route changes or React Fast-Refresh remounts — the user
// stays wherever they navigate after boot.
let desktopBootHandled = false;

/** Test-only: reset the once-per-process boot guard between cases. */
export function __resetDesktopBootGuard(): void {
  desktopBootHandled = false;
}

/**
 * Decide where a desktop cold-boot should land. Returns null when nothing
 * should happen — the browser build (no kernel), or a session that already
 * booted. Pure so the boot policy is unit-testable without a router.
 */
export function desktopBootTarget(
  hasTauriInternals: boolean,
  alreadyBooted: boolean,
): string | null {
  if (!hasTauriInternals || alreadyBooted) {
    return null;
  }
  return DESKTOP_BOOT_ROUTE;
}

/**
 * Guarantees the desktop app lands on the live Engineering Workbench on every
 * fresh launch, regardless of any route WebView2 may restore from a previous
 * session (the `/` → bootTarget redirect only fires for an empty/root hash, so
 * a restored `#/app/...` fragment would otherwise strand the user on a stale
 * screen). Renders nothing; the user can navigate freely afterward. The
 * browser build is intentionally untouched — the kernel is desktop-only.
 */
export default function DesktopBootRedirect(): null {
  const navigate = useNavigate();
  useEffect(() => {
    const target = desktopBootTarget(
      "__TAURI_INTERNALS__" in window,
      desktopBootHandled,
    );
    if (!target) {
      return;
    }
    desktopBootHandled = true;
    navigate(target, { replace: true });
  }, [navigate]);
  return null;
}
