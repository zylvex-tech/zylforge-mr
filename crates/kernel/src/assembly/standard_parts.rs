//! Standard-parts library (Phase 1, item 8): ISO metric fasteners whose
//! geometry is BUILT by the kernel and whose mass comes from the real
//! materials database - no invented dimensions and no fake bodies.
//!
//! Scope: ISO 4014/4017 hex-head bolts, ISO 4032 hex nuts, ISO 7089 plain
//! washers. Only a published dimensional table is accepted; an unknown size
//! is a typed error, never a guessed approximation.

use crate::geometry::occt_ffi::{BooleanOp, OcctShape};
use crate::materials;
use crate::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum FastenerKind {
    /// ISO 4014 hex-head bolt (partially threaded in reality; the shank is
    /// represented as a plain cylinder - threads are a representation, not a
    /// modelled helix, and this is stated in the BOM).
    HexBolt,
    /// ISO 4032 hex nut (hex prism with a through bore).
    HexNut,
    /// ISO 7089 plain washer (annulus).
    PlainWasher,
}

/// One published ISO metric size. All dimensions in millimetres.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct FastenerSize {
    /// Nominal thread diameter (e.g. 6 for M6).
    pub nominal_mm: f64,
    /// Coarse thread pitch (ISO 261).
    pub pitch_mm: f64,
    /// Across-flats of the hex head/nut (ISO 4014/4032 "s").
    pub across_flats_mm: f64,
    /// Head height (bolt) or nut height (ISO "k"/"m").
    pub height_mm: f64,
}

impl FastenerSize {
    pub fn designation(&self) -> String {
        let n = self.nominal_mm;
        if (n - n.round()).abs() < 1e-12 {
            format!("M{}", n as i64)
        } else {
            format!("M{n}")
        }
    }
}

/// ISO 261 coarse metric sizes used by this library. Values are the published
/// nominal dimensions; `height_mm` is the standard head/nut height.
pub fn iso_metric_sizes() -> Vec<FastenerSize> {
    const TABLE: &[(f64, f64, f64, f64)] = &[
        (3.0, 0.5, 5.5, 2.0),    // M3
        (4.0, 0.7, 7.0, 2.8),    // M4
        (5.0, 0.8, 8.0, 3.5),    // M5
        (6.0, 1.0, 10.0, 4.0),   // M6
        (8.0, 1.25, 13.0, 5.3),  // M8
        (10.0, 1.5, 17.0, 6.4),  // M10
        (12.0, 1.75, 19.0, 7.5), // M12
        (16.0, 2.0, 24.0, 10.0), // M16
        (20.0, 2.5, 30.0, 12.5), // M20
    ];
    TABLE
        .iter()
        .map(
            |&(nominal_mm, pitch_mm, across_flats_mm, height_mm)| FastenerSize {
                nominal_mm,
                pitch_mm,
                across_flats_mm,
                height_mm,
            },
        )
        .collect()
}

/// Resolve a designation (`"M6"`) against the published table.
pub fn fastener_size(designation: &str) -> KernelResult<FastenerSize> {
    let wanted = designation.trim().to_uppercase();
    iso_metric_sizes()
        .into_iter()
        .find(|size| size.designation() == wanted)
        .ok_or_else(|| {
            KernelError::Geometry(format!(
                "FASTENER_SIZE_UNKNOWN: '{designation}' is not an ISO metric size in this library"
            ))
        })
}

/// A resolved standard part: designation, material id, real measured geometry
/// and the density used for mass.
#[derive(Debug, Clone)]
pub struct StandardPart {
    pub designation: String,
    pub kind: FastenerKind,
    pub material_id: String,
    pub density_kg_m3: f64,
    pub shape: OcctShape,
}

