//! OCCT FFI bridge — cadrum-backed (OCCT 8.0.0, statically linked, MIT crate).
//!
//! This is the ONLY module that touches `cadrum`. All other ZylForge code works
//! against the ZylForge-owned types in `mod.rs`. Raw OCCT C++ FFI is a future
//! swap behind this same interface (see docs/architecture/GEOMETRY_DOMAIN_MODEL.md).
//!
//! Unit contract: OCCT normalizes STEP SI units to **millimetres** internally;
//! every value exposed here is mm / mm² / mm³.

use std::path::Path;

use cadrum::{DVec3, Solid, Tessellation};

use super::{EdgeData, EdgePolylineData, FaceData, MassProperties, MeshData, GEOMETRY_MESH_VERSION};
use crate::{KernelError, KernelResult};

/// Provisional application resource/precision policy for box primitives.
///
/// These values are not machine-envelope, manufacturability, or engineering
/// validity limits. They keep native construction and the renderer's f32 mesh
/// representation within a deliberately bounded range until product-specific
/// machine and document policies exist.
pub const MIN_BOX_DIMENSION_MM: f64 = 0.01;
pub const MAX_BOX_DIMENSION_MM: f64 = 10_000.0;
pub const MAX_BOX_VOLUME_MM3: f64 = 1_000_000_000_000.0;

pub fn validate_box_dimensions(dx: f64, dy: f64, dz: f64) -> KernelResult<()> {
    for (label, value) in [("dx", dx), ("dy", dy), ("dz", dz)] {
        if !value.is_finite() {
            return Err(KernelError::Geometry(format!(
                "BOX_DIMENSION_NON_FINITE: box dimension {label} must be finite (got {value} mm)"
            )));
        }
        if value < MIN_BOX_DIMENSION_MM {
            return Err(KernelError::Geometry(format!(
                "BOX_DIMENSION_BELOW_MINIMUM: box dimension {label} must be at least {MIN_BOX_DIMENSION_MM} mm (got {value} mm)"
            )));
        }
        if value > MAX_BOX_DIMENSION_MM {
            return Err(KernelError::Geometry(format!(
                "BOX_DIMENSION_EXCEEDS_MAXIMUM: box dimension {label} must not exceed {MAX_BOX_DIMENSION_MM} mm (got {value} mm)"
            )));
        }
    }

    let volume = dx * dy * dz;
    if !volume.is_finite() || volume > MAX_BOX_VOLUME_MM3 {
        return Err(KernelError::Geometry(format!(
            "BOX_VOLUME_EXCEEDS_MAXIMUM: box volume must not exceed {MAX_BOX_VOLUME_MM3} mm^3 (got {volume} mm^3)"
        )));
    }
    Ok(())
}

/// Provisional policy for cylinder primitives — same spirit as the box limits.
pub const MIN_CYLINDER_DIMENSION_MM: f64 = 0.01;
pub const MAX_CYLINDER_DIMENSION_MM: f64 = 10_000.0;

pub fn validate_cylinder_dimensions(r_mm: f64, h_mm: f64) -> KernelResult<()> {
    for (label, value) in [("radius", r_mm), ("height", h_mm)] {
        if !value.is_finite() {
            return Err(KernelError::Geometry(format!(
                "CYLINDER_DIMENSION_NON_FINITE: cylinder {label} must be finite (got {value} mm)"
            )));
        }
        if value < MIN_CYLINDER_DIMENSION_MM {
            return Err(KernelError::Geometry(format!(
                "CYLINDER_DIMENSION_BELOW_MINIMUM: cylinder {label} must be at least {MIN_CYLINDER_DIMENSION_MM} mm (got {value} mm)"
            )));
        }
        if value > MAX_CYLINDER_DIMENSION_MM {
            return Err(KernelError::Geometry(format!(
                "CYLINDER_DIMENSION_EXCEEDS_MAXIMUM: cylinder {label} must not exceed {MAX_CYLINDER_DIMENSION_MM} mm (got {value} mm)"
            )));
        }
    }
    Ok(())
}

/// Provisional translation policy: each component must be finite and bounded
/// (same magnitude ceiling as the primitives, applied to the translation vector
/// length so a huge move cannot create an unbounded bounding box).
pub const MAX_TRANSLATION_MM: f64 = 1_000_000.0;

pub fn validate_translation(dx: f64, dy: f64, dz: f64) -> KernelResult<()> {
    let mag = (dx * dx + dy * dy + dz * dz).sqrt();
    if !mag.is_finite() {
        return Err(KernelError::Geometry(
            "TRANSLATION_NON_FINITE: translation vector must be finite".into(),
        ));
    }
    if mag > MAX_TRANSLATION_MM {
        return Err(KernelError::Geometry(format!(
            "TRANSLATION_EXCEEDS_MAXIMUM: translation magnitude must not exceed {MAX_TRANSLATION_MM} mm (got {mag} mm)"
        )));
    }
    Ok(())
}

