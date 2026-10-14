//! Manufacturing intelligence — costing, fabrication planning, and welding workflows.
//!
//! This module provides the engineering calculations needed to go from a designed
//! part to a manufactured one: material costing, fabrication time estimation,
//! welding procedure specifications, and ISO 3834 quality compliance checks.

use serde::{Deserialize, Serialize};

use crate::materials::Material;

// ---------------------------------------------------------------------------
// Costing
// ---------------------------------------------------------------------------

/// A line item in a manufacturing cost estimate.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CostLineItem {
    pub category: String,
    pub description: String,
    pub unit_cost: f64,
    pub quantity: f64,
    pub total_cost: f64,
}

/// A full manufacturing cost estimate.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CostEstimate {
    pub line_items: Vec<CostLineItem>,
    pub material_cost: f64,
    pub machining_cost: f64,
    pub labor_cost: f64,
    pub overhead_cost: f64,
    pub total_cost: f64,
    pub currency: String,
}

/// Parameters for a cost estimate.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CostParams {
    /// Material from the database.
    pub material_id: String,
    /// Part volume in mm³.
    pub volume_mm3: f64,
    /// Material waste factor (1.0 = no waste, 1.2 = 20% waste).
    #[serde(default = "default_waste_factor")]
    pub waste_factor: f64,
    /// Machining time in minutes (from CAM, or estimated).
    pub machining_time_min: f64,
    /// Machine hourly rate in USD/hour.
    #[serde(default = "default_machine_rate")]
    pub machine_rate_usd_hr: f64,
    /// Labor hourly rate in USD/hour.
    #[serde(default = "default_labor_rate")]
    pub labor_rate_usd_hr: f64,
    /// Overhead multiplier (1.0 = no overhead, 1.5 = 50% overhead).
    #[serde(default = "default_overhead")]
    pub overhead_multiplier: f64,
    /// Quantity of parts.
    #[serde(default = "default_quantity")]
    pub quantity: u32,
}

fn default_waste_factor() -> f64 {
    1.15
}
fn default_machine_rate() -> f64 {
    75.0
}
fn default_labor_rate() -> f64 {
    55.0
}
fn default_overhead() -> f64 {
    1.35
}
fn default_quantity() -> u32 {
    1
}

/// Compute a manufacturing cost estimate from material properties and machining parameters.
pub fn estimate_cost(material: &Material, params: &CostParams) -> CostEstimate {
    // Material cost: volume × density × cost_per_kg × waste_factor × quantity.
    let volume_m3 = params.volume_mm3 * 1e-9;
    let mass_kg = volume_m3 * material.density_kg_m3 * params.waste_factor;
    let material_cost = mass_kg * material.cost_per_kg_usd * params.quantity as f64;

    // Machining cost: time × rate × quantity.
    let machining_hours = params.machining_time_min / 60.0;
    let machining_cost = machining_hours * params.machine_rate_usd_hr * params.quantity as f64;

    // Labor cost: setup + inspection + handling (assume 15 min/part for simple parts).
    let labor_hours_per_part = 0.25; // 15 minutes
    let labor_cost = labor_hours_per_part * params.labor_rate_usd_hr * params.quantity as f64;

    // Overhead.
    let subtotal = material_cost + machining_cost + labor_cost;
    let overhead_cost = subtotal * (params.overhead_multiplier - 1.0);
    let total_cost = subtotal + overhead_cost;

    let line_items = vec![
        CostLineItem {
            category: "Material".into(),
            description: format!(
                "{} × {:.3} kg (incl. {:.0}% waste)",
                material.name,
                mass_kg,
                (params.waste_factor - 1.0) * 100.0
            ),
            unit_cost: material.cost_per_kg_usd,
            quantity: mass_kg,
            total_cost: material_cost,
        },
        CostLineItem {
            category: "Machining".into(),
            description: format!(
                "{:.1} min at ${:.0}/hr",
                params.machining_time_min, params.machine_rate_usd_hr
            ),
            unit_cost: params.machine_rate_usd_hr,
            quantity: machining_hours,
            total_cost: machining_cost,
        },
        CostLineItem {
            category: "Labor".into(),
            description: "Setup, inspection, handling".into(),
            unit_cost: params.labor_rate_usd_hr,
            quantity: labor_hours_per_part * params.quantity as f64,
            total_cost: labor_cost,
        },
        CostLineItem {
            category: "Overhead".into(),
            description: format!(
                "{:.0}% of subtotal",
                (params.overhead_multiplier - 1.0) * 100.0
            ),
            unit_cost: overhead_cost,
            quantity: 1.0,
            total_cost: overhead_cost,
        },
    ];

    CostEstimate {
        line_items,
        material_cost,
        machining_cost,
        labor_cost,
        overhead_cost,
        total_cost,
        currency: "USD".into(),
    }
}

