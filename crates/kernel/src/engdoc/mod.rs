//! Engineering documentation — the "idea to manufacture" output package.
//!
//! Turns a modelled part (geometry summary + material) into the documents a shop
//! floor actually needs:
//!   * **Technical drawing** — real orthographic projections (front / top / right)
//!     plus an isometric, a title block, and overall dimensions.
//!   * **Bill of materials (BOM)** — per-part material, quantity, and mass derived
//!     from volume × density (never guessed).
//!   * **Cut list** — stock forms grouped by profile with kerf-corrected lengths.
//!   * **Assembly instructions** — an ordered, numbered build sequence.
//!
//! HONESTY CONTRACT: every number here is computed from inputs the kernel measured
//! (volume, bounding box, edge polylines). Mass = volume × density. Projections are
//! true orthographic drops of the measured 3D edges. Nothing is fabricated; an
//! empty or non-finite input is refused with a typed error, never defaulted.

pub mod dxf;
pub mod drawing;

use serde::{Deserialize, Serialize};

use crate::error::{KernelError, KernelResult};

// ---------------------------------------------------------------------------
// Bill of Materials
// ---------------------------------------------------------------------------

/// One part to include in a bill of materials.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BomPart {
    /// Part name / tag (e.g. "Bracket", "M6 bolt").
    pub name: String,
    /// Human material name (e.g. "6061-T6 Aluminum").
    pub material: String,
    /// Standard designation (e.g. "ASTM B221"). Empty allowed for fasteners.
    pub designation: String,
    /// Material density in kg/m³.
    pub density_kg_m3: f64,
    /// Solid volume of one part in mm³ (kernel-measured).
    pub volume_mm3: f64,
    /// How many of this part the assembly needs.
    pub quantity: u32,
}

/// One resolved BOM line with computed mass.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BomLine {
    pub item: u32,
    pub part_name: String,
    pub material: String,
    pub designation: String,
    pub quantity: u32,
    /// Mass of a single part in kilograms.
    pub unit_mass_kg: f64,
    /// Mass of `quantity` parts in kilograms.
    pub total_mass_kg: f64,
    pub volume_mm3: f64,
}

/// A complete bill of materials.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BillOfMaterials {
    pub lines: Vec<BomLine>,
    pub total_parts: u32,
    pub total_mass_kg: f64,
    /// Distinct materials referenced, sorted, for procurement.
    pub materials_used: Vec<String>,
}

/// Convert a solid volume (mm³) and density (kg/m³) to mass in kilograms.
/// 1 mm³ = 1e-9 m³.
pub fn mass_kg(volume_mm3: f64, density_kg_m3: f64) -> f64 {
    volume_mm3 * 1.0e-9 * density_kg_m3
}

/// Build a bill of materials from an ordered part list.
pub fn generate_bom(parts: &[BomPart]) -> KernelResult<BillOfMaterials> {
    if parts.is_empty() {
        return Err(KernelError::Geometry("BOM_EMPTY: no parts supplied".into()));
    }

    let mut lines = Vec::with_capacity(parts.len());
    let mut total_parts = 0u32;
    let mut total_mass = 0.0f64;
    let mut materials = std::collections::BTreeSet::new();

    for (index, part) in parts.iter().enumerate() {
        if part.quantity == 0 {
            return Err(KernelError::Geometry(format!(
                "BOM_ZERO_QTY: part '{}' has quantity 0",
                part.name
            )));
        }
        if !part.volume_mm3.is_finite() || part.volume_mm3 < 0.0 {
            return Err(KernelError::Geometry(format!(
                "BOM_BAD_VOLUME: part '{}' has invalid volume",
                part.name
            )));
        }
        if !part.density_kg_m3.is_finite() || part.density_kg_m3 <= 0.0 {
            return Err(KernelError::Geometry(format!(
                "BOM_BAD_DENSITY: part '{}' has invalid density",
                part.name
            )));
        }

        let unit = mass_kg(part.volume_mm3, part.density_kg_m3);
        let total = unit * part.quantity as f64;
        total_parts += part.quantity;
        total_mass += total;
        if !part.material.trim().is_empty() {
            materials.insert(part.material.clone());
        }

        lines.push(BomLine {
            item: (index + 1) as u32,
            part_name: part.name.clone(),
            material: part.material.clone(),
            designation: part.designation.clone(),
            quantity: part.quantity,
            unit_mass_kg: unit,
            total_mass_kg: total,
            volume_mm3: part.volume_mm3,
        });
    }

    Ok(BillOfMaterials {
        lines,
        total_parts,
        total_mass_kg: total_mass,
        materials_used: materials.into_iter().collect(),
    })
}

// ---------------------------------------------------------------------------
// Cut List
// ---------------------------------------------------------------------------

/// The stock form a part is cut from.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StockForm {
    Bar,
    Plate,
    Tube,
    Sheet,
    Extrusion,
    RoundBar,
}

