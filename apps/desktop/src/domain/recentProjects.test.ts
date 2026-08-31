import { describe, expect, it } from "vitest";
import { parseRecentProjects } from "./recentProjects";

describe("recent project IPC contract", () => {
  it("parses only validated native entries", () => {
    expect(parseRecentProjects(JSON.stringify([
      { project_id: "p1", display_name: "Bracket", path: "C:/bracket.zylforge.json", last_opened_unix_ms: 10, schema_version: 2 },
      { project_id: "", display_name: "invalid", path: "C:/bad", last_opened_unix_ms: 10, schema_version: 2 },
    ]))).toEqual([{
      projectId: "p1",
      displayName: "Bracket",
      path: "C:/bracket.zylforge.json",
      lastOpenedUnixMs: 10,
      schemaVersion: 2,
    }]);
  });

  it("treats malformed or non-array responses as an empty recent list", () => {
    expect(parseRecentProjects("not-json")).toEqual([]);
    expect(parseRecentProjects(JSON.stringify({ entries: [] }))).toEqual([]);
  });
});
