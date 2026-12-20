//! Assembly STEP exchange with product structure (AP242 on export).
//!
//! The single-shape STEP path writes one anonymous compound - an assembly
//! needs each component's name and placement to survive the file. This module
//! bridges the assembly document and the geometry kernel's XDE-backed
//! assembly reader/writer, and it never guesses a pairing: when a component
//! holds more than one solid, the per-component mapping breaks and the import
//! says so instead of mispairing names with geometry.

use crate::geometry::occt_ffi::{load_step_bytes_multi, OcctShape};
use crate::{KernelError, KernelResult};

/// One component in an assembly STEP exchange.
///
/// `transform` is the component's placement in the assembly (row-major 4x4,
/// row-vector convention - translation in row 3), and `step_bytes` is its
/// LOCAL geometry: the placement is written as the product location, never
/// baked into the shape.
#[derive(Debug, Clone, PartialEq)]
pub struct AssemblyStepComponent {
    pub name: String,
    pub transform: [[f64; 4]; 4],
    pub step_bytes: Vec<u8>,
}

/// Write components as a STEP AP242 assembly (product structure, names and
/// placements). Returns the file bytes.
///
/// A component whose bytes do not parse into at least one solid is an error
/// naming it - exporting an empty product would look like a successful export.
pub fn export_step_assembly(
    components: &[AssemblyStepComponent],
    root_name: &str,
) -> KernelResult<Vec<u8>> {
    if components.is_empty() {
        return Err(KernelError::Geometry(
            "an assembly STEP export needs at least one component".into(),
        ));
    }
    // Parse every component first: the cadrum writer borrows all shapes for
    // the duration of the write, so they must outlive it together.
    let parsed: Vec<Vec<OcctShape>> = components
        .iter()
        .map(|component| {
            load_step_bytes_multi(&component.step_bytes)
                .map_err(|e| KernelError::Geometry(format!("component '{}': {e}", component.name)))
        })
        .collect::<KernelResult<_>>()?;

    // (name, placement, local solids) per component, ready for the writer.
    type StepEntry<'a> = (&'a str, &'a [[f64; 4]; 4], Vec<cadrum::Solid>);
    let entries: Vec<StepEntry> = components
        .iter()
        .zip(&parsed)
        .map(|(component, shapes)| {
            (
                component.name.as_str(),
                &component.transform,
                shapes.iter().map(|shape| shape.solid().clone()).collect(),
            )
        })
        .collect();
    let mut buf: Vec<u8> = Vec::new();
    cadrum::write_step_assembly(
        entries
            .iter()
            .map(|(name, transform, solids)| (*name, *transform, solids.as_slice())),
        root_name,
        &mut buf,
    )
    .map_err(|e| KernelError::Geometry(format!("assembly STEP write failed: {e}")))?;
    Ok(buf)
}

/// Read a STEP assembly back into components: per leaf product, its name, its
/// world placement and its local geometry as STEP bytes.
///
/// Refuses (with both counts) when the file's solid count does not match its
/// component count - a component made of several solids cannot be paired with
/// one name without guessing.
pub fn import_step_assembly(bytes: &[u8]) -> KernelResult<Vec<AssemblyStepComponent>> {
    let mut cursor = std::io::Cursor::new(bytes);
    let (names, flat_transforms, solids) = cadrum::read_step_assembly(&mut cursor)
        .map_err(|e| KernelError::Geometry(format!("assembly STEP read failed: {e}")))?;
    if names.len() != solids.len() {
        return Err(KernelError::Geometry(format!(
            "assembly STEP has {} named component(s) but {} solid(s): a component \
             holding several solids cannot be paired with one name",
            names.len(),
            solids.len()
        )));
    }
    names
        .into_iter()
        .zip(flat_transforms)
        .zip(solids)
        .map(|((name, flat), solid)| {
            let mut transform = [[0.0_f64; 4]; 4];
            for (row, chunk) in transform.iter_mut().zip(flat.chunks_exact(4)) {
                row.copy_from_slice(chunk);
            }
            let mut step_bytes = Vec::new();
            cadrum::Solid::write_step([&solid], &mut step_bytes).map_err(|e| {
                KernelError::Geometry(format!("component '{name}' re-export failed: {e}"))
            })?;
            Ok(AssemblyStepComponent {
                name,
                transform,
                step_bytes,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A round trip through the AP242 writer and reader: component count,
    /// names, placements and per-component volumes all survive, and the file
    /// really carries the product structure (the reader recovers the names).
    #[test]
    fn assembly_step_round_trips_structure_names_and_placements() {
        let plate = OcctShape::make_box(100.0, 50.0, 20.0).expect("plate");
        let pin = OcctShape::make_box(10.0, 10.0, 30.0).expect("pin");
        let mut placement = [[0.0_f64; 4]; 4];
        for (i, row) in placement.iter_mut().enumerate() {
            row[i] = 1.0;
        }
        placement[3] = [120.0, -40.0, 5.0, 1.0];
        let components = vec![
            AssemblyStepComponent {
                name: "Plate".into(),
                transform: super::super::identity_matrix(),
                step_bytes: plate.to_step_bytes().expect("plate bytes"),
            },
            AssemblyStepComponent {
                name: "Pin".into(),
                transform: placement,
                step_bytes: pin.to_step_bytes().expect("pin bytes"),
            },
        ];

        let bytes = export_step_assembly(&components, "Demo Assembly").expect("export");
        let text = String::from_utf8_lossy(&bytes);
        assert!(
            text.contains("PRODUCT") && text.contains("Demo Assembly"),
            "the file must carry a real product structure"
        );

        let back = import_step_assembly(&bytes).expect("import");
        assert_eq!(back.len(), 2, "one component per part");
        assert_eq!(back[0].name, "Plate");
        assert_eq!(back[1].name, "Pin");
        // Placements come back exactly (identity, and the translated one).
        for (a, b) in back[0].transform.iter().zip(components[0].transform.iter()) {
            for (x, y) in a.iter().zip(b.iter()) {
                assert!((x - y).abs() < 1e-12, "identity placement drifted");
            }
        }
        for (a, b) in back[1].transform.iter().zip(components[1].transform.iter()) {
            for (x, y) in a.iter().zip(b.iter()) {
                assert!(
                    (x - y).abs() < 1e-9,
                    "placement must survive the round trip: {a:?} vs {b:?}"
                );
            }
        }
        // Geometry survives: the plate keeps its measured volume.
        let plate_back = load_step_bytes_multi(&back[0].step_bytes).expect("plate back");
        let volume: f64 = plate_back.iter().map(|s| s.volume_mm3()).sum();
        assert!(
            (volume - 100_000.0).abs() < 1e-6,
            "plate volume must be 100x50x20, got {volume}"
        );
    }

    /// An empty assembly is refused - an empty product file would look like a
    /// successful export of nothing.
    #[test]
    fn export_refuses_an_empty_assembly() {
        let err = export_step_assembly(&[], "Empty").unwrap_err();
        assert!(err.to_string().contains("at least one component"), "{err}");
    }
}
