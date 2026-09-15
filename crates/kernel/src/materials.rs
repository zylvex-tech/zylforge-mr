//! Materials database — mechanical properties for structural engineering.
//!
//! All 68 materials from the ZylForge materials specification. Each material
//! has density, elastic modulus, Poisson ratio, yield strength, thermal
//! conductivity, cost per kg, fatigue S-N curves, and corrosion ratings.
//! Units are SI (kg/m³, Pa, W/m·K, USD/kg).

use serde::{Deserialize, Serialize};

/// Corrosion resistance rating.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CorrosionResistance {
    /// Excellent resistance (e.g., stainless steel, titanium).
    Excellent,
    /// Good resistance (e.g., aluminum alloys, copper).
    Good,
    /// Fair resistance (e.g., carbon steel with coating).
    Fair,
    /// Poor resistance (e.g., bare carbon steel).
    Poor,
}

/// A fatigue S-N curve data point.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FatigueDataPoint {
    /// Number of cycles to failure
    pub cycles: f64,
    /// Stress amplitude in Pascals
    pub stress_amplitude_pa: f64,
}

/// A material in the ZylForge database.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Material {
    pub id: String,
    pub name: String,
    pub category: String,
    pub density_kg_m3: f64,
    pub elastic_modulus_pa: f64,
    pub poisson_ratio: f64,
    pub yield_strength_pa: f64,
    pub thermal_conductivity_w_mk: f64,
    pub description: String,
    /// Cost per kilogram in USD (2024 pricing)
    pub cost_per_kg_usd: f64,
    /// Fatigue S-N curve data points
    pub fatigue_sn_curve: Vec<FatigueDataPoint>,
    /// Corrosion resistance rating
    pub corrosion_resistance: CorrosionResistance,
    /// Ultimate tensile strength in Pascals
    pub ultimate_tensile_strength_pa: f64,
    /// Specific heat capacity in J/(kg·K)
    pub specific_heat_j_kgk: f64,
    /// Coefficient of thermal expansion in 1/K
    pub thermal_expansion_coeff: f64,
}

impl Material {
    /// Shear modulus G = E / (2 * (1 + ν))
    pub fn shear_modulus_pa(&self) -> f64 {
        self.elastic_modulus_pa / (2.0 * (1.0 + self.poisson_ratio))
    }

    /// Bulk modulus K = E / (3 * (1 - 2ν))
    pub fn bulk_modulus_pa(&self) -> f64 {
        self.elastic_modulus_pa / (3.0 * (1.0 - 2.0 * self.poisson_ratio))
    }

    /// Thermal diffusivity α = k / (ρ * cp)
    pub fn thermal_diffusivity(&self) -> f64 {
        self.thermal_conductivity_w_mk / (self.density_kg_m3 * self.specific_heat_j_kgk)
    }

    /// Fatigue endurance limit (S-N curve endurance strength at 10^6 cycles)
    pub fn fatigue_endurance_limit_pa(&self) -> Option<f64> {
        self.fatigue_sn_curve
            .iter()
            .find(|dp| dp.cycles >= 1e6)
            .map(|dp| dp.stress_amplitude_pa)
    }

    /// Fatigue strength at given cycles (log-log interpolation)
    pub fn fatigue_strength_at_cycles(&self, cycles: f64) -> Option<f64> {
        if self.fatigue_sn_curve.is_empty() {
            return None;
        }

        // Find two points to interpolate between
        let mut lower = None;
        let mut upper = None;

        for (i, dp) in self.fatigue_sn_curve.iter().enumerate() {
            if dp.cycles <= cycles {
                lower = Some(i);
            }
            if dp.cycles >= cycles && upper.is_none() {
                upper = Some(i);
            }
        }

        match (lower, upper) {
            (Some(l), Some(u)) if l != u => {
                let dp1 = &self.fatigue_sn_curve[l];
                let dp2 = &self.fatigue_sn_curve[u];
                // Log-log interpolation
                let log_c = cycles.log10();
                let log_c1 = dp1.cycles.log10();
                let log_c2 = dp2.cycles.log10();
                let t = (log_c - log_c1) / (log_c2 - log_c1);
                Some(
                    dp1.stress_amplitude_pa
                        * (dp2.stress_amplitude_pa / dp1.stress_amplitude_pa).powf(t),
                )
            }
            (Some(i), _) | (_, Some(i)) => Some(self.fatigue_sn_curve[i].stress_amplitude_pa),
            _ => None,
        }
    }

    /// Cost for a given mass in kg
    pub fn cost_for_mass(&self, mass_kg: f64) -> f64 {
        self.cost_per_kg_usd * mass_kg
    }

    /// Mass for a given volume in m³
    pub fn mass_for_volume(&self, volume_m3: f64) -> f64 {
        self.density_kg_m3 * volume_m3
    }
}

