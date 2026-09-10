//! Tetrahedral mesher for FEA.
//!
//! For v1, supports structured tetrahedral meshing of box-shaped geometry.
//! Each hexahedral cell is split into 6 tetrahedra for a consistent mesh.

use super::{FeaMesh, FeaNode, FeaTetra4};
use crate::error::{KernelError, KernelResult};

/// Generate a structured tetrahedral mesh for a box domain.
///
/// The box spans from `(0,0,0)` to `(dx, dy, dz)` in meters.
/// `nx`, `ny`, `nz` are the number of divisions along each axis.
///
/// Returns a mesh with `(nx+1)*(ny+1)*(nz+1)` nodes and `nx*ny*nz*6` elements.
pub fn mesh_box(
    dx: f64,
    dy: f64,
    dz: f64,
    nx: usize,
    ny: usize,
    nz: usize,
) -> KernelResult<FeaMesh> {
    if nx == 0 || ny == 0 || nz == 0 {
        return Err(KernelError::Geometry(
            "FEA_MESH_ZERO_DIVISIONS: each axis needs at least 1 division".into(),
        ));
    }
    if !dx.is_finite() || !dy.is_finite() || !dz.is_finite() || dx <= 0.0 || dy <= 0.0 || dz <= 0.0
    {
        return Err(KernelError::Geometry(
            "FEA_MESH_INVALID_DIMENSIONS: box dimensions must be positive and finite".into(),
        ));
    }

    let sx = dx / nx as f64;
    let sy = dy / ny as f64;
    let sz = dz / nz as f64;

    // Generate nodes
    let mut nodes = Vec::with_capacity((nx + 1) * (ny + 1) * (nz + 1));
    let mut node_id: u32 = 0;
    for iz in 0..=nz {
        for iy in 0..=ny {
            for ix in 0..=nx {
                nodes.push(FeaNode {
                    id: node_id,
                    x: ix as f64 * sx,
                    y: iy as f64 * sy,
                    z: iz as f64 * sz,
                });
                node_id += 1;
            }
        }
    }

    // Helper to compute node index from grid coordinates
    let node_index = |ix: usize, iy: usize, iz: usize| -> u32 {
        (iz * (ny + 1) * (nx + 1) + iy * (nx + 1) + ix) as u32
    };

    // Generate elements: each hex cell → 6 tetrahedra
    let mut elements = Vec::with_capacity(nx * ny * nz * 6);
    let mut elem_id: u32 = 0;

    for iz in 0..nz {
        for iy in 0..ny {
            for ix in 0..nx {
                // 8 corners of the hex cell
                let n000 = node_index(ix, iy, iz);
                let n100 = node_index(ix + 1, iy, iz);
                let n010 = node_index(ix, iy + 1, iz);
                let n110 = node_index(ix + 1, iy + 1, iz);
                let n001 = node_index(ix, iy, iz + 1);
                let n101 = node_index(ix + 1, iy, iz + 1);
                let n011 = node_index(ix, iy + 1, iz + 1);
                let n111 = node_index(ix + 1, iy + 1, iz + 1);

                // Split hex into 6 tetrahedra (Freudenthal subdivision)
                let tets = [
                    [n000, n100, n110, n111],
                    [n000, n100, n111, n101],
                    [n000, n001, n101, n111],
                    [n000, n010, n110, n111],
                    [n000, n010, n111, n011],
                    [n000, n001, n111, n011],
                ];

                for tet in &tets {
                    elements.push(FeaTetra4 {
                        id: elem_id,
                        n0: tet[0],
                        n1: tet[1],
                        n2: tet[2],
                        n3: tet[3],
                    });
                    elem_id += 1;
                }
            }
        }
    }

    Ok(FeaMesh { nodes, elements })
}

/// Estimate appropriate mesh divisions for a box of given dimensions.
///
/// Returns (nx, ny, nz) such that the element size is approximately `target_size`
/// along each axis, with at least 2 divisions per axis.
pub fn estimate_divisions(
    dx: f64,
    dy: f64,
    dz: f64,
    target_element_size: f64,
) -> (usize, usize, usize) {
    let nx = ((dx / target_element_size).ceil() as usize).max(2);
    let ny = ((dy / target_element_size).ceil() as usize).max(2);
    let nz = ((dz / target_element_size).ceil() as usize).max(2);
    (nx, ny, nz)
}

