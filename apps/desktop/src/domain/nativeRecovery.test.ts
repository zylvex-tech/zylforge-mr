import { describe, expect, it } from "vitest";
import { buildNativeRecoverySnapshot, parseNativeRecoverySnapshots } from "./nativeRecovery";

describe("native recovery contract", () => {
  it("round trips bounded engineering metadata", () => {
    const raw = buildNativeRecoverySnapshot({ projectId: "p1", projectName: "Bracket", sourcePath: "C:/bracket.step", sourceFile: "bracket.step", savedAt: "2026-08-21T12:00:00.000Z", volumeMm3: 6000, areaMm2: 2200, faceCount: 6, edgeCount: 12, isWatertight: true });
    expect(parseNativeRecoverySnapshots(`{"snapshots":[${raw}],"corrupt_count":1}`)).toMatchObject({ corruptCount: 1, snapshots: [{ projectId: "p1", dirtyState: "DIRTY", faceCount: 6 }] });
  });

  it("rejects malformed snapshots", () => {
    expect(parseNativeRecoverySnapshots('{"snapshots":[{"schema_version":1}],"corrupt_count":0}').snapshots).toEqual([]);
  });
});
