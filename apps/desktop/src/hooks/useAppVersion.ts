import { useEffect, useState } from "react";

/**
 * Loads the canonical application version from the Tauri backend via the
 * `get_app_version` command, which reads the Rust workspace version at build
 * time. This is the single source of truth for the version shown in the UI.
 *
 * Falls back to the provided default when invoke is unavailable (e.g. running
 * in a plain browser or a non-Tauri test environment) so the component still
 * renders without crashing.
 */
export function useAppVersion(fallback = "0.1.0") {
  const [version, setVersion] = useState(fallback);

  useEffect(() => {
    let alive = true;
    import("@tauri-apps/api/core")
      .then(({ invoke }) => invoke<string>("get_app_version"))
      .then((v) => {
        if (alive && typeof v === "string" && v.length > 0) setVersion(v);
      })
      .catch(() => {
        /* invoke unavailable (non-Tauri context) — keep fallback */
      });
    return () => {
      alive = false;
    };
  }, []);

  return version;
}