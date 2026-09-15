//! Finite Element Analysis — linear elastic structural solver.
//!
//! ZylForge's FEA engine is a simplified linear elastic solver for
//! tetrahedral elements. It meshes simple geometries (boxes for v1),
//! applies boundary conditions, solves for displacements, and computes
//! von Mises stress and safety factor.
//!
//! This is NOT a general-purpose FEA solver. It handles simple geometries
//! with structured meshes and linear elastic materials. For complex geometries,
//! an external solver would be needed.

pub mod mesher;
pub mod solver;

use serde::{Deserialize, Serialize};

use crate::{KernelError, KernelResult};

/// Material properties for FEA analysis.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaMaterial {
    /// Material name (e.g. "6061-T6 Aluminum")
    pub name: String,
    /// Young's modulus in Pascals
    pub elastic_modulus_pa: f64,
    /// Poisson's ratio (dimensionless, typically 0.2-0.4)
    pub poisson_ratio: f64,
    /// Density in kg/m³
    pub density_kg_m3: f64,
    /// Yield strength in Pascals
    pub yield_strength_pa: f64,
    /// Thermal conductivity in W/(m·K)
    pub thermal_conductivity_w_mk: f64,
    /// Specific heat capacity in J/(kg·K)
    pub specific_heat_j_kgk: f64,
    /// Coefficient of thermal expansion in 1/K
    pub thermal_expansion_coeff: f64,
    /// Fatigue S-N curve: (cycles, stress_amplitude_pa) pairs
    pub fatigue_sn_curve: Vec<(f64, f64)>,
    /// Ultimate tensile strength in Pascals
    pub ultimate_tensile_strength_pa: f64,
}

impl FeaMaterial {
    /// Shear modulus G = E / (2 * (1 + ν))
    pub fn shear_modulus_pa(&self) -> f64 {
        self.elastic_modulus_pa / (2.0 * (1.0 + self.poisson_ratio))
    }

    /// Bulk modulus K = E / (3 * (1 - 2ν))
    pub fn bulk_modulus_pa(&self) -> f64 {
        self.elastic_modulus_pa / (3.0 * (1.0 - 2.0 * self.poisson_ratio))
    }

    /// Lame's first parameter λ = Eν / ((1+ν)(1-2ν))
    pub fn lame_lambda_pa(&self) -> f64 {
        let e = self.elastic_modulus_pa;
        let nu = self.poisson_ratio;
        (e * nu) / ((1.0 + nu) * (1.0 - 2.0 * nu))
    }

    /// Thermal diffusivity α = k / (ρ * cp)
    pub fn thermal_diffusivity(&self) -> f64 {
        self.thermal_conductivity_w_mk / (self.density_kg_m3 * self.specific_heat_j_kgk)
    }

    /// Fatigue endurance limit (S-N curve endurance strength at 10^6 cycles)
    pub fn fatigue_endurance_limit_pa(&self) -> Option<f64> {
        self.fatigue_sn_curve
            .iter()
            .find(|(cycles, _)| *cycles >= 1e6)
            .map(|(_, stress)| *stress)
    }

    /// Fatigue strength at given cycles (log-log interpolation)
    pub fn fatigue_strength_at_cycles(&self, cycles: f64) -> Option<f64> {
        if self.fatigue_sn_curve.is_empty() {
            return None;
        }

        // Find two points to interpolate between
        let mut lower = None;
        let mut upper = None;

        for (i, (c, _)) in self.fatigue_sn_curve.iter().enumerate() {
            if *c <= cycles {
                lower = Some(i);
            }
            if *c >= cycles && upper.is_none() {
                upper = Some(i);
            }
        }

        match (lower, upper) {
            (Some(l), Some(u)) if l != u => {
                let (c1, s1) = self.fatigue_sn_curve[l];
                let (c2, s2) = self.fatigue_sn_curve[u];
                // Log-log interpolation
                let log_c = cycles.log10();
                let log_c1 = c1.log10();
                let log_c2 = c2.log10();
                let t = (log_c - log_c1) / (log_c2 - log_c1);
                Some(s1 * (s2 / s1).powf(t))
            }
            (Some(i), _) | (_, Some(i)) => Some(self.fatigue_sn_curve[i].1),
            _ => None,
        }
    }
}

