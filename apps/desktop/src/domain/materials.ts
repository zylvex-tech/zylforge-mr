export type MaterialGroup =
  | "steel"
  | "stainless"
  | "aluminum"
  | "titanium"
  | "nickel"
  | "copper"
  | "cast-iron"
  | "magnesium"
  | "zinc"
  | "tool-steel"
  | "carbide"
  | "plastic"
  | "composite";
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
  // ---- Steels (structural / carbon / alloy) ----
  { id: "a36", name: "A36 Structural Steel", designation: "ASTM A36", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 250, ultimate_tensile_strength_mpa: 400, elastic_modulus_gpa: 200, poisson_ratio: 0.26, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A36"] },
  { id: "1018", name: "1018 Carbon Steel", designation: "ASTM A108", group: "steel", density_g_cm3: 7.87, yield_strength_mpa: 370, ultimate_tensile_strength_mpa: 440, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A108"] },
  { id: "1020", name: "1020 Carbon Steel", designation: "ASTM A29", group: "steel", density_g_cm3: 7.87, yield_strength_mpa: 350, ultimate_tensile_strength_mpa: 420, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A29"] },
  { id: "1045", name: "1045 Medium Carbon Steel", designation: "ASTM A29", group: "steel", density_g_cm3: 7.87, yield_strength_mpa: 450, ultimate_tensile_strength_mpa: 585, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 51.9, cte_um_m_k: 11.7, cost_tier: "low", sources: ["ASTM A29"] },
  { id: "4140", name: "4140 Alloy Steel (Q&T 20-25 HRC)", designation: "ASTM A29", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 660, ultimate_tensile_strength_mpa: 850, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 42.6, cte_um_m_k: 12.3, cost_tier: "medium", sources: ["ASTM A29"] },
  { id: "4340", name: "4340 Alloy Steel (Q&T)", designation: "SAE AISI 4340", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 862, ultimate_tensile_strength_mpa: 1030, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 44.5, cte_um_m_k: 12.3, cost_tier: "medium", sources: ["SAE AISI 4340"] },
  { id: "8620", name: "8620 Case-Hardening Steel", designation: "SAE AISI 8620", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 385, ultimate_tensile_strength_mpa: 635, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 46.6, cte_um_m_k: 11.1, cost_tier: "medium", sources: ["SAE AISI 8620"] },
  { id: "a514", name: "A514 High-Strength Structural Steel", designation: "ASTM A514", group: "steel", density_g_cm3: 7.85, yield_strength_mpa: 690, ultimate_tensile_strength_mpa: 760, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 42, cte_um_m_k: 12, cost_tier: "medium", sources: ["ASTM A514"] },

  // ---- Stainless steels ----
  { id: "304-stainless", name: "304 Stainless Steel", designation: "ASTM A240", group: "stainless", density_g_cm3: 8.0, yield_strength_mpa: 215, ultimate_tensile_strength_mpa: 505, elastic_modulus_gpa: 193, poisson_ratio: 0.29, thermal_conductivity_w_mk: 16.2, cte_um_m_k: 17.2, cost_tier: "high", sources: ["ASTM A240"] },
  { id: "316-stainless", name: "316 Stainless Steel", designation: "ASTM A240", group: "stainless", density_g_cm3: 8.0, yield_strength_mpa: 205, ultimate_tensile_strength_mpa: 515, elastic_modulus_gpa: 193, poisson_ratio: 0.29, thermal_conductivity_w_mk: 16.3, cte_um_m_k: 16.0, cost_tier: "high", sources: ["ASTM A240"] },
  { id: "316l-stainless", name: "316L Low-Carbon Stainless", designation: "ASTM A240", group: "stainless", density_g_cm3: 8.0, yield_strength_mpa: 170, ultimate_tensile_strength_mpa: 485, elastic_modulus_gpa: 193, poisson_ratio: 0.29, thermal_conductivity_w_mk: 16.3, cte_um_m_k: 16.0, cost_tier: "high", sources: ["ASTM A240"] },
  { id: "17-4ph", name: "17-4 PH Stainless (H900)", designation: "ASTM A564", group: "stainless", density_g_cm3: 7.75, yield_strength_mpa: 1170, ultimate_tensile_strength_mpa: 1310, elastic_modulus_gpa: 196, poisson_ratio: 0.27, thermal_conductivity_w_mk: 18.3, cte_um_m_k: 10.8, cost_tier: "high", sources: ["ASTM A564"] },
  { id: "15-5ph", name: "15-5 PH Stainless (H1025)", designation: "ASTM A564", group: "stainless", density_g_cm3: 7.8, yield_strength_mpa: 1000, ultimate_tensile_strength_mpa: 1070, elastic_modulus_gpa: 196, poisson_ratio: 0.27, thermal_conductivity_w_mk: 17.8, cte_um_m_k: 10.8, cost_tier: "high", sources: ["ASTM A564"] },
  { id: "410-stainless", name: "410 Martensitic Stainless", designation: "ASTM A240", group: "stainless", density_g_cm3: 7.74, yield_strength_mpa: 275, ultimate_tensile_strength_mpa: 485, elastic_modulus_gpa: 200, poisson_ratio: 0.27, thermal_conductivity_w_mk: 24.9, cte_um_m_k: 9.9, cost_tier: "medium", sources: ["ASTM A240"] },
  { id: "430-stainless", name: "430 Ferritic Stainless", designation: "ASTM A240", group: "stainless", density_g_cm3: 7.7, yield_strength_mpa: 205, ultimate_tensile_strength_mpa: 450, elastic_modulus_gpa: 200, poisson_ratio: 0.27, thermal_conductivity_w_mk: 26.1, cte_um_m_k: 10.4, cost_tier: "medium", sources: ["ASTM A240"] },
  { id: "2205-duplex", name: "2205 Duplex Stainless", designation: "ASTM A240", group: "stainless", density_g_cm3: 7.8, yield_strength_mpa: 450, ultimate_tensile_strength_mpa: 655, elastic_modulus_gpa: 200, poisson_ratio: 0.28, thermal_conductivity_w_mk: 19, cte_um_m_k: 13.7, cost_tier: "high", sources: ["ASTM A240"] },

  // ---- Aluminum ----
  { id: "6061-t6", name: "6061-T6 Aluminum Alloy", designation: "ASTM B221", group: "aluminum", density_g_cm3: 2.7, yield_strength_mpa: 276, ultimate_tensile_strength_mpa: 310, elastic_modulus_gpa: 68.9, poisson_ratio: 0.33, thermal_conductivity_w_mk: 167, cte_um_m_k: 23.6, cost_tier: "medium", sources: ["ASTM B221"] },
  { id: "7075-t6", name: "7075-T6 Aluminum Alloy", designation: "ASTM B211", group: "aluminum", density_g_cm3: 2.81, yield_strength_mpa: 503, ultimate_tensile_strength_mpa: 572, elastic_modulus_gpa: 71.7, poisson_ratio: 0.33, thermal_conductivity_w_mk: 130, cte_um_m_k: 23.6, cost_tier: "high", sources: ["ASTM B211"] },
  { id: "5052-h32", name: "5052-H32 Aluminum Alloy", designation: "ASTM B209", group: "aluminum", density_g_cm3: 2.68, yield_strength_mpa: 193, ultimate_tensile_strength_mpa: 228, elastic_modulus_gpa: 70.3, poisson_ratio: 0.33, thermal_conductivity_w_mk: 138, cte_um_m_k: 23.8, cost_tier: "medium", sources: ["ASTM B209"] },
  { id: "2024-t3", name: "2024-T3 Aluminum Alloy", designation: "ASTM B209", group: "aluminum", density_g_cm3: 2.78, yield_strength_mpa: 345, ultimate_tensile_strength_mpa: 483, elastic_modulus_gpa: 73.1, poisson_ratio: 0.33, thermal_conductivity_w_mk: 121, cte_um_m_k: 23.2, cost_tier: "high", sources: ["ASTM B209"] },
  { id: "6063-t5", name: "6063-T5 Aluminum Extrusion", designation: "ASTM B221", group: "aluminum", density_g_cm3: 2.7, yield_strength_mpa: 145, ultimate_tensile_strength_mpa: 186, elastic_modulus_gpa: 68.9, poisson_ratio: 0.33, thermal_conductivity_w_mk: 209, cte_um_m_k: 23.4, cost_tier: "low", sources: ["ASTM B221"] },
  { id: "7050-t7451", name: "7050-T7451 Aluminum Plate", designation: "ASTM B209", group: "aluminum", density_g_cm3: 2.83, yield_strength_mpa: 469, ultimate_tensile_strength_mpa: 524, elastic_modulus_gpa: 71.7, poisson_ratio: 0.33, thermal_conductivity_w_mk: 157, cte_um_m_k: 23.5, cost_tier: "high", sources: ["ASTM B209"] },
  { id: "356-cast", name: "A356-T6 Cast Aluminum", designation: "ASTM B108", group: "aluminum", density_g_cm3: 2.68, yield_strength_mpa: 205, ultimate_tensile_strength_mpa: 262, elastic_modulus_gpa: 72.4, poisson_ratio: 0.33, thermal_conductivity_w_mk: 151, cte_um_m_k: 21.5, cost_tier: "medium", sources: ["ASTM B108"] },

  // ---- Titanium ----
  { id: "ti-6al-4v", name: "Ti-6Al-4V Titanium Alloy", designation: "ASTM B265 Grade 5", group: "titanium", density_g_cm3: 4.43, yield_strength_mpa: 880, ultimate_tensile_strength_mpa: 950, elastic_modulus_gpa: 113.8, poisson_ratio: 0.342, thermal_conductivity_w_mk: 6.7, cte_um_m_k: 8.6, cost_tier: "premium", sources: ["ASTM B265 Grade 5"] },
  { id: "ti-6al-4v-eli", name: "Ti-6Al-4V ELI (Grade 23)", designation: "ASTM F136", group: "titanium", density_g_cm3: 4.43, yield_strength_mpa: 795, ultimate_tensile_strength_mpa: 860, elastic_modulus_gpa: 113.8, poisson_ratio: 0.342, thermal_conductivity_w_mk: 6.7, cte_um_m_k: 8.6, cost_tier: "premium", sources: ["ASTM F136"] },
  { id: "ti-grade2", name: "Titanium Grade 2 (CP)", designation: "ASTM B265 Grade 2", group: "titanium", density_g_cm3: 4.51, yield_strength_mpa: 275, ultimate_tensile_strength_mpa: 345, elastic_modulus_gpa: 105, poisson_ratio: 0.34, thermal_conductivity_w_mk: 16.4, cte_um_m_k: 8.6, cost_tier: "high", sources: ["ASTM B265 Grade 2"] },
  { id: "ti-3al-2-5v", name: "Ti-3Al-2.5V Titanium Alloy", designation: "ASTM B338 Grade 9", group: "titanium", density_g_cm3: 4.48, yield_strength_mpa: 500, ultimate_tensile_strength_mpa: 620, elastic_modulus_gpa: 100, poisson_ratio: 0.34, thermal_conductivity_w_mk: 7.6, cte_um_m_k: 8.7, cost_tier: "premium", sources: ["ASTM B338 Grade 9"] },

  // ---- Nickel superalloys ----
  { id: "inconel-718", name: "Inconel 718 (aged)", designation: "ASTM B637", group: "nickel", density_g_cm3: 8.19, yield_strength_mpa: 1035, ultimate_tensile_strength_mpa: 1240, elastic_modulus_gpa: 205, poisson_ratio: 0.29, thermal_conductivity_w_mk: 11.4, cte_um_m_k: 13.0, cost_tier: "premium", sources: ["ASTM B637"] },
  { id: "inconel-625", name: "Inconel 625", designation: "ASTM B443", group: "nickel", density_g_cm3: 8.44, yield_strength_mpa: 490, ultimate_tensile_strength_mpa: 930, elastic_modulus_gpa: 208, poisson_ratio: 0.28, thermal_conductivity_w_mk: 9.8, cte_um_m_k: 12.8, cost_tier: "premium", sources: ["ASTM B443"] },
  { id: "hastelloy-c276", name: "Hastelloy C-276", designation: "ASTM B575", group: "nickel", density_g_cm3: 8.89, yield_strength_mpa: 355, ultimate_tensile_strength_mpa: 790, elastic_modulus_gpa: 205, poisson_ratio: 0.31, thermal_conductivity_w_mk: 10.1, cte_um_m_k: 11.2, cost_tier: "premium", sources: ["ASTM B575"] },
  { id: "monel-400", name: "Monel 400", designation: "ASTM B127", group: "nickel", density_g_cm3: 8.8, yield_strength_mpa: 240, ultimate_tensile_strength_mpa: 550, elastic_modulus_gpa: 179, poisson_ratio: 0.32, thermal_conductivity_w_mk: 21.8, cte_um_m_k: 13.9, cost_tier: "high", sources: ["ASTM B127"] },
  { id: "waspaloy", name: "Waspaloy (aged)", designation: "SAE AMS 5706", group: "nickel", density_g_cm3: 8.19, yield_strength_mpa: 795, ultimate_tensile_strength_mpa: 1275, elastic_modulus_gpa: 211, poisson_ratio: 0.3, thermal_conductivity_w_mk: 11.4, cte_um_m_k: 12.2, cost_tier: "premium", sources: ["SAE AMS 5706"] },

  // ---- Copper alloys ----
  { id: "c11000", name: "C11000 ETP Copper", designation: "ASTM B187", group: "copper", density_g_cm3: 8.89, yield_strength_mpa: 70, ultimate_tensile_strength_mpa: 220, elastic_modulus_gpa: 117, poisson_ratio: 0.34, thermal_conductivity_w_mk: 391, cte_um_m_k: 17.0, cost_tier: "high", sources: ["ASTM B187"] },
  { id: "c36000", name: "C36000 Free-Cutting Brass", designation: "ASTM B16", group: "copper", density_g_cm3: 8.49, yield_strength_mpa: 200, ultimate_tensile_strength_mpa: 345, elastic_modulus_gpa: 97, poisson_ratio: 0.34, thermal_conductivity_w_mk: 115, cte_um_m_k: 20.5, cost_tier: "medium", sources: ["ASTM B16"] },
  { id: "c93200", name: "C93200 Bearing Bronze", designation: "SAE 660", group: "copper", density_g_cm3: 8.93, yield_strength_mpa: 125, ultimate_tensile_strength_mpa: 240, elastic_modulus_gpa: 100, poisson_ratio: 0.34, thermal_conductivity_w_mk: 59, cte_um_m_k: 18.0, cost_tier: "high", sources: ["SAE 660"] },
  { id: "c17200-becu", name: "C17200 Beryllium Copper", designation: "ASTM B196", group: "copper", density_g_cm3: 8.25, yield_strength_mpa: 1030, ultimate_tensile_strength_mpa: 1280, elastic_modulus_gpa: 128, poisson_ratio: 0.3, thermal_conductivity_w_mk: 105, cte_um_m_k: 16.7, cost_tier: "premium", sources: ["ASTM B196"] },
  { id: "c26000-brass", name: "C26000 Cartridge Brass", designation: "ASTM B36", group: "copper", density_g_cm3: 8.53, yield_strength_mpa: 200, ultimate_tensile_strength_mpa: 350, elastic_modulus_gpa: 110, poisson_ratio: 0.35, thermal_conductivity_w_mk: 120, cte_um_m_k: 19.9, cost_tier: "medium", sources: ["ASTM B36"] },
  { id: "c95400-albronze", name: "C95400 Aluminum Bronze", designation: "ASTM B148", group: "copper", density_g_cm3: 7.45, yield_strength_mpa: 250, ultimate_tensile_strength_mpa: 585, elastic_modulus_gpa: 110, poisson_ratio: 0.32, thermal_conductivity_w_mk: 59, cte_um_m_k: 16.2, cost_tier: "high", sources: ["ASTM B148"] },

  // ---- Cast irons ----
  { id: "ductile-65-45-12", name: "Ductile Iron 65-45-12", designation: "ASTM A536", group: "cast-iron", density_g_cm3: 7.1, yield_strength_mpa: 310, ultimate_tensile_strength_mpa: 448, elastic_modulus_gpa: 168, poisson_ratio: 0.29, thermal_conductivity_w_mk: 33, cte_um_m_k: 11.6, cost_tier: "low", sources: ["ASTM A536"] },
  { id: "gray-class-30", name: "Gray Cast Iron Class 30", designation: "ASTM A48", group: "cast-iron", density_g_cm3: 7.2, yield_strength_mpa: 130, ultimate_tensile_strength_mpa: 214, elastic_modulus_gpa: 100, poisson_ratio: 0.26, thermal_conductivity_w_mk: 46, cte_um_m_k: 10.8, cost_tier: "low", sources: ["ASTM A48"] },
  { id: "adi-grade-1", name: "Austempered Ductile Iron Grade 1", designation: "ASTM A897", group: "cast-iron", density_g_cm3: 7.1, yield_strength_mpa: 550, ultimate_tensile_strength_mpa: 850, elastic_modulus_gpa: 165, poisson_ratio: 0.29, thermal_conductivity_w_mk: 22, cte_um_m_k: 12.5, cost_tier: "medium", sources: ["ASTM A897"] },

  // ---- Magnesium ----
  { id: "az31b", name: "AZ31B Magnesium Alloy", designation: "ASTM B90", group: "magnesium", density_g_cm3: 1.77, yield_strength_mpa: 200, ultimate_tensile_strength_mpa: 290, elastic_modulus_gpa: 45, poisson_ratio: 0.35, thermal_conductivity_w_mk: 96, cte_um_m_k: 26, cost_tier: "high", sources: ["ASTM B90"] },
  { id: "az91d", name: "AZ91D Die-Cast Magnesium", designation: "ASTM B94", group: "magnesium", density_g_cm3: 1.81, yield_strength_mpa: 160, ultimate_tensile_strength_mpa: 230, elastic_modulus_gpa: 45, poisson_ratio: 0.35, thermal_conductivity_w_mk: 72, cte_um_m_k: 26, cost_tier: "medium", sources: ["ASTM B94"] },

  // ---- Zinc ----
  { id: "za-8", name: "ZA-8 Zinc-Aluminum Alloy", designation: "ASTM B86", group: "zinc", density_g_cm3: 6.3, yield_strength_mpa: 220, ultimate_tensile_strength_mpa: 365, elastic_modulus_gpa: 85, poisson_ratio: 0.27, thermal_conductivity_w_mk: 115, cte_um_m_k: 23.2, cost_tier: "low", sources: ["ASTM B86"] },
  { id: "zamak-3", name: "Zamak 3 Die-Cast Zinc", designation: "ASTM B86", group: "zinc", density_g_cm3: 6.6, yield_strength_mpa: 220, ultimate_tensile_strength_mpa: 268, elastic_modulus_gpa: 96, poisson_ratio: 0.27, thermal_conductivity_w_mk: 113, cte_um_m_k: 27.4, cost_tier: "low", sources: ["ASTM B86"] },

  // ---- Tool steels ----
  { id: "d2", name: "D2 Cold Work Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.7, yield_strength_mpa: 1780, ultimate_tensile_strength_mpa: 2200, elastic_modulus_gpa: 210, poisson_ratio: 0.3, thermal_conductivity_w_mk: 20, cte_um_m_k: 10.4, cost_tier: "high", sources: ["ASTM A681"] },
  { id: "h13", name: "H13 Hot Work Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.8, yield_strength_mpa: 1379, ultimate_tensile_strength_mpa: 1655, elastic_modulus_gpa: 215, poisson_ratio: 0.3, thermal_conductivity_w_mk: 28.6, cte_um_m_k: 11.9, cost_tier: "high", sources: ["ASTM A681"] },
  { id: "a2", name: "A2 Air-Hardening Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.86, yield_strength_mpa: 1520, ultimate_tensile_strength_mpa: 1830, elastic_modulus_gpa: 203, poisson_ratio: 0.3, thermal_conductivity_w_mk: 24, cte_um_m_k: 10.7, cost_tier: "high", sources: ["ASTM A681"] },
  { id: "o1", name: "O1 Oil-Hardening Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.85, yield_strength_mpa: 1450, ultimate_tensile_strength_mpa: 1720, elastic_modulus_gpa: 205, poisson_ratio: 0.3, thermal_conductivity_w_mk: 32, cte_um_m_k: 11.2, cost_tier: "medium", sources: ["ASTM A681"] },
  { id: "m2-hss", name: "M2 High-Speed Steel", designation: "ASTM A600", group: "tool-steel", density_g_cm3: 8.16, yield_strength_mpa: 2000, ultimate_tensile_strength_mpa: 2500, elastic_modulus_gpa: 217, poisson_ratio: 0.3, thermal_conductivity_w_mk: 21, cte_um_m_k: 9.7, cost_tier: "high", sources: ["ASTM A600"] },
  { id: "s7", name: "S7 Shock-Resisting Tool Steel", designation: "ASTM A681", group: "tool-steel", density_g_cm3: 7.83, yield_strength_mpa: 1450, ultimate_tensile_strength_mpa: 2100, elastic_modulus_gpa: 207, poisson_ratio: 0.3, thermal_conductivity_w_mk: 27, cte_um_m_k: 12.6, cost_tier: "high", sources: ["ASTM A681"] },

  // ---- Cemented carbide ----
  { id: "tungsten-carbide-c2", name: "Tungsten Carbide (C2, 6% Co)", designation: "ISO 513 K20", group: "carbide", density_g_cm3: 14.9, yield_strength_mpa: 2000, ultimate_tensile_strength_mpa: 2500, elastic_modulus_gpa: 600, poisson_ratio: 0.24, thermal_conductivity_w_mk: 84, cte_um_m_k: 5.5, cost_tier: "premium", sources: ["ISO 513"] },

  // ---- Plastics ----
  { id: "abs", name: "ABS (Acrylonitrile Butadiene Styrene)", designation: "ISO 2580", group: "plastic", density_g_cm3: 1.05, yield_strength_mpa: 40, ultimate_tensile_strength_mpa: 40, elastic_modulus_gpa: 2.3, poisson_ratio: 0.35, thermal_conductivity_w_mk: 0.17, cte_um_m_k: 90, cost_tier: "low", sources: ["ISO 2580"] },
  { id: "polycarbonate", name: "Polycarbonate (PC)", designation: "ISO 7391", group: "plastic", density_g_cm3: 1.2, yield_strength_mpa: 62, ultimate_tensile_strength_mpa: 62, elastic_modulus_gpa: 2.4, poisson_ratio: 0.37, thermal_conductivity_w_mk: 0.2, cte_um_m_k: 70, cost_tier: "medium", sources: ["ISO 7391"] },
  { id: "nylon-66", name: "Nylon 6/6", designation: "ASTM D4066", group: "plastic", density_g_cm3: 1.14, yield_strength_mpa: 82, ultimate_tensile_strength_mpa: 82, elastic_modulus_gpa: 2.9, poisson_ratio: 0.39, thermal_conductivity_w_mk: 0.25, cte_um_m_k: 80, cost_tier: "medium", sources: ["ASTM D4066"] },
  { id: "pom", name: "POM (Acetal / Delrin)", designation: "ISO 9988", group: "plastic", density_g_cm3: 1.42, yield_strength_mpa: 71, ultimate_tensile_strength_mpa: 71, elastic_modulus_gpa: 3.1, poisson_ratio: 0.35, thermal_conductivity_w_mk: 0.3, cte_um_m_k: 110, cost_tier: "medium", sources: ["ISO 9988"] },
  { id: "ptfe", name: "PTFE (Polytetrafluoroethylene)", designation: "ASTM D4894", group: "plastic", density_g_cm3: 2.17, yield_strength_mpa: 15.2, ultimate_tensile_strength_mpa: 27, elastic_modulus_gpa: 0.5, poisson_ratio: 0.4, thermal_conductivity_w_mk: 0.25, cte_um_m_k: 135, cost_tier: "medium", sources: ["ASTM D4894"] },
  { id: "peek", name: "PEEK (Polyether Ether Ketone)", designation: "ISO 15032", group: "plastic", density_g_cm3: 1.32, yield_strength_mpa: 97, ultimate_tensile_strength_mpa: 100, elastic_modulus_gpa: 3.6, poisson_ratio: 0.38, thermal_conductivity_w_mk: 0.25, cte_um_m_k: 47, cost_tier: "premium", sources: ["ISO 15032"] },
  { id: "hdpe", name: "HDPE (High-Density Polyethylene)", designation: "ASTM D4976", group: "plastic", density_g_cm3: 0.95, yield_strength_mpa: 26, ultimate_tensile_strength_mpa: 31, elastic_modulus_gpa: 0.8, poisson_ratio: 0.42, thermal_conductivity_w_mk: 0.45, cte_um_m_k: 120, cost_tier: "low", sources: ["ASTM D4976"] },
  { id: "polypropylene", name: "Polypropylene (PP)", designation: "ASTM D4101", group: "plastic", density_g_cm3: 0.905, yield_strength_mpa: 35, ultimate_tensile_strength_mpa: 38, elastic_modulus_gpa: 1.3, poisson_ratio: 0.42, thermal_conductivity_w_mk: 0.22, cte_um_m_k: 100, cost_tier: "low", sources: ["ASTM D4101"] },
  { id: "pvc", name: "PVC (Rigid Polyvinyl Chloride)", designation: "ASTM D1784", group: "plastic", density_g_cm3: 1.4, yield_strength_mpa: 45, ultimate_tensile_strength_mpa: 52, elastic_modulus_gpa: 3.0, poisson_ratio: 0.38, thermal_conductivity_w_mk: 0.19, cte_um_m_k: 80, cost_tier: "low", sources: ["ASTM D1784"] },
  { id: "pmma", name: "PMMA (Acrylic)", designation: "ISO 7823", group: "plastic", density_g_cm3: 1.18, yield_strength_mpa: 70, ultimate_tensile_strength_mpa: 72, elastic_modulus_gpa: 3.2, poisson_ratio: 0.37, thermal_conductivity_w_mk: 0.19, cte_um_m_k: 75, cost_tier: "low", sources: ["ISO 7823"] },
  { id: "pla", name: "PLA (Polylactic Acid)", designation: "ISO 17088", group: "plastic", density_g_cm3: 1.24, yield_strength_mpa: 55, ultimate_tensile_strength_mpa: 60, elastic_modulus_gpa: 3.5, poisson_ratio: 0.36, thermal_conductivity_w_mk: 0.13, cte_um_m_k: 68, cost_tier: "low", sources: ["ISO 17088"] },
  { id: "petg", name: "PETG (Glycol-Modified PET)", designation: "ISO 7823", group: "plastic", density_g_cm3: 1.27, yield_strength_mpa: 50, ultimate_tensile_strength_mpa: 53, elastic_modulus_gpa: 2.1, poisson_ratio: 0.4, thermal_conductivity_w_mk: 0.2, cte_um_m_k: 68, cost_tier: "low", sources: ["ISO 7823"] },

  // ---- Composites ----
  { id: "g10", name: "G10 Fiberglass Laminate", designation: "MIL-I-24768", group: "composite", density_g_cm3: 1.8, yield_strength_mpa: 240, ultimate_tensile_strength_mpa: 262, elastic_modulus_gpa: 17, poisson_ratio: 0.23, thermal_conductivity_w_mk: 0.29, cte_um_m_k: 11, cost_tier: "medium", sources: ["MIL-I-24768"] },
  { id: "carbon-fiber-laminate", name: "Carbon Fiber Laminate (UD, 60% Vf)", designation: "MIL-HDBK-17", group: "composite", density_g_cm3: 1.58, yield_strength_mpa: 1500, ultimate_tensile_strength_mpa: 1800, elastic_modulus_gpa: 135, poisson_ratio: 0.3, thermal_conductivity_w_mk: 6.5, cte_um_m_k: 30, cost_tier: "premium", sources: ["ASTM D3039", "MIL-HDBK-17"] },
  { id: "gfrp-e-glass", name: "GFRP E-Glass Laminate (UD)", designation: "ASTM D3039", group: "composite", density_g_cm3: 2.0, yield_strength_mpa: 900, ultimate_tensile_strength_mpa: 1000, elastic_modulus_gpa: 39, poisson_ratio: 0.28, thermal_conductivity_w_mk: 0.35, cte_um_m_k: 22, cost_tier: "medium", sources: ["ASTM D3039"] },
  { id: "kevlar-49-laminate", name: "Kevlar-49 Aramid Laminate (UD)", designation: "MIL-HDBK-17", group: "composite", density_g_cm3: 1.38, yield_strength_mpa: 1240, ultimate_tensile_strength_mpa: 1380, elastic_modulus_gpa: 76, poisson_ratio: 0.34, thermal_conductivity_w_mk: 0.5, cte_um_m_k: 6, cost_tier: "high", sources: ["MIL-HDBK-17"] },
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
