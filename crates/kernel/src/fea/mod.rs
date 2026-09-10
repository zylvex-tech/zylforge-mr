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
}

/// Check if a geometry type supports FEA meshing.
///
/// Only `"box"` is currently implemented.  `"cylinder"` and `"prism"` will be
/// added in a future release when the mesher supports non-rectangular grids.
pub fn fea_supported_for_geometry(geometry_type: &str) -> bool {
    geometry_type == "box"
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
        }),
        "6061-t6" => Some(FeaMaterial {
            name: "6061-T6 Aluminum".into(),
            elastic_modulus_pa: 68.9e9,
            poisson_ratio: 0.33,
            density_kg_m3: 2700.0,
            yield_strength_pa: 276.0e6,
        }),
        "7075-t6" => Some(FeaMaterial {
            name: "7075-T6 Aluminum".into(),
            elastic_modulus_pa: 71.7e9,
            poisson_ratio: 0.33,
            density_kg_m3: 2810.0,
            yield_strength_pa: 503.0e6,
        }),
        "304-stainless" => Some(FeaMaterial {
            name: "304 Stainless Steel".into(),
            elastic_modulus_pa: 193.0e9,
            poisson_ratio: 0.29,
            density_kg_m3: 8000.0,
            yield_strength_pa: 215.0e6,
        }),
        "ti-6al-4v" => Some(FeaMaterial {
            name: "Ti-6Al-4V Titanium".into(),
            elastic_modulus_pa: 113.8e9,
            poisson_ratio: 0.342,
            density_kg_m3: 4430.0,
            yield_strength_pa: 880.0e6,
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
    fn standard_materials_lookup() {
        assert!(standard_material("a36").is_some());
        assert!(standard_material("6061-t6").is_some());
        assert!(standard_material("nonexistent").is_none());
        assert_eq!(standard_material_ids().len(), 5);
    }

    #[test]
    fn fea_supported_geometry_types() {
        assert!(fea_supported_for_geometry("box"));
        // cylinder and prism are NOT yet supported — only box meshing exists.
        assert!(!fea_supported_for_geometry("cylinder"));
        assert!(!fea_supported_for_geometry("prism"));
        assert!(!fea_supported_for_geometry("sphere"));
        assert!(!fea_supported_for_geometry("loft"));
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