/// A real OCCT-backed shape. `cadrum::Solid` is `Send` but not `Sync`; each
/// handle owns its shape and is moved, never shared across threads.
#[derive(Clone)]
pub struct OcctShape {
    solid: Solid,
}

impl std::fmt::Debug for OcctShape {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        // cadrum::Solid does not implement Debug; print kernel-derived facts.
        f.debug_struct("OcctShape")
            .field("volume_mm3", &self.volume_mm3())
            .field("area_mm2", &self.area_mm2())
            .field("center_mm", &self.center_mm())
            .field("bounding_box_mm", &self.bounding_box_mm())
            .field("is_null", &self.is_null())
            .field("faces", &self.face_count())
            .field("edges", &self.edge_count())
            .finish()
    }
}

impl OcctShape {
    pub fn from_solid(solid: Solid) -> Self {
        Self { solid }
    }

    /// Construct a real axis-aligned box primitive spanning the origin to
    /// `(dx, dy, dz)` millimetres, via OCCT's `BRepPrimAPI_MakeBox` (exposed by
    /// cadrum as `Solid::cube`). This is the low-level native boundary, invoked
    /// by the isolated worker child process (`zylforge-step-parser --create-box`
    /// / `--export-box`); the parent application never calls it directly.
    ///
    /// Every downstream fact (volume, area, faces, edges, mesh) is then MEASURED
    /// from the constructed solid by the same code path as loaded STEP files —
    /// nothing is hardcoded. Returns `Err` for non-finite or non-positive
    /// dimensions, or if OCCT yields a null solid.
    pub fn make_box(dx: f64, dy: f64, dz: f64) -> KernelResult<Self> {
        // This is the final native boundary. Even if a caller bypasses the
        // planner, unbounded or non-finite values never reach OCCT.
        validate_box_dimensions(dx, dy, dz)?;
        let solid = Solid::cube(DVec3::new(0.0, 0.0, 0.0), DVec3::new(dx, dy, dz));
        if solid.is_null() {
            return Err(KernelError::Geometry(
                "OCCT produced a null solid for the requested box".into(),
            ));
        }
        Ok(Self { solid })
    }

    /// Construct a real cylinder primitive of radius `r_mm` and height `h_mm`,
    /// spanning the origin to `(0, 0, h_mm)` along the +Z axis, via OCCT's
    /// `BRepPrimAPI_MakeCylinder` (exposed by cadrum as `Solid::cylinder`). This
    /// is the low-level native boundary invoked by the isolated worker child
    /// process (`zylforge-step-parser --create-cylinder`). Radius and height must
    /// be finite and strictly positive.
    pub fn make_cylinder(r_mm: f64, h_mm: f64) -> KernelResult<Self> {
        validate_cylinder_dimensions(r_mm, h_mm)?;
        let solid = Solid::cylinder(r_mm, DVec3::new(0.0, 0.0, h_mm));
        if solid.is_null() {
            return Err(KernelError::Geometry(
                "OCCT produced a null solid for the requested cylinder".into(),
            ));
        }
        Ok(Self { solid })
    }

    /// Load a STEP file and translate the resulting solid by `(dx, dy, dz)`
    /// millimetres in one native call. This is the isolated-worker primitive for
    /// the `--transform-step` command: the parent never holds a `Solid`, so a
    /// translate on an existing body re-ingests its serialized STEP bytes in a
    /// fresh child, applies the rigid transform, and measures the result with
    /// the same code path as every other shape.
    pub fn load_step_transform(
        path: &Path,
        dx: f64,
        dy: f64,
        dz: f64,
    ) -> KernelResult<Self> {
        validate_translation(dx, dy, dz)?;
        let shape = load_step(path)?;
        Ok(shape.translate_by(dx, dy, dz))
    }

    /// Rigid translation by `(dx, dy, dz)` millimetres via OCCT's
    /// `BRepBuilderAPI_Transform` (exposed by cadrum as `Solid::translate`).
    /// Returns a new shape; the receiver is consumed.
    pub fn translate_by(self, dx: f64, dy: f64, dz: f64) -> Self {
        Self {
            solid: self.solid.translate(cadrum::DVec3::new(dx, dy, dz)),
        }
    }

