export type RecentProject = {
  projectId: string;
  displayName: string;
  path: string;
  lastOpenedUnixMs: number;
  schemaVersion: number;
};

export function parseRecentProjects(raw: string): RecentProject[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error();
    return value.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as Record<string, unknown>;
      if (typeof item.project_id !== "string" || !item.project_id
        || typeof item.display_name !== "string" || !item.display_name
        || typeof item.path !== "string" || !item.path
        || typeof item.last_opened_unix_ms !== "number" || !Number.isFinite(item.last_opened_unix_ms)
        || typeof item.schema_version !== "number" || !Number.isInteger(item.schema_version)) return [];
      return [{
        projectId: item.project_id,
        displayName: item.display_name,
        path: item.path,
        lastOpenedUnixMs: item.last_opened_unix_ms,
        schemaVersion: item.schema_version,
      }];
    });
  } catch {
    return [];
  }
}