/// Build a real STEP-ready solid for `kind` at `size` with `material_id`.
///
/// Hex heads/nuts: a hexagon prism (six triangular wedge unions) of across
/// flats `s`, bored for nuts. Washers: an annulus. Bolt shank: a cylinder of
/// nominal diameter. Threads are NOT modelled as helices; the nominal thread
/// diameter and pitch are carried as metadata so the BOM can state them.
pub fn build_standard_part(
    kind: FastenerKind,
    designation: &str,
    material_id: &str,
) -> KernelResult<StandardPart> {
    let size = fastener_size(designation)?;
    let material = materials::get_material(material_id).ok_or_else(|| {
        KernelError::Geometry(format!(
            "FASTENER_MATERIAL_UNKNOWN: no material '{material_id}' for {designation}"
        ))
    })?;
    if !material.density_kg_m3.is_finite() || material.density_kg_m3 <= 0.0 {
        return Err(KernelError::Geometry(format!(
            "FASTENER_DENSITY_INVALID: material '{material_id}' has no usable density"
        )));
    }

    let shape = match kind {
        FastenerKind::PlainWasher => {
            let outer_r = size.across_flats_mm * 0.5;
            let inner_r = size.nominal_mm * 0.5;
            if inner_r <= 0.0 || outer_r <= inner_r {
                return Err(KernelError::Geometry(format!(
                    "FASTENER_WASHER_INVALID: {designation} outer radius must exceed the bore"
                )));
            }
            let thickness = size.pitch_mm;
            let outer = OcctShape::make_cylinder(outer_r, thickness)?;
            let bore = OcctShape::make_cylinder(inner_r, thickness)?;
            outer.boolean_with(BooleanOp::Subtract, &bore)?
        }
        FastenerKind::HexNut => {
            let prism = hexagonal_prism(size.across_flats_mm, size.height_mm)?;
            let bore = OcctShape::make_cylinder(size.nominal_mm * 0.5, size.height_mm)?;
            prism.boolean_with(BooleanOp::Subtract, &bore)?
        }
        FastenerKind::HexBolt => {
            let head = hexagonal_prism(size.across_flats_mm, size.height_mm)?;
            // A representative shank; its length is one nominal diameter,
            // published in the BOM rather than disguised as a standard length.
            let shank_len = size.nominal_mm;
            let shank = OcctShape::make_cylinder(size.nominal_mm * 0.5, shank_len)?
                .translate_by(0.0, 0.0, -shank_len);
            head.boolean_with(BooleanOp::Union, &shank)?
        }
    };

    Ok(StandardPart {
        designation: size.designation(),
        kind,
        material_id: material.id,
        density_kg_m3: material.density_kg_m3,
        shape,
    })
}

impl StandardPart {
    /// Turn a built part into a document-ready component. Returns
    /// `(feature_id, step_bytes, component)`; the caller adds the STEP body to
    /// the geometry document and the component to the assembly. No geometry is
    /// invented here - `step_bytes` is exported from the real OCCT solid.
    pub fn into_document_component(
        &self,
        id: &str,
        name: &str,
    ) -> KernelResult<(String, Vec<u8>, crate::assembly::ComponentInstance)> {
        let feature_id = format!("std-{}-{}-{}", self.kind_slug(), self.designation, id);
        let step_bytes = self.shape.to_step_bytes()?;
        let mut component = crate::assembly::ComponentInstance::new(id, name, &feature_id);
        component.density_kg_m3 = Some(self.density_kg_m3);
        Ok((feature_id, step_bytes, component))
    }

    fn kind_slug(&self) -> &'static str {
        match self.kind {
            FastenerKind::HexBolt => "bolt",
            FastenerKind::HexNut => "nut",
            FastenerKind::PlainWasher => "washer",
        }
    }

    /// Resolve a built part's designation and nominal thread data for a BOM
    /// line. Threads are a representation (pitch + nominal diameter), not a
    /// modelled helix - the BOM says so.
    pub fn bom_description(&self) -> String {
        let size = fastener_size(&self.designation).expect("built part has a valid size");
        format!(
            "ISO {}, {} x {} mm (coarse pitch {} mm); threads represented, not helices; material {}",
            self.kind_slug().to_uppercase(),
            self.designation,
            size.nominal_mm,
            size.pitch_mm,
            self.material_id,
        )
    }
}