// ---------------------------------------------------------------------------
// Fabrication planning
// ---------------------------------------------------------------------------

/// A fabrication operation step.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FabricationStep {
    pub step_number: u32,
    pub operation: String,
    pub description: String,
    pub machine: String,
    pub estimated_time_min: f64,
    pub tools: Vec<String>,
    pub notes: String,
}

/// A fabrication plan for a part.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FabricationPlan {
    pub part_name: String,
    pub material: String,
    pub steps: Vec<FabricationStep>,
    pub total_time_min: f64,
    pub quality_requirements: Vec<String>,
}

/// Generate a fabrication plan from a part description.
///
/// This produces a standard fabrication sequence: stock prep → roughing → finishing
/// → deburring → inspection. The caller provides machining details from CAM output.
pub fn generate_fabrication_plan(
    part_name: &str,
    material: &Material,
    has_milling: bool,
    has_turning: bool,
    has_drilling: bool,
    surface_finish_ra_um: f64,
) -> FabricationPlan {
    let mut steps = Vec::new();
    let mut step_num = 1;
    let mut total_time = 0.0;

    // Stock preparation.
    steps.push(FabricationStep {
        step_number: step_num,
        operation: "Stock Preparation".into(),
        description: format!(
            "Cut {} stock to approximate size. Verify material cert matches {}.",
            material.category, material.name
        ),
        machine: "Band Saw / Shear".into(),
        estimated_time_min: 10.0,
        tools: vec!["Band saw blade".into()],
        notes: "Verify material test certificate. Mark heat number.".into(),
    });
    step_num += 1;
    total_time += 10.0;

    if has_milling {
        // Setup.
        steps.push(FabricationStep {
            step_number: step_num,
            operation: "CNC Mill Setup".into(),
            description: "Fixture stock in vise or on fixture plate. Indicate part origin.".into(),
            machine: "CNC Mill".into(),
            estimated_time_min: 15.0,
            tools: vec!["Vise / Fixture plate".into(), "Dial indicator".into()],
            notes: "Verify work coordinate system. Set tool length offsets.".into(),
        });
        step_num += 1;
        total_time += 15.0;

        // Roughing.
        steps.push(FabricationStep {
            step_number: step_num,
            operation: "Rough Milling".into(),
            description:
                "Remove bulk material to within 0.5mm of final geometry. Use aggressive parameters."
                    .into(),
            machine: "CNC Mill".into(),
            estimated_time_min: 20.0,
            tools: vec!["Roughing end mill".into()],
            notes: "Monitor tool wear. Check for chatter.".into(),
        });
        step_num += 1;
        total_time += 20.0;

        // Finishing.
        let finish_desc = if surface_finish_ra_um <= 0.8 {
            "Finish mill all surfaces to final dimension. Achieve Ra ≤ 0.8μm — may require grinding."
        } else if surface_finish_ra_um <= 1.6 {
            "Finish mill all surfaces to final dimension. Achieve Ra ≤ 1.6μm."
        } else {
            "Finish mill all surfaces to final dimension."
        };
        steps.push(FabricationStep {
            step_number: step_num,
            operation: "Finish Milling".into(),
            description: finish_desc.into(),
            machine: "CNC Mill".into(),
            estimated_time_min: 25.0,
            tools: vec!["Finish end mill".into(), "Ball end mill (if needed)".into()],
            notes: "Light cuts, high spindle speed. Verify dimensions.".into(),
        });
        step_num += 1;
        total_time += 25.0;
    }

    if has_turning {
        steps.push(FabricationStep {
            step_number: step_num,
            operation: "CNC Turning".into(),
            description: "Turn OD/ID to final dimensions. Face ends.".into(),
            machine: "CNC Lathe".into(),
            estimated_time_min: 20.0,
            tools: vec!["Turning insert".into(), "Boring bar".into()],
            notes: "Check runout. Use tailstock for long parts.".into(),
        });
        step_num += 1;
        total_time += 20.0;
    }

    if has_drilling {
        steps.push(FabricationStep {
            step_number: step_num,
            operation: "Drilling".into(),
            description: "Drill and tap all holes to specification. Deburr holes.".into(),
            machine: "CNC Mill / Drill Press".into(),
            estimated_time_min: 10.0,
            tools: vec!["Drill bits".into(), "Tap".into(), "Countersink".into()],
            notes: "Use peck drilling for deep holes. Verify thread engagement.".into(),
        });
        step_num += 1;
        total_time += 10.0;
    }

    // Deburring.
    steps.push(FabricationStep {
        step_number: step_num,
        operation: "Deburring".into(),
        description:
            "Remove all burrs and sharp edges. Break edges 0.2-0.5mm unless otherwise specified."
                .into(),
        machine: "Manual / Bench".into(),
        estimated_time_min: 10.0,
        tools: vec![
            "Deburring tool".into(),
            "File".into(),
            "Scotch-Brite".into(),
        ],
        notes: "No sharp edges allowed. Check all hole entries.".into(),
    });
    step_num += 1;
    total_time += 10.0;

    // Inspection.
    steps.push(FabricationStep {
        step_number: step_num,
        operation: "Final Inspection".into(),
        description:
            "Verify all dimensions against drawing. Check surface finish. Document results.".into(),
        machine: "CMM / Manual".into(),
        estimated_time_min: 15.0,
        tools: vec![
            "Calipers".into(),
            "Micrometers".into(),
            "Surface roughness tester".into(),
        ],
        notes: "Complete inspection report. Flag any non-conformances.".into(),
    });
    total_time += 15.0;

    let quality_requirements = vec![
        "All dimensions per drawing ±0.05mm unless noted".into(),
        format!("Surface finish Ra ≤ {}μm", surface_finish_ra_um),
        "No visible tool marks on finished surfaces".into(),
        "All holes within position tolerance".into(),
        "Material traceability maintained".into(),
    ];

    FabricationPlan {
        part_name: part_name.to_string(),
        material: material.name.clone(),
        steps,
        total_time_min: total_time,
        quality_requirements,
    }
}

