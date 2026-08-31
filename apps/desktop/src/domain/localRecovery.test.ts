import { beforeEach, describe, expect, it } from "vitest";
import {
  clearRecoverySnapshot,
  readRecoverySnapshot,
  saveRecoverySnapshot,
} from "./localRecovery";

describe("local recovery snapshots", () => {
  beforeEach(() => localStorage.clear());

  it("stores only versioned recovery metadata needed to reload through the kernel", () => {
    saveRecoverySnapshot(localStorage, {
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-08-19T12:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
    });

    expect(readRecoverySnapshot(localStorage)).toEqual({
      schemaVersion: 1,
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-08-19T12:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
    });
  });

  it("ignores corrupt or unsupported snapshots instead of blocking the workbench", () => {
    localStorage.setItem("zylforge-local-recovery", "not-json");
    expect(readRecoverySnapshot(localStorage)).toBeNull();

    localStorage.setItem("zylforge-local-recovery", JSON.stringify({ schemaVersion: 99 }));
    expect(readRecoverySnapshot(localStorage)).toBeNull();
  });

  it("clears a dismissed recovery snapshot", () => {
    localStorage.setItem("zylforge-local-recovery", "snapshot");
    clearRecoverySnapshot(localStorage);
    expect(localStorage.getItem("zylforge-local-recovery")).toBeNull();
  });
});