/// Find nodes on a face of the box (for applying boundary conditions).
///
/// `face` is one of: "x0" (x=0), "x1" (x=dx), "y0" (y=0), "y1" (y=dy),
/// "z0" (z=0), "z1" (z=dz). `tol` is the tolerance for matching.
pub fn nodes_on_face(mesh: &FeaMesh, face: &str, dx: f64, dy: f64, dz: f64, tol: f64) -> Vec<u32> {
    mesh.nodes
        .iter()
        .filter(|n| match face {
            "x0" => n.x.abs() < tol,
            "x1" => (n.x - dx).abs() < tol,
            "y0" => n.y.abs() < tol,
            "y1" => (n.y - dy).abs() < tol,
            "z0" => n.z.abs() < tol,
            "z1" => (n.z - dz).abs() < tol,
            _ => false,
        })
        .map(|n| n.id)
        .collect()
}

/// Find nodes near a point (for point loads).
pub fn nodes_near_point(mesh: &FeaMesh, px: f64, py: f64, pz: f64, radius: f64) -> Vec<u32> {
    let r2 = radius * radius;
    mesh.nodes
        .iter()
        .filter(|n| {
            let dx = n.x - px;
            let dy = n.y - py;
            let dz = n.z - pz;
            dx * dx + dy * dy + dz * dz <= r2
        })
        .map(|n| n.id)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn box_mesh_node_count() {
        let mesh = mesh_box(1.0, 1.0, 1.0, 2, 2, 2).unwrap();
        // (2+1)^3 = 27 nodes
        assert_eq!(mesh.nodes.len(), 27);
        // 2*2*2*6 = 48 elements
        assert_eq!(mesh.elements.len(), 48);
    }

    #[test]
    fn box_mesh_node_positions() {
        let mesh = mesh_box(0.1, 0.05, 0.025, 2, 1, 1).unwrap();
        // Check first and last node
        let first = &mesh.nodes[0];
        assert!((first.x).abs() < 1e-12);
        assert!((first.y).abs() < 1e-12);
        assert!((first.z).abs() < 1e-12);

        let last = mesh.nodes.last().unwrap();
        assert!((last.x - 0.1).abs() < 1e-12);
        assert!((last.y - 0.05).abs() < 1e-12);
        assert!((last.z - 0.025).abs() < 1e-12);
    }

    #[test]
    fn box_mesh_element_node_ids_are_valid() {
        let mesh = mesh_box(1.0, 1.0, 1.0, 3, 3, 3).unwrap();
        let node_count = mesh.nodes.len() as u32;
        for elem in &mesh.elements {
            assert!(elem.n0 < node_count);
            assert!(elem.n1 < node_count);
            assert!(elem.n2 < node_count);
            assert!(elem.n3 < node_count);
            // All nodes should be distinct
            let ids = [elem.n0, elem.n1, elem.n2, elem.n3];
            for i in 0..4 {
                for j in (i + 1)..4 {
                    assert_ne!(ids[i], ids[j], "element {} has duplicate nodes", elem.id);
                }
            }
        }
    }

    #[test]
    fn nodes_on_face_finds_correct_nodes() {
        let mesh = mesh_box(0.1, 0.05, 0.025, 2, 2, 2).unwrap();
        let x0_nodes = nodes_on_face(&mesh, "x0", 0.1, 0.05, 0.025, 1e-10);
        // x=0 face: (0+1)*(2+1)*(2+1) = 9 nodes... wait, nx=2 means 3 divisions
        // Actually for nx=2: nodes at x=0 are those with ix=0, for all iy,iz
        // That's 1 * 3 * 3 = 9 nodes
        assert_eq!(x0_nodes.len(), 9);

        let z1_nodes = nodes_on_face(&mesh, "z1", 0.1, 0.05, 0.025, 1e-10);
        // z=dz face: all nodes at z=dz, that's 3*3 = 9 nodes
        assert_eq!(z1_nodes.len(), 9);
    }

    #[test]
    fn estimate_divisions_gives_minimum_2() {
        let (nx, ny, nz) = estimate_divisions(0.01, 0.01, 0.01, 1.0);
        assert_eq!(nx, 2);
        assert_eq!(ny, 2);
        assert_eq!(nz, 2);
    }

    #[test]
    fn estimate_divisions_scales_with_size() {
        let (nx, ny, nz) = estimate_divisions(1.0, 0.5, 0.25, 0.1);
        assert_eq!(nx, 10);
        assert_eq!(ny, 5);
        assert_eq!(nz, 3); // ceil(0.25/0.1) = 3
    }

    #[test]
    fn zero_divisions_rejected() {
        assert!(mesh_box(1.0, 1.0, 1.0, 0, 1, 1).is_err());
        assert!(mesh_box(1.0, 1.0, 1.0, 1, 0, 1).is_err());
        assert!(mesh_box(1.0, 1.0, 1.0, 1, 1, 0).is_err());
    }

    #[test]
    fn negative_dimensions_rejected() {
        assert!(mesh_box(-1.0, 1.0, 1.0, 2, 2, 2).is_err());
        assert!(mesh_box(1.0, 0.0, 1.0, 2, 2, 2).is_err());
    }
}