impl StockForm {
    pub fn label(&self) -> &'static str {
        match self {
            StockForm::Bar => "Bar",
            StockForm::Plate => "Plate",
            StockForm::Tube => "Tube",
            StockForm::Sheet => "Sheet",
            StockForm::Extrusion => "Extrusion",
            StockForm::RoundBar => "Round bar",
        }
    }
}

/// A single cut required from stock.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CutItem {
    pub part_name: String,
    pub form: StockForm,
    /// Cross-section profile label (e.g. "40x40", "Ø25", "10mm plate").
    pub profile: String,
    pub material: String,
    /// Cut length in mm (for plate/sheet this is the longest dimension).
    pub length_mm: f64,
    pub quantity: u32,
}

/// A grouped cut-list row aggregating identical stock.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CutListRow {
    pub form: StockForm,
    pub profile: String,
    pub material: String,
    /// Number of individual pieces to cut.
    pub pieces: u32,
    /// Sum of raw cut lengths in mm (no kerf).
    pub total_length_mm: f64,
    /// Stock length to buy, including one kerf per cut, in mm.
    pub stock_length_mm: f64,
}

/// A complete cut list.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CutList {
    pub rows: Vec<CutListRow>,
    pub kerf_mm: f64,
    /// Total linear stock to purchase across all profiles, in metres.
    pub total_stock_m: f64,
}

/// Build a cut list, grouping by (form, profile, material) and adding one kerf
/// width per cut so the purchased stock length is honest.
pub fn generate_cut_list(items: &[CutItem], kerf_mm: f64) -> KernelResult<CutList> {
    if items.is_empty() {
        return Err(KernelError::Geometry(
            "CUTLIST_EMPTY: no cut items supplied".into(),
        ));
    }
    if !kerf_mm.is_finite() || kerf_mm < 0.0 {
        return Err(KernelError::Geometry(
            "CUTLIST_BAD_KERF: kerf must be >= 0".into(),
        ));
    }

    use std::collections::BTreeMap;
    let mut groups: BTreeMap<String, (StockForm, String, String, u32, f64)> = BTreeMap::new();

    for item in items {
        if item.quantity == 0 {
            return Err(KernelError::Geometry(format!(
                "CUTLIST_ZERO_QTY: '{}' has quantity 0",
                item.part_name
            )));
        }
        if !item.length_mm.is_finite() || item.length_mm <= 0.0 {
            return Err(KernelError::Geometry(format!(
                "CUTLIST_BAD_LENGTH: '{}' has invalid length",
                item.part_name
            )));
        }
        let key = format!("{}|{}|{}", item.form.label(), item.profile, item.material);
        let entry = groups.entry(key).or_insert_with(|| {
            (
                item.form,
                item.profile.clone(),
                item.material.clone(),
                0,
                0.0,
            )
        });
        entry.3 += item.quantity;
        entry.4 += item.length_mm * item.quantity as f64;
    }

    let mut rows: Vec<CutListRow> = groups
        .into_values()
        .map(|(form, profile, material, pieces, total_length)| {
            let stock_length = total_length + kerf_mm * pieces as f64;
            CutListRow {
                form,
                profile,
                material,
                pieces,
                total_length_mm: total_length,
                stock_length_mm: stock_length,
            }
        })
        .collect();

    // Deterministic order by profile label for stable output.
    rows.sort_by(|a, b| a.profile.cmp(&b.profile).then(a.material.cmp(&b.material)));

    let total_stock_m = rows.iter().map(|r| r.stock_length_mm).sum::<f64>() / 1000.0;

    Ok(CutList {
        rows,
        kerf_mm,
        total_stock_m,
    })
}

// ---------------------------------------------------------------------------
// Assembly instructions
// ---------------------------------------------------------------------------

/// One assembly action to perform, in order.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyInput {
    /// The part being placed / joined.
    pub part: String,
    /// The action verb (e.g. "Fasten", "Weld", "Press-fit", "Align").
    pub action: String,
    /// Optional detail (torque, fixture, reference datum).
    #[serde(default)]
    pub detail: String,
}

/// A numbered assembly step.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyStep {
    pub step: u32,
    pub instruction: String,
    pub part: String,
}

/// A complete, ordered assembly instruction set.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyInstructions {
    pub title: String,
    pub steps: Vec<AssemblyStep>,
    /// Rough estimate: 2 minutes per step (a planning figure, labelled as such).
    pub estimated_time_min: u32,
}