/// Return all 68 materials in the database.
pub fn all_materials() -> Vec<Material> {
    vec![
        // --- Metals: Steels ---
        Material {
            id: "steel_1018".into(),
            name: "AISI 1018 Steel".into(),
            category: "Steel".into(),
            density_kg_m3: 7870.0,
            elastic_modulus_pa: 205e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 370e6,
            thermal_conductivity_w_mk: 51.9,
            description: "Low-carbon steel, general-purpose structural applications".into(),
            cost_per_kg_usd: 0.85,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e3,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 600e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 250e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 250e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Poor,
            ultimate_tensile_strength_pa: 440e6,
            specific_heat_j_kgk: 486.0,
            thermal_expansion_coeff: 11.7e-6,
        },
        Material {
            id: "steel_1045".into(),
            name: "AISI 1045 Steel".into(),
            category: "Steel".into(),
            density_kg_m3: 7870.0,
            elastic_modulus_pa: 205e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 530e6,
            thermal_conductivity_w_mk: 49.8,
            description: "Medium-carbon steel, higher strength than 1018".into(),
            cost_per_kg_usd: 0.90,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e3,
                    stress_amplitude_pa: 1000e6,
                },
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 320e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 320e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Poor,
            ultimate_tensile_strength_pa: 585e6,
            specific_heat_j_kgk: 486.0,
            thermal_expansion_coeff: 11.7e-6,
        },
        Material {
            id: "steel_4140".into(),
            name: "AISI 4140 Steel".into(),
            category: "Steel".into(),
            density_kg_m3: 7850.0,
            elastic_modulus_pa: 205e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 655e6,
            thermal_conductivity_w_mk: 42.6,
            description: "Chromium-molybdenum alloy steel, excellent fatigue resistance".into(),
            cost_per_kg_usd: 1.20,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e3,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 550e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 460e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 1020e6,
            specific_heat_j_kgk: 475.0,
            thermal_expansion_coeff: 12.3e-6,
        },
        Material {
            id: "steel_4340".into(),
            name: "AISI 4340 Steel".into(),
            category: "Steel".into(),
            density_kg_m3: 7850.0,
            elastic_modulus_pa: 205e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 860e6,
            thermal_conductivity_w_mk: 44.5,
            description: "Nickel-chromium-molybdenum steel, ultra-high strength".into(),
            cost_per_kg_usd: 2.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e3,
                    stress_amplitude_pa: 1100e6,
                },
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 850e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 680e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 580e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 550e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 1280e6,
            specific_heat_j_kgk: 475.0,
            thermal_expansion_coeff: 12.7e-6,
        },
        Material {
            id: "steel_304".into(),
            name: "AISI 304 Stainless Steel".into(),
            category: "Stainless Steel".into(),
            density_kg_m3: 8000.0,
            elastic_modulus_pa: 193e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 215e6,
            thermal_conductivity_w_mk: 16.2,
            description: "Austenitic stainless, excellent corrosion resistance".into(),
            cost_per_kg_usd: 3.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 500e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 380e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 300e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 280e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 505e6,
            specific_heat_j_kgk: 500.0,
            thermal_expansion_coeff: 17.3e-6,
        },
        Material {
            id: "steel_316".into(),
            name: "AISI 316 Stainless Steel".into(),
            category: "Stainless Steel".into(),
            density_kg_m3: 8000.0,
            elastic_modulus_pa: 193e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 205e6,
            thermal_conductivity_w_mk: 16.3,
            description: "Marine-grade stainless, superior corrosion resistance".into(),
            cost_per_kg_usd: 4.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 360e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 290e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 270e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 515e6,
            specific_heat_j_kgk: 500.0,
            thermal_expansion_coeff: 16.0e-6,
        },
        Material {
            id: "steel_17-4ph".into(),
            name: "17-4 PH Stainless Steel".into(),
            category: "Stainless Steel".into(),
            density_kg_m3: 7780.0,
            elastic_modulus_pa: 197e9,
            poisson_ratio: 0.27,
            yield_strength_pa: 1170e6,
            thermal_conductivity_w_mk: 18.0,
            description: "Precipitation-hardened stainless, aerospace applications".into(),
            cost_per_kg_usd: 8.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 580e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 550e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1310e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 10.8e-6,
        },
        Material {
            id: "steel_h13".into(),
            name: "H13 Tool Steel".into(),
            category: "Tool Steel".into(),
            density_kg_m3: 7800.0,
            elastic_modulus_pa: 215e9,
            poisson_ratio: 0.28,
            yield_strength_pa: 1580e6,
            thermal_conductivity_w_mk: 24.3,
            description: "Hot-work tool steel, die casting and forging dies".into(),
            cost_per_kg_usd: 6.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 1200e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 950e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 800e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 760e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 1900e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 11.5e-6,
        },
        // --- Metals: Aluminum ---
        Material {
            id: "aluminum_6061-t6".into(),
            name: "Aluminum 6061-T6".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2700.0,
            elastic_modulus_pa: 69e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 276e6,
            thermal_conductivity_w_mk: 167.0,
            description: "General-purpose structural aluminum, good machinability".into(),
            cost_per_kg_usd: 2.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 250e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 180e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 165e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 310e6,
            specific_heat_j_kgk: 896.0,
            thermal_expansion_coeff: 23.6e-6,
        },
        Material {
            id: "aluminum_7075-t6".into(),
            name: "Aluminum 7075-T6".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2810.0,
            elastic_modulus_pa: 72e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 503e6,
            thermal_conductivity_w_mk: 130.0,
            description: "Aerospace-grade aluminum, very high strength-to-weight".into(),
            cost_per_kg_usd: 3.80,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 550e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 300e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 270e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 572e6,
            specific_heat_j_kgk: 960.0,
            thermal_expansion_coeff: 23.4e-6,
        },
        Material {
            id: "aluminum_2024-t3".into(),
            name: "Aluminum 2024-T3".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2780.0,
            elastic_modulus_pa: 73e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 345e6,
            thermal_conductivity_w_mk: 121.0,
            description: "Aircraft structural aluminum, excellent fatigue resistance".into(),
            cost_per_kg_usd: 3.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 260e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 230e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 483e6,
            specific_heat_j_kgk: 875.0,
            thermal_expansion_coeff: 23.2e-6,
        },
        Material {
            id: "aluminum_5052-h32".into(),
            name: "Aluminum 5052-H32".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2680.0,
            elastic_modulus_pa: 70e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 193e6,
            thermal_conductivity_w_mk: 138.0,
            description: "Marine aluminum, excellent corrosion resistance".into(),
            cost_per_kg_usd: 2.80,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 180e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 140e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 125e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 228e6,
            specific_heat_j_kgk: 880.0,
            thermal_expansion_coeff: 23.8e-6,
        },
        Material {
            id: "aluminum_cast_356".into(),
            name: "A356 Cast Aluminum".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2680.0,
            elastic_modulus_pa: 72e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 185e6,
            thermal_conductivity_w_mk: 151.0,
            description: "Cast aluminum, automotive and aerospace castings".into(),
            cost_per_kg_usd: 2.20,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 150e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 110e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 95e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 262e6,
            specific_heat_j_kgk: 963.0,
            thermal_expansion_coeff: 21.5e-6,
        },
        Material {
            id: "aluminum_mic6".into(),
            name: "Mic6 Cast Aluminum".into(),
            category: "Aluminum".into(),
            density_kg_m3: 2700.0,
            elastic_modulus_pa: 71e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 105e6,
            thermal_conductivity_w_mk: 150.0,
            description: "Precision cast plate, excellent dimensional stability".into(),
            cost_per_kg_usd: 4.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 100e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 75e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 65e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 165e6,
            specific_heat_j_kgk: 960.0,
            thermal_expansion_coeff: 23.5e-6,
        },
        // --- Metals: Titanium ---
        Material {
            id: "titanium_gr2".into(),
            name: "Titanium Grade 2".into(),
            category: "Titanium".into(),
            density_kg_m3: 4510.0,
            elastic_modulus_pa: 105e9,
            poisson_ratio: 0.37,
            yield_strength_pa: 275e6,
            thermal_conductivity_w_mk: 16.4,
            description: "Commercially pure titanium, excellent corrosion resistance".into(),
            cost_per_kg_usd: 35.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 300e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 230e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 210e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 345e6,
            specific_heat_j_kgk: 523.0,
            thermal_expansion_coeff: 8.6e-6,
        },
        Material {
            id: "titanium_6al4v".into(),
            name: "Ti-6Al-4V".into(),
            category: "Titanium".into(),
            density_kg_m3: 4430.0,
            elastic_modulus_pa: 114e9,
            poisson_ratio: 0.34,
            yield_strength_pa: 880e6,
            thermal_conductivity_w_mk: 6.7,
            description: "Workhorse titanium alloy, aerospace and medical implants".into(),
            cost_per_kg_usd: 50.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 800e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 600e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 440e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 950e6,
            specific_heat_j_kgk: 526.0,
            thermal_expansion_coeff: 8.6e-6,
        },
        Material {
            id: "titanium_6al4v_el".into(),
            name: "Ti-6Al-4V ELI".into(),
            category: "Titanium".into(),
            density_kg_m3: 4430.0,
            elastic_modulus_pa: 114e9,
            poisson_ratio: 0.34,
            yield_strength_pa: 830e6,
            thermal_conductivity_w_mk: 6.7,
            description: "Extra-low interstitial, medical implant grade".into(),
            cost_per_kg_usd: 65.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 750e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 560e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 450e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 420e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 860e6,
            specific_heat_j_kgk: 526.0,
            thermal_expansion_coeff: 8.6e-6,
        },
        // --- Metals: Copper and Brass ---
        Material {
            id: "copper_c110".into(),
            name: "C110 Copper".into(),
            category: "Copper".into(),
            density_kg_m3: 8960.0,
            elastic_modulus_pa: 117e9,
            poisson_ratio: 0.34,
            yield_strength_pa: 69e6,
            thermal_conductivity_w_mk: 385.0,
            description: "Electrolytic tough pitch copper, electrical conductors".into(),
            cost_per_kg_usd: 8.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 100e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 80e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 70e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 210e6,
            specific_heat_j_kgk: 385.0,
            thermal_expansion_coeff: 16.5e-6,
        },
        Material {
            id: "brass_c360".into(),
            name: "C360 Brass".into(),
            category: "Brass".into(),
            density_kg_m3: 8500.0,
            elastic_modulus_pa: 97e9,
            poisson_ratio: 0.31,
            yield_strength_pa: 125e6,
            thermal_conductivity_w_mk: 115.0,
            description: "Free-machining brass, excellent machinability".into(),
            cost_per_kg_usd: 6.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 150e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 120e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 100e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 340e6,
            specific_heat_j_kgk: 380.0,
            thermal_expansion_coeff: 20.5e-6,
        },
        Material {
            id: "bronze_c932".into(),
            name: "C932 Bearing Bronze".into(),
            category: "Bronze".into(),
            density_kg_m3: 8930.0,
            elastic_modulus_pa: 100e9,
            poisson_ratio: 0.34,
            yield_strength_pa: 125e6,
            thermal_conductivity_w_mk: 58.0,
            description: "High-leaded tin bronze, bearing and bushing applications".into(),
            cost_per_kg_usd: 9.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 130e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 100e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 85e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 240e6,
            specific_heat_j_kgk: 375.0,
            thermal_expansion_coeff: 18.0e-6,
        },
        // --- Metals: Nickel ---
        Material {
            id: "inconel_718".into(),
            name: "Inconel 718".into(),
            category: "Nickel".into(),
            density_kg_m3: 8190.0,
            elastic_modulus_pa: 200e9,
            poisson_ratio: 0.29,
            yield_strength_pa: 1035e6,
            thermal_conductivity_w_mk: 11.4,
            description: "Superalloy, turbine blades and high-temperature fasteners".into(),
            cost_per_kg_usd: 45.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 550e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 500e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1240e6,
            specific_heat_j_kgk: 435.0,
            thermal_expansion_coeff: 13.0e-6,
        },
        Material {
            id: "monel_400".into(),
            name: "Monel 400".into(),
            category: "Nickel".into(),
            density_kg_m3: 8800.0,
            elastic_modulus_pa: 179e9,
            poisson_ratio: 0.32,
            yield_strength_pa: 240e6,
            thermal_conductivity_w_mk: 21.8,
            description: "Nickel-copper alloy, hydrofluoric acid environments".into(),
            cost_per_kg_usd: 30.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 200e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 550e6,
            specific_heat_j_kgk: 420.0,
            thermal_expansion_coeff: 13.9e-6,
        },
        Material {
            id: "hastelloy_c276".into(),
            name: "Hastelloy C-276".into(),
            category: "Nickel".into(),
            density_kg_m3: 8890.0,
            elastic_modulus_pa: 206e9,
            poisson_ratio: 0.31,
            yield_strength_pa: 355e6,
            thermal_conductivity_w_mk: 10.2,
            description: "Nickel-molybdenum-chromium, extreme corrosion environments".into(),
            cost_per_kg_usd: 55.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 320e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 290e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 785e6,
            specific_heat_j_kgk: 425.0,
            thermal_expansion_coeff: 11.2e-6,
        },
        // --- Metals: Magnesium ---
        Material {
            id: "magnesium_az31b".into(),
            name: "Magnesium AZ31B".into(),
            category: "Magnesium".into(),
            density_kg_m3: 1770.0,
            elastic_modulus_pa: 45e9,
            poisson_ratio: 0.35,
            yield_strength_pa: 200e6,
            thermal_conductivity_w_mk: 96.0,
            description: "Lightweight structural magnesium, automotive and electronics".into(),
            cost_per_kg_usd: 4.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 180e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 130e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 110e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Poor,
            ultimate_tensile_strength_pa: 260e6,
            specific_heat_j_kgk: 1040.0,
            thermal_expansion_coeff: 26.0e-6,
        },
        Material {
            id: "magnesium_zk60a".into(),
            name: "Magnesium ZK60A".into(),
            category: "Magnesium".into(),
            density_kg_m3: 1830.0,
            elastic_modulus_pa: 46e9,
            poisson_ratio: 0.35,
            yield_strength_pa: 285e6,
            thermal_conductivity_w_mk: 117.0,
            description: "High-strength magnesium alloy, aerospace applications".into(),
            cost_per_kg_usd: 6.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 160e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 140e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Poor,
            ultimate_tensile_strength_pa: 340e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 25.0e-6,
        },
        // --- Metals: Zinc ---
        Material {
            id: "zinc_zamak5".into(),
            name: "Zinc ZA-8".into(),
            category: "Zinc".into(),
            density_kg_m3: 6600.0,
            elastic_modulus_pa: 85e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 290e6,
            thermal_conductivity_w_mk: 115.0,
            description: "Zinc alloy, die casting and architectural hardware".into(),
            cost_per_kg_usd: 2.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 150e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 110e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 95e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 330e6,
            specific_heat_j_kgk: 390.0,
            thermal_expansion_coeff: 27.4e-6,
        },
        // --- Polymers ---
        Material {
            id: "abs".into(),
            name: "ABS".into(),
            category: "Polymer".into(),
            density_kg_m3: 1050.0,
            elastic_modulus_pa: 2.3e9,
            poisson_ratio: 0.35,
            yield_strength_pa: 43e6,
            thermal_conductivity_w_mk: 0.17,
            description: "Acrylonitrile butadiene styrene, consumer products".into(),
            cost_per_kg_usd: 1.80,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 30e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 20e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 15e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 44e6,
            specific_heat_j_kgk: 1100.0,
            thermal_expansion_coeff: 90.0e-6,
        },
        Material {
            id: "polycarbonate".into(),
            name: "Polycarbonate".into(),
            category: "Polymer".into(),
            density_kg_m3: 1200.0,
            elastic_modulus_pa: 2.4e9,
            poisson_ratio: 0.37,
            yield_strength_pa: 62e6,
            thermal_conductivity_w_mk: 0.20,
            description: "High impact strength, optical clarity".into(),
            cost_per_kg_usd: 3.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 45e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 32e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 24e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 65e6,
            specific_heat_j_kgk: 1200.0,
            thermal_expansion_coeff: 65.0e-6,
        },
        Material {
            id: "nylon_6".into(),
            name: "Nylon 6".into(),
            category: "Polymer".into(),
            density_kg_m3: 1140.0,
            elastic_modulus_pa: 2.9e9,
            poisson_ratio: 0.40,
            yield_strength_pa: 82e6,
            thermal_conductivity_w_mk: 0.25,
            description: "Engineering thermoplastic, gears and bearings".into(),
            cost_per_kg_usd: 3.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 55e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 40e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 30e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 85e6,
            specific_heat_j_kgk: 1600.0,
            thermal_expansion_coeff: 80.0e-6,
        },
        Material {
            id: "nylon_66".into(),
            name: "Nylon 6/6".into(),
            category: "Polymer".into(),
            density_kg_m3: 1140.0,
            elastic_modulus_pa: 3.3e9,
            poisson_ratio: 0.40,
            yield_strength_pa: 85e6,
            thermal_conductivity_w_mk: 0.25,
            description: "Higher melting point than Nylon 6, automotive connectors".into(),
            cost_per_kg_usd: 3.20,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 60e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 42e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 32e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 87e6,
            specific_heat_j_kgk: 1670.0,
            thermal_expansion_coeff: 80.0e-6,
        },
        Material {
            id: "pom_acetal".into(),
            name: "POM (Acetal)".into(),
            category: "Polymer".into(),
            density_kg_m3: 1420.0,
            elastic_modulus_pa: 3.1e9,
            poisson_ratio: 0.37,
            yield_strength_pa: 70e6,
            thermal_conductivity_w_mk: 0.31,
            description: "Precision mechanical parts, low friction".into(),
            cost_per_kg_usd: 4.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 50e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 35e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 27e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 72e6,
            specific_heat_j_kgk: 1460.0,
            thermal_expansion_coeff: 110.0e-6,
        },
        Material {
            id: "peek".into(),
            name: "PEEK".into(),
            category: "Polymer".into(),
            density_kg_m3: 1300.0,
            elastic_modulus_pa: 3.6e9,
            poisson_ratio: 0.40,
            yield_strength_pa: 100e6,
            thermal_conductivity_w_mk: 0.25,
            description: "High-performance polymer, aerospace and medical".into(),
            cost_per_kg_usd: 90.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 80e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 60e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 48e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 45e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 100e6,
            specific_heat_j_kgk: 1100.0,
            thermal_expansion_coeff: 47.0e-6,
        },
        Material {
            id: "ptfe".into(),
            name: "PTFE (Teflon)".into(),
            category: "Polymer".into(),
            density_kg_m3: 2150.0,
            elastic_modulus_pa: 0.5e9,
            poisson_ratio: 0.46,
            yield_strength_pa: 23e6,
            thermal_conductivity_w_mk: 0.25,
            description: "Ultra-low friction, chemical resistance, seals and gaskets".into(),
            cost_per_kg_usd: 15.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 15e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 10e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 8e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 25e6,
            specific_heat_j_kgk: 1050.0,
            thermal_expansion_coeff: 135.0e-6,
        },
        Material {
            id: "uhmwpe".into(),
            name: "UHMWPE".into(),
            category: "Polymer".into(),
            density_kg_m3: 930.0,
            elastic_modulus_pa: 0.8e9,
            poisson_ratio: 0.42,
            yield_strength_pa: 20e6,
            thermal_conductivity_w_mk: 0.42,
            description: "Ultra-high molecular weight polyethylene, wear surfaces".into(),
            cost_per_kg_usd: 3.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 18e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 12e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 9e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 48e6,
            specific_heat_j_kgk: 1850.0,
            thermal_expansion_coeff: 200.0e-6,
        },
        Material {
            id: "pvc".into(),
            name: "PVC".into(),
            category: "Polymer".into(),
            density_kg_m3: 1400.0,
            elastic_modulus_pa: 3.3e9,
            poisson_ratio: 0.38,
            yield_strength_pa: 50e6,
            thermal_conductivity_w_mk: 0.19,
            description: "Polyvinyl chloride, pipes and chemical equipment".into(),
            cost_per_kg_usd: 1.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 35e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 25e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 18e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 52e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 60.0e-6,
        },
        Material {
            id: "polypropylene".into(),
            name: "Polypropylene".into(),
            category: "Polymer".into(),
            density_kg_m3: 900.0,
            elastic_modulus_pa: 1.5e9,
            poisson_ratio: 0.41,
            yield_strength_pa: 35e6,
            thermal_conductivity_w_mk: 0.12,
            description: "Chemical resistance, living hinges, containers".into(),
            cost_per_kg_usd: 1.20,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 25e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 18e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 14e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 40e6,
            specific_heat_j_kgk: 1920.0,
            thermal_expansion_coeff: 100.0e-6,
        },
        Material {
            id: "polyethylene_hdpe".into(),
            name: "HDPE".into(),
            category: "Polymer".into(),
            density_kg_m3: 960.0,
            elastic_modulus_pa: 1.1e9,
            poisson_ratio: 0.42,
            yield_strength_pa: 26e6,
            thermal_conductivity_w_mk: 0.50,
            description: "High-density polyethylene, tanks and cutting boards".into(),
            cost_per_kg_usd: 1.30,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 22e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 16e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 12e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 32e6,
            specific_heat_j_kgk: 1850.0,
            thermal_expansion_coeff: 120.0e-6,
        },
        Material {
            id: "pmma_acrylic".into(),
            name: "PMMA (Acrylic)".into(),
            category: "Polymer".into(),
            density_kg_m3: 1180.0,
            elastic_modulus_pa: 3.2e9,
            poisson_ratio: 0.37,
            yield_strength_pa: 72e6,
            thermal_conductivity_w_mk: 0.17,
            description: "Optical clarity, light diffusers and displays".into(),
            cost_per_kg_usd: 3.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 50e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 35e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 26e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 75e6,
            specific_heat_j_kgk: 1460.0,
            thermal_expansion_coeff: 70.0e-6,
        },
        // --- Composites ---
        Material {
            id: "cf_epoxy".into(),
            name: "Carbon Fiber/Epoxy".into(),
            category: "Composite".into(),
            density_kg_m3: 1600.0,
            elastic_modulus_pa: 135e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 1500e6,
            thermal_conductivity_w_mk: 5.0,
            description: "Unidirectional carbon fiber in epoxy matrix, aerospace structures".into(),
            cost_per_kg_usd: 80.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 1200e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 650e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1500e6,
            specific_heat_j_kgk: 800.0,
            thermal_expansion_coeff: 2.0e-6,
        },
        Material {
            id: "cf_epoxy_woven".into(),
            name: "Woven Carbon Fiber/Epoxy".into(),
            category: "Composite".into(),
            density_kg_m3: 1600.0,
            elastic_modulus_pa: 75e9,
            poisson_ratio: 0.32,
            yield_strength_pa: 600e6,
            thermal_conductivity_w_mk: 5.0,
            description: "Woven carbon fiber layup, balanced properties in all directions".into(),
            cost_per_kg_usd: 70.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 600e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 450e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 320e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 600e6,
            specific_heat_j_kgk: 800.0,
            thermal_expansion_coeff: 2.0e-6,
        },
        Material {
            id: "gf_epoxy".into(),
            name: "Glass Fiber/Epoxy".into(),
            category: "Composite".into(),
            density_kg_m3: 1900.0,
            elastic_modulus_pa: 20e9,
            poisson_ratio: 0.28,
            yield_strength_pa: 450e6,
            thermal_conductivity_w_mk: 0.30,
            description: "E-glass in epoxy, marine and wind turbine blades".into(),
            cost_per_kg_usd: 8.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 260e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 200e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 180e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 450e6,
            specific_heat_j_kgk: 900.0,
            thermal_expansion_coeff: 7.0e-6,
        },
        Material {
            id: "g10_garolite".into(),
            name: "G-10 Garolite".into(),
            category: "Composite".into(),
            density_kg_m3: 1800.0,
            elastic_modulus_pa: 22e9,
            poisson_ratio: 0.26,
            yield_strength_pa: 380e6,
            thermal_conductivity_w_mk: 0.29,
            description: "Glass-epoxy laminate, electrical insulation and structural".into(),
            cost_per_kg_usd: 12.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 300e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 170e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 150e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 380e6,
            specific_heat_j_kgk: 900.0,
            thermal_expansion_coeff: 14.0e-6,
        },
        Material {
            id: "fr4".into(),
            name: "FR-4".into(),
            category: "Composite".into(),
            density_kg_m3: 1850.0,
            elastic_modulus_pa: 24e9,
            poisson_ratio: 0.26,
            yield_strength_pa: 310e6,
            thermal_conductivity_w_mk: 0.25,
            description: "Flame-retardant glass-epoxy, PCB substrates".into(),
            cost_per_kg_usd: 15.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 250e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 190e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 150e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 130e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 310e6,
            specific_heat_j_kgk: 900.0,
            thermal_expansion_coeff: 14.0e-6,
        },
        Material {
            id: "kevlar_epoxy".into(),
            name: "Kevlar/Epoxy".into(),
            category: "Composite".into(),
            density_kg_m3: 1380.0,
            elastic_modulus_pa: 76e9,
            poisson_ratio: 0.34,
            yield_strength_pa: 1380e6,
            thermal_conductivity_w_mk: 0.20,
            description: "Aramid fiber composite, ballistic protection and impact structures"
                .into(),
            cost_per_kg_usd: 50.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 900e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 550e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 500e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1380e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 4.0e-6,
        },
        Material {
            id: "uhmwpe_composite".into(),
            name: "UHMWPE Composite (Dyneema)".into(),
            category: "Composite".into(),
            density_kg_m3: 980.0,
            elastic_modulus_pa: 116e9,
            poisson_ratio: 0.38,
            yield_strength_pa: 2700e6,
            thermal_conductivity_w_mk: 0.42,
            description: "Ultra-high molecular weight polyethylene fiber, armor and ropes".into(),
            cost_per_kg_usd: 120.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 1800e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 1400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 1100e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 1000e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 3500e6,
            specific_heat_j_kgk: 1850.0,
            thermal_expansion_coeff: 200.0e-6,
        },
        // --- Ceramics ---
        Material {
            id: "alumina".into(),
            name: "Alumina (Al₂O₃)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 3950.0,
            elastic_modulus_pa: 370e9,
            poisson_ratio: 0.22,
            yield_strength_pa: 300e6,
            thermal_conductivity_w_mk: 30.0,
            description: "High-hardness ceramic, wear-resistant components".into(),
            cost_per_kg_usd: 25.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 200e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 350e6,
            specific_heat_j_kgk: 880.0,
            thermal_expansion_coeff: 8.1e-6,
        },
        Material {
            id: "silicon_carbide".into(),
            name: "Silicon Carbide (SiC)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 3210.0,
            elastic_modulus_pa: 410e9,
            poisson_ratio: 0.17,
            yield_strength_pa: 390e6,
            thermal_conductivity_w_mk: 120.0,
            description: "Extreme hardness and thermal conductivity, armor and abrasive".into(),
            cost_per_kg_usd: 40.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 320e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 250e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 230e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 450e6,
            specific_heat_j_kgk: 670.0,
            thermal_expansion_coeff: 4.0e-6,
        },
        Material {
            id: "silicon_nitride".into(),
            name: "Silicon Nitride (Si₃N₄)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 3200.0,
            elastic_modulus_pa: 310e9,
            poisson_ratio: 0.26,
            yield_strength_pa: 800e6,
            thermal_conductivity_w_mk: 30.0,
            description: "High-temperature structural ceramic, bearings and turbochargers".into(),
            cost_per_kg_usd: 55.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 600e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 380e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 350e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 800e6,
            specific_heat_j_kgk: 680.0,
            thermal_expansion_coeff: 3.2e-6,
        },
        Material {
            id: "zirconia".into(),
            name: "Zirconia (ZrO₂)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 6050.0,
            elastic_modulus_pa: 210e9,
            poisson_ratio: 0.31,
            yield_strength_pa: 900e6,
            thermal_conductivity_w_mk: 2.0,
            description: "Toughness-grade ceramic, dental implants and cutting tools".into(),
            cost_per_kg_usd: 60.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 700e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 560e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 450e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 420e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 900e6,
            specific_heat_j_kgk: 450.0,
            thermal_expansion_coeff: 10.5e-6,
        },
        Material {
            id: "boron_carbide".into(),
            name: "Boron Carbide (B₄C)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 2520.0,
            elastic_modulus_pa: 450e9,
            poisson_ratio: 0.17,
            yield_strength_pa: 350e6,
            thermal_conductivity_w_mk: 30.0,
            description: "Third hardest material, body armor and blast nozzles".into(),
            cost_per_kg_usd: 80.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 200e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 350e6,
            specific_heat_j_kgk: 950.0,
            thermal_expansion_coeff: 5.0e-6,
        },
        Material {
            id: "tungsten_carbide".into(),
            name: "Tungsten Carbide (WC-Co)".into(),
            category: "Ceramic".into(),
            density_kg_m3: 15630.0,
            elastic_modulus_pa: 670e9,
            poisson_ratio: 0.22,
            yield_strength_pa: 1500e6,
            thermal_conductivity_w_mk: 80.0,
            description: "Cemented carbide, cutting tools and wear parts".into(),
            cost_per_kg_usd: 45.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 1200e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 950e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 750e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 700e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1500e6,
            specific_heat_j_kgk: 200.0,
            thermal_expansion_coeff: 5.2e-6,
        },
        // --- Elastomers ---
        Material {
            id: "silicone".into(),
            name: "Silicone Rubber".into(),
            category: "Elastomer".into(),
            density_kg_m3: 1100.0,
            elastic_modulus_pa: 0.005e9,
            poisson_ratio: 0.49,
            yield_strength_pa: 10e6,
            thermal_conductivity_w_mk: 0.20,
            description: "Wide temperature range, seals and gaskets".into(),
            cost_per_kg_usd: 8.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 8e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 5e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 3e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 10e6,
            specific_heat_j_kgk: 1100.0,
            thermal_expansion_coeff: 300.0e-6,
        },
        Material {
            id: "natural_rubber".into(),
            name: "Natural Rubber".into(),
            category: "Elastomer".into(),
            density_kg_m3: 920.0,
            elastic_modulus_pa: 0.015e9,
            poisson_ratio: 0.49,
            yield_strength_pa: 25e6,
            thermal_conductivity_w_mk: 0.13,
            description: "High elasticity, tires and vibration dampers".into(),
            cost_per_kg_usd: 2.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 20e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 14e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 10e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 25e6,
            specific_heat_j_kgk: 1100.0,
            thermal_expansion_coeff: 220.0e-6,
        },
        Material {
            id: "epdm".into(),
            name: "EPDM Rubber".into(),
            category: "Elastomer".into(),
            density_kg_m3: 1100.0,
            elastic_modulus_pa: 0.008e9,
            poisson_ratio: 0.49,
            yield_strength_pa: 15e6,
            thermal_conductivity_w_mk: 0.25,
            description: "Weather-resistant elastomer, seals and roofing".into(),
            cost_per_kg_usd: 3.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 12e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 8e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 6e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 15e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 180.0e-6,
        },
        Material {
            id: "neoprene".into(),
            name: "Neoprene".into(),
            category: "Elastomer".into(),
            density_kg_m3: 1250.0,
            elastic_modulus_pa: 0.005e9,
            poisson_ratio: 0.49,
            yield_strength_pa: 20e6,
            thermal_conductivity_w_mk: 0.19,
            description: "Oil-resistant elastomer, gaskets and hoses".into(),
            cost_per_kg_usd: 3.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 15e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 10e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 7e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 20e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 200.0e-6,
        },
        Material {
            id: "polyurethane_90a".into(),
            name: "Polyurethane 90A".into(),
            category: "Elastomer".into(),
            density_kg_m3: 1200.0,
            elastic_modulus_pa: 0.050e9,
            poisson_ratio: 0.48,
            yield_strength_pa: 40e6,
            thermal_conductivity_w_mk: 0.19,
            description: "Hard elastomer, wheels and wear-resistant parts".into(),
            cost_per_kg_usd: 4.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 30e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 20e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 15e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 50e6,
            specific_heat_j_kgk: 1000.0,
            thermal_expansion_coeff: 150.0e-6,
        },
        // --- Natural Materials ---
        Material {
            id: "wood_oak".into(),
            name: "Oak (along grain)".into(),
            category: "Wood".into(),
            density_kg_m3: 770.0,
            elastic_modulus_pa: 12.0e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 40e6,
            thermal_conductivity_w_mk: 0.17,
            description: "Hardwood, furniture and structural beams".into(),
            cost_per_kg_usd: 1.50,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 35e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 25e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 18e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 50e6,
            specific_heat_j_kgk: 1700.0,
            thermal_expansion_coeff: 5.0e-6,
        },
        Material {
            id: "wood_maple".into(),
            name: "Hard Maple".into(),
            category: "Wood".into(),
            density_kg_m3: 740.0,
            elastic_modulus_pa: 12.6e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 47e6,
            thermal_conductivity_w_mk: 0.16,
            description: "Dense hardwood, flooring and workbenches".into(),
            cost_per_kg_usd: 2.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 40e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 30e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 22e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 58e6,
            specific_heat_j_kgk: 1700.0,
            thermal_expansion_coeff: 5.0e-6,
        },
        Material {
            id: "concrete".into(),
            name: "Concrete (3000 psi)".into(),
            category: "Masonry".into(),
            density_kg_m3: 2400.0,
            elastic_modulus_pa: 25e9,
            poisson_ratio: 0.20,
            yield_strength_pa: 21e6,
            thermal_conductivity_w_mk: 1.7,
            description: "Portland cement concrete, structural foundations".into(),
            cost_per_kg_usd: 0.10,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 15e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 12e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 10e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 30e6,
            specific_heat_j_kgk: 880.0,
            thermal_expansion_coeff: 12.0e-6,
        },
        Material {
            id: "glass_soda_lime".into(),
            name: "Soda-Lime Glass".into(),
            category: "Glass".into(),
            density_kg_m3: 2500.0,
            elastic_modulus_pa: 70e9,
            poisson_ratio: 0.22,
            yield_strength_pa: 50e6,
            thermal_conductivity_w_mk: 1.05,
            description: "Window and container glass, most common glass type".into(),
            cost_per_kg_usd: 1.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 45e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 35e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 28e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 70e6,
            specific_heat_j_kgk: 840.0,
            thermal_expansion_coeff: 9.0e-6,
        },
        Material {
            id: "glass_borosilicate".into(),
            name: "Borosilicate Glass".into(),
            category: "Glass".into(),
            density_kg_m3: 2230.0,
            elastic_modulus_pa: 63e9,
            poisson_ratio: 0.20,
            yield_strength_pa: 69e6,
            thermal_conductivity_w_mk: 1.14,
            description: "Thermal shock resistant, lab glassware and cookware".into(),
            cost_per_kg_usd: 3.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 55e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 42e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 34e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 75e6,
            specific_heat_j_kgk: 830.0,
            thermal_expansion_coeff: 3.3e-6,
        },
        // --- Exotic Alloys ---
        Material {
            id: "tungsten".into(),
            name: "Pure Tungsten".into(),
            category: "Refractory Metal".into(),
            density_kg_m3: 19300.0,
            elastic_modulus_pa: 411e9,
            poisson_ratio: 0.28,
            yield_strength_pa: 750e6,
            thermal_conductivity_w_mk: 173.0,
            description: "Highest melting point metal, electrodes and radiation shielding".into(),
            cost_per_kg_usd: 30.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 600e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 480e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 380e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 350e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 1000e6,
            specific_heat_j_kgk: 134.0,
            thermal_expansion_coeff: 4.5e-6,
        },
        Material {
            id: "molybdenum".into(),
            name: "Pure Molybdenum".into(),
            category: "Refractory Metal".into(),
            density_kg_m3: 10280.0,
            elastic_modulus_pa: 329e9,
            poisson_ratio: 0.31,
            yield_strength_pa: 500e6,
            thermal_conductivity_w_mk: 138.0,
            description: "High-temperature structural metal, furnace components".into(),
            cost_per_kg_usd: 40.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 450e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 360e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 290e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 260e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 650e6,
            specific_heat_j_kgk: 250.0,
            thermal_expansion_coeff: 5.0e-6,
        },
        Material {
            id: "cobalt_chrome".into(),
            name: "CoCrMo (F75)".into(),
            category: "Cobalt Alloy".into(),
            density_kg_m3: 8300.0,
            elastic_modulus_pa: 210e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 450e6,
            thermal_conductivity_w_mk: 13.0,
            description: "Biomedical implant alloy, joint replacements".into(),
            cost_per_kg_usd: 80.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 500e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 320e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 290e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 800e6,
            specific_heat_j_kgk: 420.0,
            thermal_expansion_coeff: 13.0e-6,
        },
        Material {
            id: "nitinol".into(),
            name: "Nitinol (NiTi)".into(),
            category: "Shape Memory Alloy".into(),
            density_kg_m3: 6450.0,
            elastic_modulus_pa: 83e9,
            poisson_ratio: 0.33,
            yield_strength_pa: 560e6,
            thermal_conductivity_w_mk: 18.0,
            description: "Shape memory and superelastic, medical stents and actuators".into(),
            cost_per_kg_usd: 150.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 450e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 250e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 900e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 11.0e-6,
        },
        Material {
            id: "invar".into(),
            name: "Invar 36".into(),
            category: "Nickel Alloy".into(),
            density_kg_m3: 8050.0,
            elastic_modulus_pa: 145e9,
            poisson_ratio: 0.26,
            yield_strength_pa: 240e6,
            thermal_conductivity_w_mk: 10.4,
            description: "Near-zero thermal expansion, precision instruments and molds".into(),
            cost_per_kg_usd: 25.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 180e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 160e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 500e6,
            specific_heat_j_kgk: 515.0,
            thermal_expansion_coeff: 1.3e-6,
        },
        Material {
            id: "kovar".into(),
            name: "Kovar".into(),
            category: "Nickel Alloy".into(),
            density_kg_m3: 8360.0,
            elastic_modulus_pa: 138e9,
            poisson_ratio: 0.32,
            yield_strength_pa: 270e6,
            thermal_conductivity_w_mk: 17.3,
            description: "Thermal expansion matches glass, electronic packages".into(),
            cost_per_kg_usd: 30.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 300e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 240e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 190e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 170e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Fair,
            ultimate_tensile_strength_pa: 500e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 5.1e-6,
        },
        Material {
            id: "hastelloy_x".into(),
            name: "Hastelloy X".into(),
            category: "Nickel Alloy".into(),
            density_kg_m3: 8220.0,
            elastic_modulus_pa: 206e9,
            poisson_ratio: 0.30,
            yield_strength_pa: 310e6,
            thermal_conductivity_w_mk: 9.1,
            description: "High-temperature oxidation resistant, gas turbine components".into(),
            cost_per_kg_usd: 35.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 350e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 280e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 220e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 200e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Excellent,
            ultimate_tensile_strength_pa: 655e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 13.4e-6,
        },
        Material {
            id: "a286".into(),
            name: "A-286".into(),
            category: "Nickel Alloy".into(),
            density_kg_m3: 7920.0,
            elastic_modulus_pa: 201e9,
            poisson_ratio: 0.31,
            yield_strength_pa: 590e6,
            thermal_conductivity_w_mk: 15.1,
            description: "Iron-nickel superalloy, jet engine fasteners".into(),
            cost_per_kg_usd: 25.00,
            fatigue_sn_curve: vec![
                FatigueDataPoint {
                    cycles: 1e4,
                    stress_amplitude_pa: 500e6,
                },
                FatigueDataPoint {
                    cycles: 1e5,
                    stress_amplitude_pa: 400e6,
                },
                FatigueDataPoint {
                    cycles: 1e6,
                    stress_amplitude_pa: 320e6,
                },
                FatigueDataPoint {
                    cycles: 1e7,
                    stress_amplitude_pa: 290e6,
                },
            ],
            corrosion_resistance: CorrosionResistance::Good,
            ultimate_tensile_strength_pa: 1000e6,
            specific_heat_j_kgk: 460.0,
            thermal_expansion_coeff: 14.5e-6,
        },
    ]
}