// ---------------------------------------------------------------------------
// Welding workflows
// ---------------------------------------------------------------------------

/// A welding process type.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WeldProcess {
    Gmaw, // MIG/MAG
    Gtaw, // TIG
    Fcaw, // Flux-cored
    Saw,  // Submerged arc
    Smaw, // Stick
}

impl WeldProcess {
    pub fn label(&self) -> &'static str {
        match self {
            WeldProcess::Gmaw => "GMAW (MIG/MAG)",
            WeldProcess::Gtaw => "GTAW (TIG)",
            WeldProcess::Fcaw => "FCAW (Flux-Cored)",
            WeldProcess::Saw => "SAW (Submerged Arc)",
            WeldProcess::Smaw => "SMAW (Stick)",
        }
    }
}

/// A welding joint specification.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WeldJoint {
    pub joint_type: String, // "Butt", "Fillet", "Lap", "T-joint", "Edge"
    pub material: String,
    pub thickness_mm: f64,
    pub process: WeldProcess,
    pub filler_material: String,
    pub preheat_temp_c: f64,
    pub interpass_temp_c: f64,
    pub shielding_gas: String,
    pub wire_diameter_mm: f64,
    pub amperage_a: f64,
    pub voltage_v: f64,
    pub travel_speed_mm_min: f64,
    pub heat_input_kj_mm: f64,
}

/// A welding procedure specification (WPS).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WeldingProcedure {
    pub wps_number: String,
    pub joints: Vec<WeldJoint>,
    pub prequalified: bool,
    pub applicable_codes: Vec<String>,
    pub notes: String,
}

/// Compute heat input for a welding pass.
/// Heat input (kJ/mm) = (Voltage × Amperage) / (Travel speed × 1000)
pub fn compute_heat_input(amperage_a: f64, voltage_v: f64, travel_speed_mm_min: f64) -> f64 {
    if travel_speed_mm_min <= 0.0 {
        return 0.0;
    }
    let travel_speed_mm_s = travel_speed_mm_min / 60.0;
    (voltage_v * amperage_a) / (travel_speed_mm_s * 1000.0)
}

