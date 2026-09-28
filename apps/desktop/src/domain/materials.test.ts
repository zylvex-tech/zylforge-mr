import { describe, expect, it } from "vitest";
import { MATERIALS, costForMass, materialById, materialsByGroup, massForVolume, searchMaterials } from "./materials";

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STANDARD_TOKEN = /(?:ASTM|ISO|SAE|MIL)/;
const ALL_GROUPS = [
  "steel", "stainless", "aluminum", "titanium", "nickel", "copper",
  "cast-iron", "magnesium", "zinc", "tool-steel", "carbide", "plastic", "composite",
] as const;

describe("engineering material library", () => {
  it("contains exactly 68 materials with unique kebab-case ids and non-empty names", () => {
    expect(MATERIALS).toHaveLength(68);
    const ids = MATERIALS.map((material) => material.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const material of MATERIALS) {
      expect(material.id).toMatch(KEBAB_CASE);
      expect(material.name.trim().length).toBeGreaterThan(0);
    }
  });

  it("keeps every numeric property finite and inside the physical sanity ranges", () => {
    for (const material of MATERIALS) {
      expect(Number.isFinite(material.density_g_cm3)).toBe(true);
      expect(material.density_g_cm3).toBeGreaterThanOrEqual(0.9);
      expect(material.density_g_cm3).toBeLessThanOrEqual(19);

      expect(Number.isFinite(material.yield_strength_mpa)).toBe(true);
      expect(material.yield_strength_mpa).toBeGreaterThanOrEqual(15);
      expect(material.yield_strength_mpa).toBeLessThanOrEqual(3000);
      expect(Number.isFinite(material.ultimate_tensile_strength_mpa)).toBe(true);
      expect(material.ultimate_tensile_strength_mpa).toBeGreaterThanOrEqual(material.yield_strength_mpa);

      expect(Number.isFinite(material.elastic_modulus_gpa)).toBe(true);
      expect(material.elastic_modulus_gpa).toBeGreaterThanOrEqual(0.2);
      // Cemented carbides genuinely reach ~600 GPa, so the ceiling accommodates them.
      expect(material.elastic_modulus_gpa).toBeLessThanOrEqual(650);

      expect(Number.isFinite(material.poisson_ratio)).toBe(true);
      expect(material.poisson_ratio).toBeGreaterThanOrEqual(0.2);
      expect(material.poisson_ratio).toBeLessThanOrEqual(0.45);

      expect(Number.isFinite(material.thermal_conductivity_w_mk)).toBe(true);
      expect(material.thermal_conductivity_w_mk).toBeGreaterThanOrEqual(0.1);
      expect(material.thermal_conductivity_w_mk).toBeLessThanOrEqual(420);

      expect(Number.isFinite(material.cte_um_m_k)).toBe(true);
      expect(material.cte_um_m_k).toBeGreaterThanOrEqual(5);
      expect(material.cte_um_m_k).toBeLessThanOrEqual(250);
    }
  });

  it("covers every material group", () => {
    for (const group of ALL_GROUPS) {
      expect(materialsByGroup(group).length).toBeGreaterThan(0);
    }
  });

  it("looks materials up by id", () => {
    const a36 = materialById("a36");
    expect(a36?.name).toBe("A36 Structural Steel");
    expect(a36?.designation).toBe("ASTM A36");
    expect(materialById("does-not-exist")).toBeUndefined();
  });

  it("searches case-insensitively across id, name, designation, and group", () => {
    expect(searchMaterials("6061").some((material) => material.id === "6061-t6")).toBe(true);

    const steelIds = MATERIALS.filter((material) => material.group === "steel").map((material) => material.id);
    const steelSearchIds = searchMaterials("steel").map((material) => material.id);
    for (const id of steelIds) {
      expect(steelSearchIds).toContain(id);
    }
  });

  it("cites at least one recognized standard designation for every source", () => {
    for (const material of MATERIALS) {
      expect(material.sources.length).toBeGreaterThan(0);
      for (const source of material.sources) {
        expect(source).toMatch(STANDARD_TOKEN);
      }
    }
  });
});

describe("mass and cost derivation (G1: mass = volume × density)", () => {
  it("derives grams from cm³ × g/cm³ and converts to kilograms correctly (hand calc)", () => {
    const al = materialById("6061-t6");
    expect(al).toBeDefined();

    // Hand calc: 100,000 mm³ = 100 cm³; 100 cm³ × 2.7 g/cm³ = 270 g = 0.27 kg.
    // This is the exact regression that showed 270.000 kg in the workbench
    // (grams displayed as kilograms — a 1000× mass and cost error).
    const volumeCm3 = 100_000 / 1000;
    const massG = massForVolume(al!, volumeCm3);
    expect(massG).toBeCloseTo(270, 9);

    const massKg = massG / 1000;
    expect(massKg).toBeCloseTo(0.27, 12);

    // Material cost: library value 6061-T6 = $2.50/kg × 0.27 kg = $0.675.
    expect(costForMass(al!, massKg)).toBeCloseTo(0.675, 9);
  });

  it("keeps mass monotonic with volume for the default material", () => {
    const al = materialById("6061-t6");
    expect(al).toBeDefined();
    const small = massForVolume(al!, 10);
    const large = massForVolume(al!, 100);
    expect(large).toBeGreaterThan(small);
    expect(large / small).toBeCloseTo(10, 9);
  });
});