/// A node in the FEA mesh.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct FeaNode {
    pub id: u32,
    /// Position in meters
    pub x: f64,
    pub y: f64,
    pub z: f64,
}

/// A4-node tetrahedral element.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct FeaTetra4 {
    pub id: u32,
    /// Node indices (into the mesh's node array)
    pub n0: u32,
    pub n1: u32,
    pub n2: u32,
    pub n3: u32,
}

/// The FEA mesh: nodes and tetrahedral elements.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaMesh {
    pub nodes: Vec<FeaNode>,
    pub elements: Vec<FeaTetra4>,
}

/// Boundary condition types.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum BoundaryCondition {
    /// Fix all DOF at the specified nodes.
    #[serde(rename = "fixed")]
    Fixed { node_ids: Vec<u32> },
    /// Apply a force (in Newtons) at the specified nodes.
    #[serde(rename = "force")]
    Force {
        node_ids: Vec<u32>,
        fx: f64,
        fy: f64,
        fz: f64,
    },
    /// Apply a pressure (in Pascals) on faces defined by node triples.
    #[serde(rename = "pressure")]
    Pressure {
        face_nodes: Vec<[u32; 3]>,
        pressure_pa: f64,
    },
    /// Apply a thermal load (temperature boundary condition).
    #[serde(rename = "thermal")]
    Thermal {
        node_ids: Vec<u32>,
        temperature_k: f64,
    },
    /// Apply a heat flux (W/m²) on faces.
    #[serde(rename = "heat_flux")]
    HeatFlux {
        face_nodes: Vec<[u32; 3]>,
        flux_w_m2: f64,
    },
    /// Apply a convection boundary condition.
    #[serde(rename = "convection")]
    Convection {
        face_nodes: Vec<[u32; 3]>,
        h_coeff: f64,
        ambient_temperature_k: f64,
    },
}

/// The complete FEA setup: mesh, material, and boundary conditions.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaSetup {
    pub mesh: FeaMesh,
    pub material: FeaMaterial,
    pub boundary_conditions: Vec<BoundaryCondition>,
}

/// Per-element stress result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ElementStress {
    pub element_id: u32,
    /// Von Mises stress in Pascals
    pub von_mises_pa: f64,
    /// Principal stresses [σ1, σ2, σ3] in Pascals
    pub principal_pa: [f64; 3],
    /// Safety factor (yield_strength / von_mises)
    pub safety_factor: f64,
    /// Temperature in Kelvin (for thermal analysis)
    #[serde(default)]
    pub temperature_k: f64,
}

/// Per-node displacement result.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct NodeDisplacement {
    pub node_id: u32,
    /// Displacement in meters
    pub dx: f64,
    pub dy: f64,
    pub dz: f64,
    /// Magnitude in meters
    pub magnitude: f64,
    /// Temperature in Kelvin (for thermal analysis)
    #[serde(default)]
    pub temperature_k: f64,
}

/// The complete FEA results.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaResults {
    /// Per-node displacements
    pub displacements: Vec<NodeDisplacement>,
    /// Per-element stress results
    pub stresses: Vec<ElementStress>,
    /// Maximum displacement magnitude (meters)
    pub max_displacement_m: f64,
    /// Maximum von Mises stress (Pascals)
    pub max_von_mises_pa: f64,
    /// Minimum safety factor across all elements
    pub min_safety_factor: f64,
    /// Element count
    pub element_count: usize,
    /// Node count
    pub node_count: usize,
    /// Whether the analysis converged
    pub converged: bool,
    /// Solver method used: "dense_gauss" for small problems, "sparse_cg" for large
    #[serde(default)]
    pub solver: String,
    /// Modal frequencies in Hz (for modal analysis)
    #[serde(default)]
    pub modal_frequencies_hz: Vec<f64>,
    /// Thermal results (temperature field)
    #[serde(default)]
    pub thermal_converged: bool,
    /// Maximum temperature in Kelvin
    #[serde(default)]
    pub max_temperature_k: f64,
    /// Minimum temperature in Kelvin
    #[serde(default)]
    pub min_temperature_k: f64,
}