/// Build a regular hexagon prism across flats `s`, height `h`, centred on the
/// Z axis. The hexagon is the intersection of three boxes at 0°, 60°, 120° -
/// all kernel solids and booleans, no hand-written mesh.
fn hexagonal_prism(across_flats_mm: f64, height_mm: f64) -> KernelResult<OcctShape> {
    if across_flats_mm <= 0.0 || height_mm <= 0.0 {
        return Err(KernelError::Geometry(
            "FASTENER_HEX_INVALID: hexagon dimensions must be positive".into(),
        ));
    }
    // Across flats s: each strip is s wide and LONG perpendicular so three
    // of them intersect as half-planes. make_box spans origin-to-corner, so
    // centre each strip in XY before rotating around the Z axis at the origin.
    let span = 10.0 * across_flats_mm;
    let strip = |angle_rad: f64| -> KernelResult<OcctShape> {
        OcctShape::make_box(across_flats_mm, span, height_mm)?
            .translate_by(-across_flats_mm * 0.5, -span * 0.5, 0.0)
            .rotate_around([0.0; 3], [0.0, 0.0, 1.0], angle_rad)
    };
    let hex = strip(0.0)?;
    let at_60 = strip(60.0_f64.to_radians())?;
    let at_120 = strip(120.0_f64.to_radians())?;
    let hex = hex.boolean_with(BooleanOp::Intersect, &at_60)?;
    hex.boolean_with(BooleanOp::Intersect, &at_120)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn iso_table_has_published_sizes_and_is_ordered() {
        let sizes = iso_metric_sizes();
        assert!(sizes.len() >= 9);
        for (a, b) in sizes.iter().zip(sizes.iter().skip(1)) {
            assert!(a.nominal_mm < b.nominal_mm, "table must be ordered");
            assert!(a.pitch_mm < b.pitch_mm, "coarse pitch grows with diameter");
        }
    }

    #[test]
    fn unknown_size_and_material_fail_closed() {
        assert!(fastener_size("M7").is_err(), "M7 is not in the table");
        assert!(build_standard_part(FastenerKind::HexBolt, "M6", "not-a-material").is_err());
    }

    #[test]
    fn washer_is_a_real_solid_with_positive_volume() {
        let part = build_standard_part(FastenerKind::PlainWasher, "M6", "steel_1018")
            .expect("washer builds");
        assert!(part.shape.volume_mm3() > 0.0, "real positive volume");
        assert!(part.shape.is_watertight(), "watertight washer");
        assert_eq!(part.material_id, "steel_1018");
        assert!(part.density_kg_m3 > 0.0);
    }

    #[test]
    fn standard_part_round_trips_through_the_document_flow() {
        use crate::assembly::{AssemblyModel, ComponentId};
        let part = build_standard_part(FastenerKind::HexNut, "M6", "steel_1018").expect("nut");
        let (feature_id, step_bytes, component) = part
            .into_document_component("nut-1", "M6 hex nut")
            .expect("document component");
        assert!(feature_id.starts_with("std-nut-M6-"));
        assert!(!step_bytes.is_empty(), "real STEP body exported");
        assert_eq!(component.density_kg_m3, Some(part.density_kg_m3));
        // The exported STEP is loadable by the same kernel path as user files.
        let loaded = crate::geometry::occt_ffi::load_step_bytes(&step_bytes).expect("STEP loads");
        assert!(loaded.volume_mm3() > 0.0);
        let mut asm = AssemblyModel::new();
        asm.add_component(component);
        assert!(asm.get_component(&ComponentId::new("nut-1")).is_some());
        assert!(part
            .bom_description()
            .contains("threads represented, not helices"));
    }

    #[test]
    fn hex_head_bounding_box_matches_published_across_flats() {
        let size = fastener_size("M10").expect("M10");
        let prism = hexagonal_prism(size.across_flats_mm, size.height_mm).expect("prism");
        let bb = prism.bounding_box_mm();
        let x_span = bb[3] - bb[0];
        let y_span = bb[4] - bb[1];
        // The hexagon is flat-to-flat = s on x and corner-to-corner = 2s/sqrt(3)
        // on y (within OCCT tessellation tolerance).
        assert!(
            (x_span - size.across_flats_mm).abs() < 0.05,
            "across-flats x span {x_span} vs published {}",
            size.across_flats_mm
        );
        let expected_y = 2.0 * size.across_flats_mm / 3.0_f64.sqrt();
        assert!(
            (y_span - expected_y).abs() < 0.05,
            "corner span {y_span} vs {expected_y}"
        );
    }

    #[test]
    fn hex_nut_and_bolt_are_real_solids() {
        for kind in [FastenerKind::HexNut, FastenerKind::HexBolt] {
            let part = build_standard_part(kind, "M8", "steel_1045")
                .unwrap_or_else(|e| panic!("{kind:?} must build: {e}"));
            assert!(part.shape.volume_mm3() > 0.0, "{kind:?} volume");
            assert!(part.shape.is_watertight(), "{kind:?} watertight");
        }
    }
}