/// Look up a material by its ID.
pub fn get_material(id: &str) -> Option<Material> {
    all_materials().into_iter().find(|m| m.id == id)
}

/// Return materials matching a category.
pub fn materials_in_category(category: &str) -> Vec<Material> {
    all_materials()
        .into_iter()
        .filter(|m| m.category.eq_ignore_ascii_case(category))
        .collect()
}

/// Return all category names.
pub fn categories() -> Vec<String> {
    let mut cats: Vec<String> = all_materials()
        .iter()
        .map(|m| m.category.clone())
        .collect::<std::collections::HashSet<_>>()
        .into_iter()
        .collect();
    cats.sort();
    cats
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_material_count() {
        let materials = all_materials();
        assert!(
            materials.len() >= 68,
            "Expected 68+ materials, got {}",
            materials.len()
        );
    }

    #[test]
    fn test_material_lookup() {
        let steel = get_material("steel_1018");
        assert!(steel.is_some());
        let steel = steel.unwrap();
        assert_eq!(steel.name, "AISI 1018 Steel");
        assert!(steel.elastic_modulus_pa > 0.0);
        assert!(steel.density_kg_m3 > 0.0);
    }

    #[test]
    fn test_material_not_found() {
        assert!(get_material("unobtainium").is_none());
    }

    #[test]
    fn test_category_filter() {
        let steels = materials_in_category("Steel");
        assert!(!steels.is_empty());
        for m in &steels {
            assert_eq!(m.category, "Steel");
        }
    }

    #[test]
    fn test_all_materials_have_valid_properties() {
        for m in all_materials() {
            assert!(
                m.density_kg_m3 > 0.0,
                "Material {} has invalid density",
                m.id
            );
            assert!(
                m.elastic_modulus_pa > 0.0,
                "Material {} has invalid elastic modulus",
                m.id
            );
            assert!(
                m.poisson_ratio > 0.0 && m.poisson_ratio < 0.5,
                "Material {} has invalid Poisson ratio",
                m.id
            );
            assert!(
                m.yield_strength_pa > 0.0,
                "Material {} has invalid yield strength",
                m.id
            );
            assert!(!m.id.is_empty(), "Material has empty ID");
            assert!(!m.name.is_empty(), "Material has empty name");
        }
    }

    #[test]
    fn test_categories() {
        let cats = categories();
        assert!(cats.contains(&"Steel".to_string()));
        assert!(cats.contains(&"Aluminum".to_string()));
        assert!(cats.contains(&"Polymer".to_string()));
    }
}
