import { describe, expect, it } from "vitest";
import {
  MACHINING_DATA,
  MACHINE_PROFILES,
  TOOL_LIBRARY,
  calculateFeedsAndSpeeds,
  feedMmpm,
  mrrMm3PerMin,
  rpmFromSfm,
  type MaterialFamilyId,
  type OperationKind,
  type ToolMaterial,
} from "./machining";

describe("feeds and speeds math", () => {
  it("rpmFromSfm(300, 6) is ~190.986 (SFM*12/(PI*D))", () => {
    expect(rpmFromSfm(300, 6)).toBeCloseTo(190.986, 2);
  });

  it("feedMmpm(191, 2, 0.05) is 19.1 (rpm*teeth*feedPerTooth)", () => {
    expect(feedMmpm(191, 2, 0.05)).toBeCloseTo(19.1, 2);
  });

  it("mrrMm3PerMin(10, 2, 300) is 6000 (woc*doc*feed)", () => {
    expect(mrrMm3PerMin(10, 2, 300)).toBe(6000);
  });
});

describe("calculateFeedsAndSpeeds", () => {
  it("computes rpm/feed/mrr for aluminum carbide milling from the data table", () => {
    const data = MACHINING_DATA.aluminum.milling.carbide;
    const result = calculateFeedsAndSpeeds({
      family: "aluminum",
      operation: "milling",
      toolMaterial: "carbide",
      toolDiameterMm: 6,
      teeth: 2,
      wocMm: 4,
      docMm: 2,
    });

    expect(result.rpm).toBe(Math.round(rpmFromSfm(data.sfm, 6)));
    expect(result.feedMmpm).toBe(
      Math.round(feedMmpm(result.rpm, 2, data.feedPerToothMm))
    );
    expect(result.mrrMm3PerMin).toBe(4 * 2 * result.feedMmpm);
    expect(result.sfm).toBe(data.sfm);

    expect(result.rpm).toBeGreaterThan(0);
    expect(Number.isFinite(result.rpm)).toBe(true);
    expect(result.feedMmpm).toBeGreaterThan(0);
    expect(Number.isFinite(result.feedMmpm)).toBe(true);
    expect(result.mrrMm3PerMin).not.toBeNull();
    expect(result.mrrMm3PerMin!).toBeGreaterThan(0);
    expect(Number.isFinite(result.mrrMm3PerMin)).toBe(true);

    expect(result.wocRangeMm).not.toBeNull();
    expect(result.docRangeMm).toEqual(data.docRangeMm);
    expect(result.wocRangeMm).toEqual(data.wocRangeMm);
  });

  it("returns null MRR when woc or doc is omitted", () => {
    const result = calculateFeedsAndSpeeds({
      family: "steel",
      operation: "turning",
      toolMaterial: "carbide",
      toolDiameterMm: 12,
      teeth: 1,
    });
    expect(result.mrrMm3PerMin).toBeNull();
    expect(result.wocRangeMm).toBeNull();
  });
});

describe("MACHINING_DATA coverage", () => {
  const families: MaterialFamilyId[] = [
    "steel",
    "stainless",
    "aluminum",
    "titanium",
    "copper",
    "plastic",
    "magnesium",
    "tool-steel",
  ];
  const operations: OperationKind[] = ["turning", "milling", "drilling"];
  const toolMaterials: ToolMaterial[] = ["HSS", "carbide"];

  it("covers all 8 families x 3 operations x 2 tool materials (48 entries)", () => {
    let count = 0;
    for (const family of families) {
      for (const operation of operations) {
        for (const toolMaterial of toolMaterials) {
          const params = MACHINING_DATA[family][operation][toolMaterial];
          expect(params).toBeDefined();
          count++;
        }
      }
    }
    expect(count).toBe(48);
  });

  it("has positive SFM, positive feed, and valid doc ranges everywhere", () => {
    for (const family of families) {
      for (const operation of operations) {
        for (const toolMaterial of toolMaterials) {
          const params = MACHINING_DATA[family][operation][toolMaterial];
          expect(params.sfm).toBeGreaterThan(0);
          expect(params.feedPerToothMm).toBeGreaterThan(0);
          expect(params.docRangeMm[0]).toBeLessThanOrEqual(params.docRangeMm[1]);
          expect(params.docRangeMm[1]).toBeGreaterThan(0);
        }
      }
    }
  });

  it("gives milling a woc range and turning/drilling null woc", () => {
    for (const family of families) {
      for (const toolMaterial of toolMaterials) {
        expect(MACHINING_DATA[family].milling[toolMaterial].wocRangeMm).not.toBeNull();
        expect(MACHINING_DATA[family].turning[toolMaterial].wocRangeMm).toBeNull();
        expect(MACHINING_DATA[family].drilling[toolMaterial].wocRangeMm).toBeNull();
      }
    }
  });
});

describe("MACHINE_PROFILES", () => {
  it("has exactly 5 entries with unique ids and positive specs", () => {
    expect(MACHINE_PROFILES).toHaveLength(5);
    const ids = new Set(MACHINE_PROFILES.map((p) => p.id));
    expect(ids.size).toBe(5);

    for (const profile of MACHINE_PROFILES) {
      expect(profile.workEnvelopeMm.length).toBe(3);
      for (const dim of profile.workEnvelopeMm) {
        expect(dim).toBeGreaterThan(0);
      }
      expect(profile.spindleRpmMax).toBeGreaterThanOrEqual(0);
      expect(profile.feedRateMmpmMax).toBeGreaterThan(0);
    }
  });

  it("plasma and laser have no spindle; mill and lathe do", () => {
    const plasma = MACHINE_PROFILES.find((p) => p.kind === "plasma");
    const laser = MACHINE_PROFILES.find((p) => p.kind === "laser");
    expect(plasma?.spindleRpmMax).toBe(0);
    expect(laser?.spindleRpmMax).toBe(0);

    for (const profile of MACHINE_PROFILES) {
      if (profile.kind === "mill" || profile.kind === "lathe") {
        expect(profile.spindleRpmMax).toBeGreaterThan(0);
      }
    }
  });
});

describe("TOOL_LIBRARY", () => {
  it("has at least 4 tools with non-empty ascending diameters", () => {
    expect(TOOL_LIBRARY.length).toBeGreaterThanOrEqual(4);
    for (const tool of TOOL_LIBRARY) {
      expect(tool.diametersMm.length).toBeGreaterThan(0);
      for (let i = 1; i < tool.diametersMm.length; i++) {
        expect(tool.diametersMm[i]).toBeGreaterThanOrEqual(tool.diametersMm[i - 1]);
      }
    }
  });
});