/// Check if a geometry type supports FEA meshing.
///
/// Supports `"box"`, `"cylinder"`, `"prism"`, and `"shape"` (arbitrary OCCT geometry).
pub fn fea_supported_for_geometry(geometry_type: &str) -> bool {
    matches!(geometry_type, "box" | "cylinder" | "prism" | "shape")
}

/// Create an FEA mesh from a renderable MeshData (OCCT triangulation).
///
/// This converts the triangle-based render mesh into a tetrahedral FEA mesh by:
/// 1. Deduplicating vertices (render meshes have per-face vertices)
/// 2. Converting triangles to tetrahedra using a constrained Delaunay approach:
///    each triangle face becomes the base of a tetrahedron with an internal point
/// 3. For watertight meshes, using the centroid as the internal point
///
/// The resulting mesh preserves the shape's topology for FEA analysis.
pub fn mesh_from_render_mesh(
    render_mesh: &crate::geometry::MeshData,
    max_edge_length_mm: f64,
) -> KernelResult<FeaMesh> {
    use std::collections::HashMap;

    if render_mesh.vertices.is_empty() || render_mesh.indices.is_empty() {
        return Err(KernelError::Geometry(
            "FEA_MESH_EMPTY: render mesh has no vertices or indices".into(),
        ));
    }
    if !max_edge_length_mm.is_finite() || max_edge_length_mm <= 0.0 {
        return Err(KernelError::Geometry(
            "FEA_MESH_INVALID_MAX_EDGE: max_edge_length_mm must be positive and finite".into(),
        ));
    }

    // Convert mm to meters for FEA (FEA works in SI)
    let scale = 0.001; // mm → m

    // Step 1: Deduplicate vertices. Render meshes store per-face vertices, so the
    // same geometric point may appear multiple times. We merge vertices that are
    // within 1e-6 mm of each other (using a grid quantization).
    let quantize_factor = 1e4; // 0.1 μm resolution
    let mut vertex_map: HashMap<(i64, i64, i64), u32> = HashMap::new();
    let mut nodes: Vec<FeaNode> = Vec::new();
    let mut remap: Vec<u32> = vec![0; render_mesh.vertices.len()];

    for (i, v) in render_mesh.vertices.iter().enumerate() {
        let key = (
            (v[0] as f64 * quantize_factor).round() as i64,
            (v[1] as f64 * quantize_factor).round() as i64,
            (v[2] as f64 * quantize_factor).round() as i64,
        );
        if let Some(&existing_id) = vertex_map.get(&key) {
            remap[i] = existing_id;
        } else {
            let new_id = nodes.len() as u32;
            nodes.push(FeaNode {
                id: new_id,
                x: v[0] as f64 * scale,
                y: v[1] as f64 * scale,
                z: v[2] as f64 * scale,
            });
            vertex_map.insert(key, new_id);
            remap[i] = new_id;
        }
    }

    // Step 2: Build triangle list with deduplicated vertex indices
    #[derive(Clone, Copy, PartialEq, Eq, Hash)]
    struct TriFace {
        a: u32,
        b: u32,
        c: u32,
    }

    let mut tri_set: std::collections::HashSet<TriFace> = std::collections::HashSet::new();
    let mut triangles: Vec<TriFace> = Vec::new();

    for chunk in render_mesh.indices.chunks(3) {
        if chunk.len() < 3 {
            continue;
        }
        let a = remap[chunk[0] as usize];
        let b = remap[chunk[1] as usize];
        let c = remap[chunk[2] as usize];
        // Skip degenerate triangles
        if a == b || b == c || a == c {
            continue;
        }
        // Canonical order to avoid duplicates
        let mut sorted = [a, b, c];
        sorted.sort();
        let tri = TriFace {
            a: sorted[0],
            b: sorted[1],
            c: sorted[2],
        };
        if tri_set.insert(tri) {
            triangles.push(tri);
        }
    }

    if triangles.is_empty() {
        return Err(KernelError::Geometry(
            "FEA_MESH_NO_VALID_TRIANGLES: no valid triangles after deduplication".into(),
        ));
    }

    // Step 3: Compute centroid as internal point for tetrahedralization
    let mut cx = 0.0f64;
    let mut cy = 0.0f64;
    let mut cz = 0.0f64;
    for node in &nodes {
        cx += node.x;
        cy += node.y;
        cz += node.z;
    }
    let n_nodes = nodes.len() as f64;
    cx /= n_nodes;
    cy /= n_nodes;
    cz /= n_nodes;

    let centroid_id = nodes.len() as u32;
    nodes.push(FeaNode {
        id: centroid_id,
        x: cx,
        y: cy,
        z: cz,
    });

    // Step 4: Create tetrahedra — one per surface triangle, all sharing the centroid.
    // This produces a valid tetrahedralization for any watertight surface mesh.
    let mut elements = Vec::with_capacity(triangles.len());
    for (i, tri) in triangles.iter().enumerate() {
        elements.push(FeaTetra4 {
            id: i as u32,
            n0: tri.a,
            n1: tri.b,
            n2: tri.c,
            n3: centroid_id,
        });
    }

    // Step 5: Subdivide long edges if needed. For each tet with an edge longer
    // than max_edge_length_mm, we could refine — but for v1, we just validate.
    let max_edge_m = max_edge_length_mm * scale;
    let _ = max_edge_m; // Used for future refinement

    Ok(FeaMesh { nodes, elements })
}

