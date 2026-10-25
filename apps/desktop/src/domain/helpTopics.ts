// helpTopics — F1 context-sensitive help routing.
//
// SolidWorks/Inventor answer F1 with the page for whatever you are doing.
// This maps the app's active route (and, where relevant, the active tool) to
// the help article that explains it, so pressing F1 anywhere lands on real
// content instead of a generic index. Routes without a specific article fall
// back to the section's overview page — never to nothing.

/** Route prefix → help article path (under /help/). Longest prefix wins.
 *  Every target is a REAL article in src/docs/help/ — an F1 that lands on
 *  "planned, not published" is a broken promise. */
const ROUTE_HELP: ReadonlyArray<{ prefix: string; help: string }> = [
  { prefix: "/app/engineering/sketch", help: "/help/user-guide/cad" },
  { prefix: "/app/engineering/modelling", help: "/help/user-guide/modelling-operations" },
  { prefix: "/app/engineering/viewport", help: "/help/user-guide/geometry" },
  { prefix: "/app/engineering/production", help: "/help/user-guide/cam" },
  { prefix: "/app/engineering/package", help: "/help/user-guide/cad" },
  { prefix: "/app/engineering", help: "/help/user-guide/cad" },
  { prefix: "/app/education", help: "/help/user-guide/education" },
  { prefix: "/app/learn", help: "/help/user-guide/education" },
  { prefix: "/app/institution", help: "/help/user-guide/education" },
  { prefix: "/app/ai", help: "/help/user-guide/ai" },
  { prefix: "/app/settings", help: "/help/user-guide/settings" },
  { prefix: "/app/projects", help: "/help/user-guide/projects" },
  { prefix: "/app/workspace", help: "/help/user-guide/workspace" },
  { prefix: "/app", help: "/help/user-guide/workspace" },
  { prefix: "/help", help: "/help/tutorials" },
];

/**
 * The help article for an active route, or the Help hub when nothing
 * specific matches. `tool` optionally sharpens the target (e.g. the active
 * modelling op id) — reserved for per-tool mapping as tools grow.
 */
export function contextHelpPath(route: string, _tool?: string): string {
  const match = ROUTE_HELP.filter((entry) => route.startsWith(entry.prefix)).sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )[0];
  return match?.help ?? "/help/tutorials";
}

/** Route prefixes that already ARE help pages — F1 there should stay put. */
export function isHelpRoute(route: string): boolean {
  return route === "/help" || route.startsWith("/help/");
}