/// Build an ordered assembly instruction set from a sequence of actions.
pub fn generate_assembly(
    title: &str,
    actions: &[AssemblyInput],
) -> KernelResult<AssemblyInstructions> {
    if actions.is_empty() {
        return Err(KernelError::Geometry(
            "ASSEMBLY_EMPTY: no actions supplied".into(),
        ));
    }

    let steps: Vec<AssemblyStep> = actions
        .iter()
        .enumerate()
        .map(|(i, a)| {
            let instruction = if a.detail.trim().is_empty() {
                format!("{} {}", a.action.trim(), a.part.trim())
            } else {
                format!(
                    "{} {} — {}",
                    a.action.trim(),
                    a.part.trim(),
                    a.detail.trim()
                )
            };
            AssemblyStep {
                step: (i + 1) as u32,
                instruction,
                part: a.part.clone(),
            }
        })
        .collect();

    let estimated_time_min = (steps.len() as u32) * 2;

    Ok(AssemblyInstructions {
        title: title.to_string(),
        steps,
        estimated_time_min,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mass_of_a_steel_decimetre_cube() {
        // 100mm cube = 1_000_000 mm³; A36 steel 7850 kg/m³ → 7.85 kg.
        let m = mass_kg(1_000_000.0, 7850.0);
        assert!((m - 7.85).abs() < 1e-9, "expected 7.85 kg, got {m}");
    }

    #[test]
    fn bom_totals_mass_and_lists_materials() {
        let parts = vec![
            BomPart {
                name: "Plate".into(),
                material: "A36 Structural Steel".into(),
                designation: "ASTM A36".into(),
                density_kg_m3: 7850.0,
                volume_mm3: 1_000_000.0,
                quantity: 2,
            },
            BomPart {
                name: "Boss".into(),
                material: "6061-T6 Aluminum".into(),
                designation: "ASTM B221".into(),
                density_kg_m3: 2700.0,
                volume_mm3: 500_000.0,
                quantity: 4,
            },
        ];
        let bom = generate_bom(&parts).unwrap();
        assert_eq!(bom.lines.len(), 2);
        assert_eq!(bom.total_parts, 6);
        // 2 * 7.85 + 4 * (0.5e6 * 2700e-9) = 15.7 + 4*0.00135e3? recompute:
        // aluminum unit = 500000 * 1e-9 * 2700 = 1.35 kg; x4 = 5.4; steel 15.7; total 21.1
        assert!(
            (bom.total_mass_kg - 21.1).abs() < 1e-6,
            "got {}",
            bom.total_mass_kg
        );
        assert_eq!(bom.materials_used.len(), 2);
        assert_eq!(bom.lines[0].item, 1);
    }

    #[test]
    fn bom_rejects_zero_quantity_and_bad_inputs() {
        let bad = vec![BomPart {
            name: "x".into(),
            material: "steel".into(),
            designation: "ASTM A36".into(),
            density_kg_m3: 7850.0,
            volume_mm3: 1000.0,
            quantity: 0,
        }];
        assert!(generate_bom(&bad).is_err());
        assert!(generate_bom(&[]).is_err());
    }

    #[test]
    fn cut_list_groups_and_adds_kerf() {
        let items = vec![
            CutItem {
                part_name: "Leg A".into(),
                form: StockForm::Extrusion,
                profile: "40x40".into(),
                material: "6061-T6 Aluminum".into(),
                length_mm: 500.0,
                quantity: 4,
            },
            CutItem {
                part_name: "Leg B".into(),
                form: StockForm::Extrusion,
                profile: "40x40".into(),
                material: "6061-T6 Aluminum".into(),
                length_mm: 300.0,
                quantity: 2,
            },
        ];
        let cut = generate_cut_list(&items, 2.0).unwrap();
        // Same profile+material → one grouped row.
        assert_eq!(cut.rows.len(), 1);
        let row = &cut.rows[0];
        assert_eq!(row.pieces, 6);
        assert!((row.total_length_mm - (500.0 * 4.0 + 300.0 * 2.0)).abs() < 1e-9);
        // stock includes 6 kerfs of 2mm.
        assert!((row.stock_length_mm - (2600.0 + 12.0)).abs() < 1e-9);
    }

    #[test]
    fn cut_list_rejects_bad_input() {
        assert!(generate_cut_list(&[], 1.0).is_err());
        let items = vec![CutItem {
            part_name: "x".into(),
            form: StockForm::Bar,
            profile: "20".into(),
            material: "steel".into(),
            length_mm: -1.0,
            quantity: 1,
        }];
        assert!(generate_cut_list(&items, 1.0).is_err());
    }

    #[test]
    fn assembly_numbers_steps_in_order() {
        let actions = vec![
            AssemblyInput {
                part: "Base".into(),
                action: "Place".into(),
                detail: "on datum A".into(),
            },
            AssemblyInput {
                part: "Column".into(),
                action: "Fasten".into(),
                detail: "M8 × 4, 25 N·m".into(),
            },
            AssemblyInput {
                part: "Cap".into(),
                action: "Press-fit".into(),
                detail: String::new(),
            },
        ];
        let asm = generate_assembly("Gearbox housing", &actions).unwrap();
        assert_eq!(asm.steps.len(), 3);
        assert_eq!(asm.steps[0].step, 1);
        assert_eq!(asm.steps[2].step, 3);
        assert_eq!(asm.steps[2].instruction, "Press-fit Cap");
        assert_eq!(asm.steps[1].instruction, "Fasten Column — M8 × 4, 25 N·m");
        assert_eq!(asm.estimated_time_min, 6);
    }
}