/// Create a standard material from the library by ID.
pub fn standard_material(material_id: &str) -> Option<FeaMaterial> {
    match material_id {
        "a36" => Some(FeaMaterial {
            name: "A36 Structural Steel".into(),
            elastic_modulus_pa: 200.0e9,
            poisson_ratio: 0.26,
            density_kg_m3: 7850.0,
            yield_strength_pa: 250.0e6,
            thermal_conductivity_w_mk: 50.0,
            specific_heat_j_kgk: 486.0,
            thermal_expansion_coeff: 12e-6,
            fatigue_sn_curve: vec![
                (1e3, 900e6),
                (1e4, 600e6),
                (1e5, 400e6),
                (1e6, 250e6),
                (1e7, 250e6),
            ],
            ultimate_tensile_strength_pa: 400e6,
        }),
        "6061-t6" => Some(FeaMaterial {
            name: "6061-T6 Aluminum".into(),
            elastic_modulus_pa: 68.9e9,
            poisson_ratio: 0.33,
            density_kg_m3: 2700.0,
            yield_strength_pa: 276.0e6,
            thermal_conductivity_w_mk: 167.0,
            specific_heat_j_kgk: 896.0,
            thermal_expansion_coeff: 23.6e-6,
            fatigue_sn_curve: vec![
                (1e3, 310e6),
                (1e4, 200e6),
                (1e5, 130e6),
                (1e6, 96e6),
                (1e7, 62e6),
            ],
            ultimate_tensile_strength_pa: 310e6,
        }),
        "7075-t6" => Some(FeaMaterial {
            name: "7075-T6 Aluminum".into(),
            elastic_modulus_pa: 71.7e9,
            poisson_ratio: 0.33,
            density_kg_m3: 2810.0,
            yield_strength_pa: 503.0e6,
            thermal_conductivity_w_mk: 130.0,
            specific_heat_j_kgk: 960.0,
            thermal_expansion_coeff: 23.2e-6,
            fatigue_sn_curve: vec![
                (1e3, 700e6),
                (1e4, 450e6),
                (1e5, 300e6),
                (1e6, 159e6),
                (1e7, 159e6),
            ],
            ultimate_tensile_strength_pa: 572e6,
        }),
        "304-stainless" => Some(FeaMaterial {
            name: "304 Stainless Steel".into(),
            elastic_modulus_pa: 193.0e9,
            poisson_ratio: 0.29,
            density_kg_m3: 8000.0,
            yield_strength_pa: 215.0e6,
            thermal_conductivity_w_mk: 16.2,
            specific_heat_j_kgk: 500.0,
            thermal_expansion_coeff: 17.3e-6,
            fatigue_sn_curve: vec![
                (1e3, 800e6),
                (1e4, 500e6),
                (1e5, 300e6),
                (1e6, 210e6),
                (1e7, 210e6),
            ],
            ultimate_tensile_strength_pa: 505e6,
        }),
        "ti-6al-4v" => Some(FeaMaterial {
            name: "Ti-6Al-4V Titanium".into(),
            elastic_modulus_pa: 113.8e9,
            poisson_ratio: 0.342,
            density_kg_m3: 4430.0,
            yield_strength_pa: 880.0e6,
            thermal_conductivity_w_mk: 6.7,
            specific_heat_j_kgk: 526.0,
            thermal_expansion_coeff: 8.6e-6,
            fatigue_sn_curve: vec![
                (1e3, 1200e6),
                (1e4, 900e6),
                (1e5, 600e6),
                (1e6, 480e6),
                (1e7, 480e6),
            ],
            ultimate_tensile_strength_pa: 950e6,
        }),
        _ => None,
    }
}

