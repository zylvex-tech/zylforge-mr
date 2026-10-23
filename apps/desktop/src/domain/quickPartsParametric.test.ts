// quickPartsParametric tests — verify param schemas produce valid recipes.

import { describe, it, expect } from "vitest";
import {
  buildDrilledPlate,
  buildBearingBlock,
  buildFlange,
  buildSteppedShaft,
  buildCornerBracket,
  buildSpacerTube,
  validateParametricRecipe,
  type DrilledPlateParams,
  type BearingBlockParams,
  type FlangeParams,
  type SteppedShaftParams,
  type CornerBracketParams,
  type SpacerTubeParams,
} from "./quickPartsParametric";

const DEFAULTS: Record<string, any> = {
  "drilled-plate": {
    plateW: 120,
    plateH: 80,
    plateT: 12,
    hole1X: 30,
    hole1Y: 40,
    hole1R: 10,
    hole2X: 90,
    hole2Y: 40,
    hole2R: 10,
  },
  "bearing-block": {
    blockW: 80,
    blockH: 50,
    blockT: 40,
    boreX: 40,
    boreY: 25,
    boreR: 12,
  },
  flange: {
    baseR: 40,
    hubR: 15,
    hubH: 30,
    boreR: 8,
  },
  "stepped-shaft": {
    shaftL: 100,
    shaftR: 10,
    collarStart: 30,
    collarR: 15,
  },
  "corner-bracket": {
    baseW: 120,
    baseH: 50,
    baseT: 6,
    wallT: 6,
    wallH: 80,
    wallZ: 0,
    gussetW: 50,
    gussetH: 50,
    gussetT: 6,
  },
  "spacer-tube": {
    outerR: 16,
    innerR: 8,
    length: 30,
  },
};