/// Recommend welding parameters for a given material and thickness.
pub fn recommend_weld_params(material: &str, thickness_mm: f64) -> WeldJoint {
    let material_lower = material.to_lowercase();

    // Determine process and parameters based on material and thickness.
    let (process, filler, gas, wire_dia, amps, volts, speed, preheat) =
        if material_lower.contains("aluminum") {
            (
                WeldProcess::Gtaw,
                "ER4043 or ER5356".into(),
                "100% Argon".into(),
                1.6,
                if thickness_mm <= 3.0 { 120.0 } else { 200.0 },
                if thickness_mm <= 3.0 { 12.0 } else { 15.0 },
                if thickness_mm <= 3.0 { 200.0 } else { 150.0 },
                20.0, // Room temp (no preheat for aluminum).
            )
        } else if material_lower.contains("stainless") {
            (
                WeldProcess::Gtaw,
                "ER308L".into(),
                "98% Ar / 2% CO2".into(),
                1.2,
                if thickness_mm <= 6.0 { 100.0 } else { 160.0 },
                if thickness_mm <= 6.0 { 10.0 } else { 12.0 },
                if thickness_mm <= 6.0 { 150.0 } else { 120.0 },
                15.0, // No preheat for austenitic stainless.
            )
        } else if material_lower.contains("titanium") {
            (
                WeldProcess::Gtaw,
                "ERTi-2".into(),
                "100% Argon (trailing shield required)".into(),
                1.2,
                if thickness_mm <= 3.0 { 80.0 } else { 140.0 },
                if thickness_mm <= 3.0 { 10.0 } else { 12.0 },
                if thickness_mm <= 3.0 { 120.0 } else { 100.0 },
                20.0, // No preheat for titanium.
            )
        } else {
            // Default: carbon/low-alloy steel.
            let preheat = if thickness_mm > 25.0 {
                150.0
            } else if thickness_mm > 12.0 {
                100.0
            } else {
                20.0
            };
            (
                WeldProcess::Gmaw,
                "ER70S-6".into(),
                "75% Ar / 25% CO2".into(),
                1.2,
                if thickness_mm <= 6.0 { 160.0 } else { 220.0 },
                if thickness_mm <= 6.0 { 22.0 } else { 26.0 },
                if thickness_mm <= 6.0 { 300.0 } else { 250.0 },
                preheat,
            )
        };

    let heat_input = compute_heat_input(amps, volts, speed);

    WeldJoint {
        joint_type: if thickness_mm <= 6.0 {
            "Fillet"
        } else {
            "Butt"
        }
        .into(),
        material: material.to_string(),
        thickness_mm,
        process,
        filler_material: filler,
        preheat_temp_c: preheat,
        interpass_temp_c: 250.0,
        shielding_gas: gas,
        wire_diameter_mm: wire_dia,
        amperage_a: amps,
        voltage_v: volts,
        travel_speed_mm_min: speed,
        heat_input_kj_mm: heat_input,
    }
}

// ---------------------------------------------------------------------------
// ISO 3834 quality compliance
// ---------------------------------------------------------------------------

/// ISO 3834 quality level.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Iso3834Level {
    /// ISO 3834-1: General quality requirements.
    Part1,
    /// ISO 3834-2: Comprehensive quality requirements.
    Part2,
    /// ISO 3834-3: Standard quality requirements.
    Part3,
    /// ISO 3834-4: Elementary quality requirements.
    Part4,
}

impl Iso3834Level {
    pub fn label(&self) -> &'static str {
        match self {
            Iso3834Level::Part1 => "ISO 3834-1: General",
            Iso3834Level::Part2 => "ISO 3834-2: Comprehensive",
            Iso3834Level::Part3 => "ISO 3834-3: Standard",
            Iso3834Level::Part4 => "ISO 3834-4: Elementary",
        }
    }
}

/// A compliance check item.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComplianceCheck {
    pub clause: String,
    pub requirement: String,
    pub status: ComplianceStatus,
    pub evidence: String,
    pub notes: String,
}

/// Status of a compliance check.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ComplianceStatus {
    Compliant,
    NonCompliant,
    PartiallyCompliant,
    NotApplicable,
    RequiresReview,
}

/// An ISO 3834 compliance report.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComplianceReport {
    pub level: Iso3834Level,
    pub checks: Vec<ComplianceCheck>,
    pub overall_status: ComplianceStatus,
    pub recommendations: Vec<String>,
}