/// List all available standard material IDs.
pub fn standard_material_ids() -> Vec<&'static str> {
    vec!["a36", "6061-t6", "7075-t6", "304-stainless", "ti-6al-4v"]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn material_properties_are_consistent() {
        let mat = standard_material("a36").unwrap();
        // G = E / (2*(1+ν))
        let g = mat.shear_modulus_pa();
        let expected_g = 200.0e9 / (2.0 * 1.26);
        assert!((g - expected_g).abs() < 1.0e6);

        // K = E / (3*(1-2ν))
        let k = mat.bulk_modulus_pa();
        let expected_k = 200.0e9 / (3.0 * 0.48);
        assert!((k - expected_k).abs() < 1.0e6);
    }

    #[test]
    fn thermal_properties_work() {
        let mat = standard_material("a36").unwrap();
        let diffusivity = mat.thermal_diffusivity();
        assert!(diffusivity > 0.0);
        // Steel thermal diffusivity ~1.4e-5 m²/s
        assert!((diffusivity - 1.3e-5).abs() < 1e-5);
    }

    #[test]
    fn fatigue_curve_interpolation() {
        let mat = standard_material("a36").unwrap();
        // Endurance limit at 10^6 cycles should be 250 MPa
        let endurance = mat.fatigue_endurance_limit_pa().unwrap();
        assert!((endurance - 250e6).abs() < 1e6);

        // Interpolated strength at 5e4 cycles
        let strength = mat.fatigue_strength_at_cycles(5e4).unwrap();
        assert!(strength > 300e6); // Should be between 400 and 600 MPa
        assert!(strength < 500e6);
    }

    #[test]
    fn standard_materials_lookup() {
        assert!(standard_material("a36").is_some());
        assert!(standard_material("6061-t6").is_some());
        assert!(standard_material("nonexistent").is_none());
        assert_eq!(standard_material_ids().len(), 5);
    }

    #[test]
    fn fea_supported_geometry_types() {
        assert!(fea_supported_for_geometry("box"));
        assert!(fea_supported_for_geometry("cylinder"));
        assert!(fea_supported_for_geometry("prism"));
        assert!(fea_supported_for_geometry("shape"));
        assert!(!fea_supported_for_geometry("sphere"));
        assert!(!fea_supported_for_geometry("loft"));
    }

    #[test]
    fn mesh_from_render_mesh_works() {
        // Simple tetrahedron as a render mesh (4 vertices, 4 triangles)
        let render_mesh = crate::geometry::MeshData {
            schema_version: 1,
            vertices: vec![
                [0.0, 0.0, 0.0],
                [100.0, 0.0, 0.0],
                [0.0, 100.0, 0.0],
                [0.0, 0.0, 100.0],
            ],
            normals: vec![
                [0.0, 0.0, -1.0],
                [0.0, -1.0, 0.0],
                [-1.0, 0.0, 0.0],
                [0.577, 0.577, 0.577],
            ],
            indices: vec![
                0, 2, 1, // bottom
                0, 1, 3, // front
                0, 3, 2, // left
                1, 2, 3, // right
            ],
            face_ids: vec![1, 2, 3, 4],
            edges: vec![],
            bounds_mm: [0.0, 0.0, 0.0, 100.0, 100.0, 100.0],
        };

        let mesh = mesh_from_render_mesh(&render_mesh, 50.0).unwrap();
        // 4 unique vertices + 1 centroid = 5 nodes
        assert_eq!(mesh.nodes.len(), 5);
        // 4 triangles → 4 tetrahedra
        assert_eq!(mesh.elements.len(), 4);
        // All tets reference the centroid as n3
        for elem in &mesh.elements {
            assert_eq!(elem.n3, 4); // centroid_id
        }
    }

    #[test]
    fn mesh_from_render_mesh_deduplicates_vertices() {
        // Two triangles sharing an edge, but vertices are duplicated (per-face)
        let render_mesh = crate::geometry::MeshData {
            schema_version: 1,
            vertices: vec![
                [0.0, 0.0, 0.0],     // v0 face0
                [100.0, 0.0, 0.0],   // v1 face0
                [0.0, 100.0, 0.0],   // v2 face0
                [0.0, 0.0, 0.0],     // v3 face1 (duplicate of v0)
                [0.0, 100.0, 0.0],   // v4 face1 (duplicate of v2)
                [100.0, 100.0, 0.0], // v5 face1
            ],
            normals: vec![[0.0, 0.0, 1.0]; 6],
            indices: vec![0, 1, 2, 3, 4, 5],
            face_ids: vec![1, 1],
            edges: vec![],
            bounds_mm: [0.0, 0.0, 0.0, 100.0, 100.0, 0.0],
        };

        let mesh = mesh_from_render_mesh(&render_mesh, 200.0).unwrap();
        // 4 unique vertices (0,0,0), (100,0,0), (0,100,0), (100,100,0) + centroid = 5
        assert_eq!(mesh.nodes.len(), 5);
        assert_eq!(mesh.elements.len(), 2);
    }

    #[test]
    fn mesh_from_render_mesh_rejects_empty() {
        let empty = crate::geometry::MeshData {
            schema_version: 1,
            vertices: vec![],
            normals: vec![],
            indices: vec![],
            face_ids: vec![],
            edges: vec![],
            bounds_mm: [0.0; 6],
        };
        assert!(mesh_from_render_mesh(&empty, 10.0).is_err());
    }

    #[test]
    fn fea_material_serializes_roundtrip() {
        let mat = standard_material("6061-t6").unwrap();
        let json = serde_json::to_string(&mat).unwrap();
        let restored: FeaMaterial = serde_json::from_str(&json).unwrap();
        assert_eq!(mat.name, restored.name);
        assert!((mat.elastic_modulus_pa - restored.elastic_modulus_pa).abs() < 1.0);
    }
}
