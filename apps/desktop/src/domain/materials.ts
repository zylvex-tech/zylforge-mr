export type MaterialGroup = "steel" | "aluminum" | "titanium" | "copper" | "plastic" | "composite" | "magnesium" | "zinc" | "tool-steel";
export type MaterialCostTier = "low" | "medium" | "high" | "premium";

export type EngineeringMaterial = {
  id: string;                    // kebab-case, unique, e.g. "a36"
  name: string;                  // human name, e.g. "A36 Structural Steel"
  designation: string;           // e.g. "ASTM A36"
  group: MaterialGroup;
  density_g_cm3: number;
  yield_strength_mpa: number;
  ultimate_tensile_strength_mpa: number;
  elastic_modulus_gpa: number;
  poisson_ratio: number;
  thermal_conductivity_w_mk: number;
  cte_um_m_k: number;            // coefficient of thermal expansion, µm/(m·K)
  cost_tier: MaterialCostTier;
  sources: string[];             // ASTM/ISO designations
};

// Curated engineering material library. Values are typical published
// properties for the named condition/temper (e.g. 4140 quenched & tempered,
// C11000 annealed, CFRP uni-directional at 60% fiber volume).
export const MATERIALS: readonly EngineeringMaterial[] = [
  // ---- Steels ----
  { id: "a36", name: "A36 Structural Steel", designation: "ASTM A36", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 250, ultimate_tensile_strength_mpa: 400, elastic_modulus_gpa: 200, poisson_ratio: 0.26, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A36"] },
  { id: "1018", name: "1018 Carbon Steel", designation: "ASTM A108", group: "steel", density_g_cm3: 7.87, yield_strength_mpa: 370, ultimate_tensile_strength_mpa: 440, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A108"] },
  { id: "1045", name: "1045 Medium Carbon Steel", designation: "ASTM A29", group: "steel", density_g_cm3: 7.87, yield_strength_mpa: 450, ultimate_tensile_strength_mpa: 585, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A29"] },
  { id: "4140", name: "4140 Alloy Steel (Q&T 20-25 HRC)", designation: "ASTM A29", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 660, ultimate_tensile_strength_mpa: 850, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 42.6, cte_um_m_k: 12.3, cost_tier: "medium", sources: ["ASTM A29"] },
  { id: "304-stainless", name: "304 Stainless Steel", designation: "ASTM A240", group: "steel", density_g_cm3: 8.0, yield_strength_mpa: 215, ultimate_tensile_strength_mpa: 505, elastic_modulus_gpa: 193, poisson_ratio: 0.29, thermal_conductivity_w_mk: 16.2, cte_um_m_k: 17.2, cost_tier: "high", sources: ["ASTM A240"] },
  { id: "316-stainless", name: "316 Stainless Steel", designation: "ASTM A240", group: "steel", density_g_cm3: 8.0, yield_strength_mpa: 205, ultimate_tensile_strength_mpa: 515, elastic_modulus_gpa: 193, poisson_ratio: 0.29, thermal_conductivity_w_mk: 16.3, cte_um_m_k: 16.0, cost_tier: "high", sources: ["ASTM A240"] },

  // ---- Aluminum ----
  { id: "6061-t6", name: "6061-T6 Aluminum Alloy", designation: "ASTM B221", group: "aluminum", density_g_cm3: 2.7, yield_strength_mpa: 276, ultimate_tensile_strength_mpa: 310, elastic_modulus_gpa: 68.9, poisson_ratio: 0.33, thermal_conductivity_w_mk: 167, cte_um_m_k: 23.6, cost_tier: "medium", sources: ["ASTM B221"] },
  { id: "7075-t6", name: "7075-T6 Aluminum Alloy", designation: "ASTM B211", group: "aluminum", density_g_cm3: 2.81, yield_strength_mpa: 503, ultimate_tensile_strength_mpa: 572, elastic_modulus_gpa: 71.7, poisson_ratio: 0.33, thermal_conductivity_w_mk: 130, cte_um_m_k: 23.6, cost_tier: "high", sources: ["ASTM B211"] },
  { id: "5052-h32", name: "5052-H32 Aluminum Alloy", designation: "ASTM B209", group: "aluminum", density_g_cm3: 2.68, yield_strength_mpa: 193, ultimate_tensile_strength_mpa: 228, elastic_modulus_gpa: 70.3, poisson_ratio: 0.33, thermal_conductivity_w_mk: 138, cte_um_m_k: 23.8, cost_tier: "medium", sources: ["ASTM B209"] },

  // ---- Titanium ----
  { id: "ti-6al-4v", name: "Ti-6Al-4V Titanium Alloy", designation: "ASTM B265 Grade 5", group: "titanium", density_g_cm3: 4.43, yield_strength_mpa: 880, ultimate_tensile_strength_mpa: 950, elastic_modulus_gpa: 113.8, poisson_ratio: 0.342, thermal_conductivity_w_mk: 6.7, cte_um_m_k: 8.6, cost_tier: "premium", sources: ["ASTM B265 Grade 5"] },

  // ---- Copper ----
  { id: "c11000", name: "C11000 ETP Copper", designation: "ASTM B187", group: "copper", density_g_cm3: 8.89, yield_strength_mpa: 70, ultimate_tensile_strength_mpa: 220, elastic_modulus_gpa: 117, poisson_ratio: 0.34, thermal_conductivity_w_mk: 391, cte_um_m_k: 17.0, cost_tier: "high", sources: ["ASTM B187"] },
  { id: "c93200", name: "C93200 Bearing Bronze", designation: "SAE 660", group: "copper", density_g_cm3: 8.93, yield_strength_mpa: 125, ultimate_tensile_strength_mpa: 240, elastic_modulus_gpa: 100, poisson_ratio: 0.34, thermal_conductivity_w_mk: 59, cte_um_m_k: 18.0, cost_tier: "high", sources: ["SAE 660"] },
  { id: "c36000", name: "C36000 Free-Cutting Brass", designation: "ASTM B16", group: "copper", density_g_cm3: 8.49, yield_strength_mpa: 200, ultimate_tensile_strength_mpa: 345, elastic_modulus_gpa: 97, poisson_ratio: 0.34, thermal_conductivity_w_mk: 115, cte_um_m_k: 20.5, cost_tier: "medium", sources: ["ASTM B16"] },

  // ---- Plastics ----
  { id: "abs", name: "ABS (Acrylonitrile Butadiene Styrene)", designation: "ISO 2580", group: "plastic", density_g_cm3: 1.05, yield_strength_mpa: 40, ultimate_tensile_strength_mpa: 40, elastic_modulus_gpa: 2.3, poisson_ratio: 0.35, thermal_conductivity_w_mk: 0.17, cte_um_m_k: 90, cost_tier: "low", sources: ["ISO 2580"] },
  { id: "polycarbonate", name: "Polycarbonate (PC)", designation: "ISO 7391", group: "plastic", density_g_cm3: 1.2, yield_strength_mpa: 62, ultimate_tensile_strength_mpa: 62, elastic_modulus_gpa: 2.4, poisson_ratio: 0.37, thermal_conductivity_w_mk: 0.2, cte_um_m_k: 70, cost_tier: "medium", sources: ["ISO 7391"] },
  { id: "nylon-66", name: "Nylon 6/6", designation: "ASTM D4066", group: "plastic", density_g_cm3: 1.14, yield_strength_mpa: 82, ultimate_tensile_strength_mpa: 82, elastic_modulus_gpa: 2.9, poisson_ratio: 0.39, thermal_conductivity_w_mk: 0.25, cte_um_m_k: 80, cost_tier: "medium", sources: ["ASTM D4066"] },
  { id: "pom", name: "POM (Acetal / Delrin)", designation: "ISO 9988", group: "plastic", density_g_cm3: 1.42, yield_strength_mpa: 71, ultimate_tensile_strength_mpa: 71, elastic_modulus_gpa: 3.1, poisson_ratio: 0.35, thermal_conductivity_w_mk: 0.3, cte_um_m_k: 110, cost_tier: "medium", sources: ["ISO 9988"] },
  { id: "ptfe", name: "PTFE (Polytetrafluoroethylene)", designation: "ASTM D4894", group: "plastic", density_g_cm3: 2.17, yield_strength_mpa: 15.2, ultimate_tensile_strength_mpa: 27, elastic_modulus_gpa: 0.5, poisson_ratio: 0.4, thermal_conductivity_w_mk: 0.25, cte_um_m_k: 135, cost_tier: "medium", sources: ["ASTM D4894"] },

  // ---- Composites ----
  { id: "g10", name: "G10 Fiberglass Laminate", designation: "MIL-I-24768", group: "composite", density_g_cm3: 1.8, yield_strength_mpa: 240, ultimate_tensile_strength_mpa: 262, elastic_modulus_gpa: 17, poisson_ratio: 0.23, thermal_conductivity_w_mk: 0.29, cte_um_m_k: 11, cost_tier: "medium", sources: ["MIL-I-24768"] },
  { id: "carbon-fiber-laminate", name: "Carbon Fiber Laminate (UD, 60% Vf)", designation: "MIL-HDBK-17", group: "composite", density_g_cm3: 1.58, yield_strength_mpa: 1500, ultimate_tensile_strength_mpa: 1800, elastic_modulus_gpa: 135, poisson_ratio: 0.3, thermal_conductivity_w_mk: 6.5, cte_um_m_k: 30, cost_tier: "premium", sources: ["ASTM D3039", "MIL-HDBK-17"] },

  // ---- Magnesium ----
  { id: "az31b", name: "AZ31B Magnesium Alloy", designation: "ASTM B90", group: "magnesium", density_g_cm3: 1.77, yield_strength_mpa: 200, ultimate_tensile_strength_mpa: 290, elastic_modulus_gpa: 45, poisson_ratio: 0.35, thermal_conductivity_w_mk: 96, cte_um_m_k: 26, cost_tier: "high", sources: ["ASTM B90"] },

  // ---- Zinc ----
  { id: "za-8", name: "ZA-8 Zinc-Aluminum Alloy", designation: "ASTM B86", group: "zinc", density_g_cm3: 6.3, yield_strength_mpa: 220, ultimate_tensile_strength_mpa: 365, elastic_modulus_gpa: 85, poisson_ratio: 0.27, thermal_conductivity_w_mk: 115, cte_um_m_k: 23.2, cost_tier: "low", sources: ["ASTM B86"] },

  // ---- Tool steels ----
  { id: "d2", name: "D2 Cold Work Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.7, yield_strength_mpa: 1780, ultimate_tensile_strength_mpa: 2200, elastic_modulus_gpa: 210, poisson_ratio: 0.3, thermal_conductivity_w_mk: 20, cte_um_m_k: 10.4, cost_tier: "high", sources: ["ASTM A681"] },
  { id: "h13", name: "H13 Hot Work Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.8, yield_strength_mpa: 1379, ultimate_tensile_strength_mpa: 1655, elastic_modulus_gpa: 215, poisson_ratio: 0.3, thermal_conductivity_w_mk: 28.6, cte_um_m_k: 11.9, cost_tier: "high", sources: ["ASTM A681"] },
];

export function materialById(id: string): EngineeringMaterial | undefined {
  return MATERIALS.find((material) => material.id === id);
}

export function materialsByGroup(group: MaterialGroup): EngineeringMaterial[] {
  return MATERIALS.filter((material) => material.group === group);
}

export function searchMaterials(query: string): EngineeringMaterial[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [];
  return MATERIALS.filter((material) =>
    material.id.toLowerCase().includes(needle) ||
    material.name.toLowerCase().includes(needle) ||
    material.designation.toLowerCase().includes(needle) ||
    material.group.toLowerCase().includes(needle),
  );
}