    /// Serialize this solid to a STEP (AP242) byte buffer via OCCT's writer.
    /// Used by the export path (§19) so a created primitive can round-trip to a
    /// real, independently-openable CAD file. Returns `Err` on writer failure.
    pub fn to_step_bytes(&self) -> KernelResult<Vec<u8>> {
        let mut buf: Vec<u8> = Vec::new();
        Solid::write_step([&self.solid], &mut buf)
            .map_err(|e| KernelError::Geometry(e.to_string()))?;
        Ok(buf)
    }

    pub fn volume_mm3(&self) -> f64 {
        self.solid.volume().abs()
    }

    pub fn area_mm2(&self) -> f64 {
        self.solid.area().abs()
    }

    pub fn center_mm(&self) -> [f64; 3] {
        let c = self.solid.center();
        [c.x, c.y, c.z]
    }

    /// `[xmin, ymin, zmin, xmax, ymax, zmax]` in millimetres.
    pub fn bounding_box_mm(&self) -> [f64; 6] {
        let [min, max] = self.solid.bounding_box();
        [min.x, min.y, min.z, max.x, max.y, max.z]
    }

    pub fn is_null(&self) -> bool {
        self.solid.is_null()
    }

    pub fn face_count(&self) -> usize {
        self.solid.iter_face().count()
    }

    pub fn edge_count(&self) -> usize {
        self.solid.iter_edge().count()
    }

    /// Rigid-body mass properties from OCCT `GProp` (via cadrum), assuming
    /// uniform unit density. Volume/area are in mm³/mm², the centre of mass in
    /// mm, and the inertia tensor is taken about the world origin (cadrum's
    /// `inertia()` convention). These are real measured values — never derived
    /// from bounding boxes or counts.
    pub fn mass_properties(&self) -> MassProperties {
        let center = self.solid.center();
        let inertia = self.solid.inertia();
        MassProperties {
            volume_mm3: self.solid.volume().abs(),
            surface_area_mm2: self.solid.area().abs(),
            center_of_mass_mm: [center.x, center.y, center.z],
            // glam::DMat3 is column-major; expose row-major [i][j] for the wire.
            inertia_tensor: [
                [inertia.x_axis.x, inertia.y_axis.x, inertia.z_axis.x],
                [inertia.x_axis.y, inertia.y_axis.y, inertia.z_axis.y],
                [inertia.x_axis.z, inertia.y_axis.z, inertia.z_axis.z],
            ],
        }
    }

    /// Real per-face topology: stable OCCT identity plus the set of boundary
    /// edge ids. This is entity-level data, measured by the kernel.
    pub fn faces(&self) -> Vec<FaceData> {
        self.solid
            .iter_face()
            .map(|face| FaceData {
                id: face.id(),
                edge_ids: face.iter_edge().map(|edge| edge.id()).collect(),
            })
            .collect()
    }

    /// Real per-edge topology: stable identity, endpoints, closure, and a
    /// measured curve length via OCCT tessellation at a fixed 0.01 mm chord
    /// tolerance (closing segment included for closed edges).
    pub fn edges(&self) -> Vec<EdgeData> {
        let tessellation = Tessellation {
            deflection_linear: 0.01,
            relative_linear: false,
            ..Tessellation::default()
        };
        self.solid
            .iter_edge()
            .map(|edge| {
                let start = edge.start_point();
                let end = edge.end_point();
                let is_closed = edge.is_closed();
                let points = edge.approximation_segments(tessellation);
                let length_mm = polyline_length(&points, is_closed);
                EdgeData {
                    id: edge.id(),
                    start_mm: [start.x, start.y, start.z],
                    end_mm: [end.x, end.y, end.z],
                    is_closed,
                    length_mm,
                    polyline_mm: points.iter().map(|p| [p.x, p.y, p.z]).collect(),
                }
            })
            .collect()
    }

    /// Derived watertightness (GEOMETRY_DOMAIN_MODEL.md §5): shape exists,
    /// positive finite volume, positive finite area, non-degenerate bbox.
    pub fn is_watertight(&self) -> bool {
        if self.solid.is_null() {
            return false;
        }
        let v = self.volume_mm3();
        let a = self.area_mm2();
        if !v.is_finite() || !a.is_finite() || v <= 0.0 || a <= 0.0 {
            return false;
        }
        let bb = self.bounding_box_mm();
        bb[0] < bb[3] && bb[1] < bb[4] && bb[2] < bb[5]
    }