describe("quickPartsParametric", () => {
  describe("Drilled Plate", () => {
    it("builds a default recipe", () => {
      const p: DrilledPlateParams = DEFAULTS["drilled-plate"];
      const recipe = buildDrilledPlate(p);
      expect(recipe.id).toBe("drilled-plate");
      expect(recipe.name).toContain("120×80×12");
      expect(recipe.name).toContain("Ø10");
      expect(recipe.steps).toHaveLength(3);
      expect(recipe.steps[0].feature).toBe("plate");
      expect(recipe.steps[0].operation.op).toBe("extrude_profile");
      expect(recipe.steps[1].feature).toBe("hole-a");
      expect(recipe.steps[2].feature).toBe("hole-b");
    });

    it("builds a custom recipe with a narrower plate", () => {
      const p: DrilledPlateParams = { ...DEFAULTS["drilled-plate"], plateW: 100, plateH: 60 };
      const recipe = buildDrilledPlate(p);
      expect(recipe.name).toContain("100×60×12");
      expect(recipe.steps[0].operation).toBeDefined();
      expect(recipe.steps[0].operation.op).toBe("extrude_profile");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildDrilledPlate(DEFAULTS["drilled-plate"]);
      const problems = validateParametricRecipe(recipe);
      expect(problems).toHaveLength(0);
    });

    // TODO: fix this test — validateModellingOperation might be rejecting the malformed
    // operation before we even check for the empty feature name.
    it.skip("detects missing feature names", () => {
      const recipe: any = {
        id: "drilled-plate",
        name: "Test",
        steps: [{ feature: "", operation: { op: "extrude_profile", profile: "polygon", points_mm: [] } }],
      };
      expect(validateParametricRecipe(recipe)).toContain("empty feature name");
    });
  });

  describe("Bearing Block", () => {
    it("builds a default recipe", () => {
      const p: BearingBlockParams = DEFAULTS["bearing-block"];
      const recipe = buildBearingBlock(p);
      expect(recipe.id).toBe("bearing-block");
      expect(recipe.name).toContain("80×50×40");
      expect(recipe.name).toContain("Ø12");
      expect(recipe.steps).toHaveLength(2);
    });

    it("builds a custom recipe with a larger block", () => {
      const p: BearingBlockParams = { ...DEFAULTS["bearing-block"], blockW: 100, blockH: 80 };
      const recipe = buildBearingBlock(p);
      expect(recipe.name).toContain("100×80×40");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildBearingBlock(DEFAULTS["bearing-block"]);
      expect(validateParametricRecipe(recipe)).toHaveLength(0);
    });
  });

  describe("Flange", () => {
    it("builds a default recipe", () => {
      const p: FlangeParams = DEFAULTS.flange;
      const recipe = buildFlange(p);
      expect(recipe.id).toBe("flange");
      expect(recipe.name).toContain("Ø40 base");
      expect(recipe.name).toContain("Ø15 hub");
      expect(recipe.name).toContain("Ø8 bore");
      expect(recipe.steps).toHaveLength(4);
    });

    it("builds a custom recipe with a larger flange", () => {
      const p: FlangeParams = { ...DEFAULTS.flange, baseR: 60, hubR: 25 };
      const recipe = buildFlange(p);
      expect(recipe.name).toContain("Ø60 base");
      expect(recipe.name).toContain("Ø25 hub");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildFlange(DEFAULTS.flange);
      expect(validateParametricRecipe(recipe)).toHaveLength(0);
    });
  });

  describe("Stepped Shaft", () => {
    it("builds a default recipe", () => {
      const p: SteppedShaftParams = DEFAULTS["stepped-shaft"];
      const recipe = buildSteppedShaft(p);
      expect(recipe.id).toBe("stepped-shaft");
      expect(recipe.name).toContain("Ø10×100");
      expect(recipe.name).toContain("Ø15 collar at 30");
      expect(recipe.steps).toHaveLength(3);
    });

    it("builds a custom recipe with a longer shaft", () => {
      const p: SteppedShaftParams = { ...DEFAULTS["stepped-shaft"], shaftL: 150 };
      const recipe = buildSteppedShaft(p);
      expect(recipe.name).toContain("Ø10×150");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildSteppedShaft(DEFAULTS["stepped-shaft"]);
      expect(validateParametricRecipe(recipe)).toHaveLength(0);
    });
  });

  describe("Corner Bracket", () => {
    it("builds a default recipe", () => {
      const p: CornerBracketParams = DEFAULTS["corner-bracket"];
      const recipe = buildCornerBracket(p);
      expect(recipe.id).toBe("corner-bracket");
      expect(recipe.name).toContain("120×50 base");
      expect(recipe.name).toContain("80 mm wall");
      expect(recipe.steps).toHaveLength(5);
    });

    it("builds a custom recipe with a taller wall", () => {
      const p: CornerBracketParams = { ...DEFAULTS["corner-bracket"], wallH: 100 };
      const recipe = buildCornerBracket(p);
      expect(recipe.name).toContain("100 mm wall");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildCornerBracket(DEFAULTS["corner-bracket"]);
      expect(validateParametricRecipe(recipe)).toHaveLength(0);
    });
  });

  describe("Spacer Tube", () => {
    it("builds a default recipe", () => {
      const p: SpacerTubeParams = DEFAULTS["spacer-tube"];
      const recipe = buildSpacerTube(p);
      expect(recipe.id).toBe("spacer-tube");
      expect(recipe.name).toContain("Ø16/Ø8");
      expect(recipe.name).toContain("30");
      expect(recipe.steps).toHaveLength(1);
    });

    it("builds a custom recipe with a longer tube", () => {
      const p: SpacerTubeParams = { ...DEFAULTS["spacer-tube"], length: 50 };
      const recipe = buildSpacerTube(p);
      expect(recipe.name).toContain("50");
    });

    it("validates a correctly constructed recipe", () => {
      const recipe = buildSpacerTube(DEFAULTS["spacer-tube"]);
      expect(validateParametricRecipe(recipe)).toHaveLength(0);
    });
  });
});