/// Evaluate ISO 3834 compliance for a welding fabrication.
// The nine booleans ARE the ISO 3834 checklist; a struct would add no
// meaning and churn every call site.
#[allow(clippy::too_many_arguments)]
pub fn evaluate_iso3834(
    level: Iso3834Level,
    has_wps: bool,
    has_welder_qualification: bool,
    has_material_traceability: bool,
    has_ndt_plan: bool,
    has_visual_inspection: bool,
    has_dimensional_inspection: bool,
    has_heat_treatment: bool,
    has_repair_procedure: bool,
) -> ComplianceReport {
    let mut checks = Vec::new();

    // WPS (Welding Procedure Specification).
    checks.push(ComplianceCheck {
        clause: "5.3".into(),
        requirement: "Welding procedure specifications shall be prepared".into(),
        status: if has_wps {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_wps {
            "WPS documented and qualified per ISO 15614".into()
        } else {
            "No WPS found".into()
        },
        notes: String::new(),
    });

    // Welder qualification.
    checks.push(ComplianceCheck {
        clause: "5.2".into(),
        requirement: "Welders and welding operators shall be qualified".into(),
        status: if has_welder_qualification {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_welder_qualification {
            "Welder qualifications per ISO 9606-1".into()
        } else {
            "No welder qualifications found".into()
        },
        notes: String::new(),
    });

    // Material traceability.
    checks.push(ComplianceCheck {
        clause: "6.1".into(),
        requirement: "Parent material shall be traceable".into(),
        status: if has_material_traceability {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_material_traceability {
            "Material certificates with heat numbers".into()
        } else {
            "No traceability documentation".into()
        },
        notes: String::new(),
    });

    // NDT plan.
    let ndt_required = matches!(level, Iso3834Level::Part2 | Iso3834Level::Part3);
    checks.push(ComplianceCheck {
        clause: "8.2".into(),
        requirement: "Non-destructive testing plan shall be established".into(),
        status: if !ndt_required {
            ComplianceStatus::NotApplicable
        } else if has_ndt_plan {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_ndt_plan {
            "NDT plan per applicable standard".into()
        } else {
            "No NDT plan".into()
        },
        notes: if !ndt_required {
            "NDT not required for elementary level".into()
        } else {
            String::new()
        },
    });

    // Visual inspection.
    checks.push(ComplianceCheck {
        clause: "8.1".into(),
        requirement: "Visual inspection of all welds".into(),
        status: if has_visual_inspection {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_visual_inspection {
            "Visual inspection procedure documented".into()
        } else {
            "No visual inspection procedure".into()
        },
        notes: String::new(),
    });

    // Dimensional inspection.
    checks.push(ComplianceCheck {
        clause: "8.3".into(),
        requirement: "Dimensional inspection of welded assemblies".into(),
        status: if has_dimensional_inspection {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::NonCompliant
        },
        evidence: if has_dimensional_inspection {
            "Dimensional inspection records".into()
        } else {
            "No dimensional inspection records".into()
        },
        notes: String::new(),
    });

    // Heat treatment.
    checks.push(ComplianceCheck {
        clause: "7.2".into(),
        requirement: "Post-weld heat treatment when required".into(),
        status: if has_heat_treatment {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::RequiresReview
        },
        evidence: if has_heat_treatment {
            "PWHT procedure and records".into()
        } else {
            "PWHT may be required for thick sections".into()
        },
        notes: "PWHT required for material thickness > 35mm (carbon steel)".into(),
    });

    // Repair procedure.
    checks.push(ComplianceCheck {
        clause: "9".into(),
        requirement: "Repair procedure for non-conformances".into(),
        status: if has_repair_procedure {
            ComplianceStatus::Compliant
        } else {
            ComplianceStatus::PartiallyCompliant
        },
        evidence: if has_repair_procedure {
            "Repair procedure documented".into()
        } else {
            "No formal repair procedure".into()
        },
        notes: String::new(),
    });

    // Overall status.
    let non_compliant_count = checks
        .iter()
        .filter(|c| c.status == ComplianceStatus::NonCompliant)
        .count();
    let overall_status = if non_compliant_count == 0 {
        ComplianceStatus::Compliant
    } else if non_compliant_count <= 2 {
        ComplianceStatus::PartiallyCompliant
    } else {
        ComplianceStatus::NonCompliant
    };

    // Recommendations.
    let mut recommendations = Vec::new();
    if !has_wps {
        recommendations
            .push("Prepare and qualify welding procedure specifications per ISO 15614.".into());
    }
    if !has_welder_qualification {
        recommendations.push("Qualify all welders per ISO 9606-1 before production.".into());
    }
    if !has_material_traceability {
        recommendations
            .push("Establish material traceability system with heat number tracking.".into());
    }
    if ndt_required && !has_ndt_plan {
        recommendations
            .push("Develop NDT plan specifying methods, extent, and acceptance criteria.".into());
    }
    if !has_repair_procedure {
        recommendations.push("Document repair procedure for weld defects including re-weld and re-inspection requirements.".into());
    }

    ComplianceReport {
        level,
        checks,
        overall_status,
        recommendations,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::materials::Material;

    fn test_material() -> Material {
        Material {
            id: "a36".into(),
            name: "A36 Steel".into(),
            category: "Steel".into(),
            density_kg_m3: 7850.0,
            elastic_modulus_pa: 200e9,
            poisson_ratio: 0.3,
            yield_strength_pa: 250e6,
            thermal_conductivity_w_mk: 50.0,
            description: "Structural steel".into(),
            cost_per_kg_usd: 0.85,
            fatigue_sn_curve: vec![],
            corrosion_resistance: crate::materials::CorrosionResistance::Poor,
            ultimate_tensile_strength_pa: 400e6,
            specific_heat_j_kgk: 486.0,
            thermal_expansion_coeff: 12e-6,
        }
    }

    #[test]
    fn cost_estimate_basic() {
        let mat = test_material();
        let params = CostParams {
            material_id: "a36".into(),
            volume_mm3: 10000.0, // 10 cm³
            waste_factor: 1.15,
            machining_time_min: 30.0,
            machine_rate_usd_hr: 75.0,
            labor_rate_usd_hr: 55.0,
            overhead_multiplier: 1.35,
            quantity: 1,
        };
        let estimate = estimate_cost(&mat, &params);
        assert!(estimate.material_cost > 0.0);
        assert!(estimate.machining_cost > 0.0);
        assert!(estimate.total_cost > estimate.material_cost);
        assert_eq!(estimate.currency, "USD");
        assert_eq!(estimate.line_items.len(), 4);
    }

    #[test]
    fn cost_estimate_scales_with_quantity() {
        let mat = test_material();
        let params = CostParams {
            material_id: "a36".into(),
            volume_mm3: 10000.0,
            waste_factor: 1.15,
            machining_time_min: 30.0,
            machine_rate_usd_hr: 75.0,
            labor_rate_usd_hr: 55.0,
            overhead_multiplier: 1.35,
            quantity: 10,
        };
        let estimate = estimate_cost(&mat, &params);
        // 10x quantity should be roughly 10x cost.
        let single = estimate_cost(
            &mat,
            &CostParams {
                quantity: 1,
                ..params.clone()
            },
        );
        assert!(estimate.total_cost > single.total_cost * 9.0);
    }

    #[test]
    fn fabrication_plan_has_all_steps() {
        let mat = test_material();
        let plan = generate_fabrication_plan("Bracket", &mat, true, false, true, 1.6);
        assert!(plan.steps.len() >= 5); // stock, setup, rough, finish, deburr, drill, inspection
        assert!(plan.total_time_min > 0.0);
        assert!(!plan.quality_requirements.is_empty());
    }

    #[test]
    fn heat_input_calculation() {
        // 200A, 24V, 300mm/min → (24 × 200) / (300/60 × 1000) = 4800 / 5000 = 0.96 kJ/mm
        let hi = compute_heat_input(200.0, 24.0, 300.0);
        assert!((hi - 0.96).abs() < 0.01);
    }

    #[test]
    fn weld_params_recommendation() {
        let joint = recommend_weld_params("A36 Steel", 10.0);
        assert_eq!(joint.process, WeldProcess::Gmaw);
        assert!(joint.amperage_a > 0.0);
        assert!(joint.heat_input_kj_mm > 0.0);
        // Steel at 10mm thickness — preheat depends on thickness threshold.
        assert!(joint.preheat_temp_c >= 20.0);
        // Thick steel (>25mm) should have preheat.
        let thick = recommend_weld_params("A36 Steel", 30.0);
        assert!(thick.preheat_temp_c >= 100.0);
    }

    #[test]
    fn iso3834_compliant_when_all_present() {
        let report = evaluate_iso3834(
            Iso3834Level::Part2,
            true,
            true,
            true,
            true,
            true,
            true,
            true,
            true,
        );
        assert_eq!(report.overall_status, ComplianceStatus::Compliant);
        assert!(report.recommendations.is_empty());
    }

    #[test]
    fn iso3834_non_compliant_when_missing_critical() {
        let report = evaluate_iso3834(
            Iso3834Level::Part2,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
        );
        assert_eq!(report.overall_status, ComplianceStatus::NonCompliant);
        assert!(report.recommendations.len() >= 3);
    }
}