    /// Tessellate the solid into renderer-safe plain data. Face IDs come from
    /// OCCT per triangle; edge polylines are generated from the same fixed
    /// tolerance and retain their OCCT topology IDs.
    pub fn mesh_data(&self) -> KernelResult<MeshData> {
        let tessellation = Tessellation {
            deflection_linear: 0.1,
            relative_linear: false,
            ..Tessellation::default()
        };
        let mesh = Solid::mesh([&self.solid], tessellation)
            .map_err(|e| KernelError::Geometry(e.to_string()))?;
        let edges = self
            .solid
            .iter_edge()
            .map(|edge| EdgePolylineData {
                id: edge.id(),
                points_mm: edge
                    .approximation_segments(tessellation)
                    .iter()
                    .map(|p| [p.x as f32, p.y as f32, p.z as f32])
                    .collect(),
            })
            .collect();

        Ok(MeshData {
            schema_version: GEOMETRY_MESH_VERSION,
            vertices: mesh
                .vertices
                .iter()
                .map(|p| [p.x as f32, p.y as f32, p.z as f32])
                .collect(),
            normals: mesh
                .normals
                .iter()
                .map(|n| [n.x as f32, n.y as f32, n.z as f32])
                .collect(),
            indices: mesh.indices.iter().map(|i| *i as u32).collect(),
            face_ids: mesh.face_ids,
            edges,
            bounds_mm: self.bounding_box_mm(),
        })
    }
}

/// Sum of successive segment lengths over the polyline. For closed edges the
/// closing segment (last point back to the first) is added when the polyline
/// does not already repeat the first point, so closed curves measure their full
/// perimeter; open curves are the plain successive-segment sum. Skipping a
/// ~zero closing segment makes this robust to either cadrum closing-point
/// convention.
fn polyline_length(points: &[cadrum::DVec3], is_closed: bool) -> f64 {
    let mut acc = 0.0;
    for pair in points.windows(2) {
        acc += (pair[1] - pair[0]).length();
    }
    if is_closed && points.len() >= 2 {
        let closing = (points[points.len() - 1] - points[0]).length();
        if closing > 1e-9 {
            acc += closing;
        }
    }
    acc
}

/// Load a STEP file into a real OCCT shape (in-process, trusted path).
///
/// Returns `Err(KernelError::Geometry)` when the file is missing, unreadable,
/// or transfers zero solids. USER-SUPPLIED files must go through the isolated
/// child process instead (`isolated_parser::parse_step_isolated`) — this
/// function is the low-level primitive used by the parser child process.
pub fn load_step(path: &Path) -> KernelResult<OcctShape> {
    if !path.exists() {
        return Err(KernelError::Geometry(format!("File not found: {:?}", path)));
    }
    let mut file = std::fs::File::open(path).map_err(KernelError::Io)?;
    let mut solids =
        Solid::read_step(&mut file).map_err(|e| KernelError::Geometry(e.to_string()))?;
    let solid = match solids.len() {
        0 => return Err(KernelError::Geometry("STEP file contains no solids".into())),
        1 => solids.pop().expect("length checked"),
        count => {
            return Err(KernelError::Geometry(format!(
                "STEP file contains {count} solids; multi-solid assemblies are not yet supported and were not loaded"
            )))
        }
    };
    Ok(OcctShape::from_solid(solid))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    /// Golden-path Phase A evidence for the EXPORT stage: a real box is
    /// serialized to STEP (the §19 export path), then re-imported through the
    /// same OCCT reader, and its measured facts must survive the round-trip.
    /// This raises "exported STEP is valid CAD" from "has an ISO-10303 header"
    /// to "re-parseable by OCCT with preserved geometry" — integration-level,
    /// and complementary to (not a substitute for) opening it in FreeCAD.
    #[test]
    fn exported_step_reimports_through_occt_with_preserved_measurements() {
        let solid = OcctShape::make_box(100.0, 50.0, 20.0).expect("box must build");
        let bytes = solid.to_step_bytes().expect("STEP export must succeed");
        assert!(
            String::from_utf8_lossy(&bytes[..bytes.len().min(64)]).contains("ISO-10303"),
            "exported bytes must be genuine STEP"
        );

        let dir = std::env::temp_dir().join(format!("zf-occt-roundtrip-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("roundtrip.step");
        {
            let mut file = std::fs::File::create(&path).unwrap();
            file.write_all(&bytes).unwrap();
            file.sync_all().unwrap();
        }

        let reimported = load_step(&path).expect("exported STEP must re-import through OCCT");
        assert!(
            (reimported.volume_mm3() - 100_000.0).abs() < 0.1,
            "re-imported volume must match 100000 mm^3: got {}",
            reimported.volume_mm3()
        );
        assert_eq!(reimported.face_count(), 6, "re-imported box must have 6 faces");
        assert_eq!(reimported.edge_count(), 12, "re-imported box must have 12 edges");
        assert!(reimported.is_watertight(), "re-imported solid must be watertight");

        let _ = std::fs::remove_dir_all(dir);
    }
}

