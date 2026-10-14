//! Tetrahedral mesher for FEA.
//!
//! Supports structured tetrahedral meshing of box, cylinder, and prism geometry.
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

    let node_index = |ix: usize, iy: usize, iz: usize| -> u32 {
        (iz * (ny + 1) * (nx + 1) + iy * (nx + 1) + ix) as u32
    };

    let mut elements = Vec::with_capacity(nx * ny * nz * 6);
    let mut elem_id: u32 = 0;

    for iz in 0..nz {
        for iy in 0..ny {
            for ix in 0..nx {
                let n000 = node_index(ix, iy, iz);
                let n100 = node_index(ix + 1, iy, iz);
                let n010 = node_index(ix, iy + 1, iz);
                let n110 = node_index(ix + 1, iy + 1, iz);
                let n001 = node_index(ix, iy, iz + 1);
                let n101 = node_index(ix + 1, iy, iz + 1);
                let n011 = node_index(ix, iy + 1, iz + 1);
                let n111 = node_index(ix + 1, iy + 1, iz + 1);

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

/// Generate a structured tetrahedral mesh for a cylinder domain.
///
/// The cylinder axis is along Z, centered at the origin. It spans from z=0 to
/// z=height with the given radius. `nr` is the radial division count, `ntheta`
/// the circumferential division count, and `nz` the axial division count.
pub fn mesh_cylinder(
    radius: f64,
    height: f64,
    nr: usize,
    ntheta: usize,
    nz: usize,
) -> KernelResult<FeaMesh> {
    if nr == 0 || ntheta < 3 || nz == 0 {
        return Err(KernelError::Geometry(
            "FEA_MESH_CYLINDER_PARAMS: need nr>=1, ntheta>=3, nz>=1".into(),
        ));
    }
    if radius <= 0.0 || height <= 0.0 || !radius.is_finite() || !height.is_finite() {
        return Err(KernelError::Geometry(
            "FEA_MESH_CYLINDER_DIMS: radius and height must be positive and finite".into(),
        ));
    }

    let dr = radius / nr as f64;
    let dtheta = 2.0 * std::f64::consts::PI / ntheta as f64;
    let dz = height / nz as f64;

    // Node layout per z-level: 1 center + nr*ntheta ring nodes
    let nodes_per_level = 1 + nr * ntheta;
    let total_nodes = (nz + 1) * nodes_per_level;
    let mut nodes = Vec::with_capacity(total_nodes);
    let mut node_id: u32 = 0;

    let node_index = |ir: usize, itheta: usize, iz: usize| -> u32 {
        if ir == 0 {
            (iz * nodes_per_level) as u32
        } else {
            (iz * nodes_per_level + 1 + (ir - 1) * ntheta + itheta) as u32
        }
    };

    for iz in 0..=nz {
        let z = iz as f64 * dz;
        // Center node
        nodes.push(FeaNode {
            id: node_id,
            x: 0.0,
            y: 0.0,
            z,
        });
        node_id += 1;

        for ir in 1..=nr {
            let r = ir as f64 * dr;
            for itheta in 0..ntheta {
                let theta = itheta as f64 * dtheta;
                nodes.push(FeaNode {
                    id: node_id,
                    x: r * theta.cos(),
                    y: r * theta.sin(),
                    z,
                });
                node_id += 1;
            }
        }
    }

    let mut elements = Vec::new();
    let mut elem_id: u32 = 0;

    for iz in 0..nz {
        for ir in 0..nr {
            if ir == 0 {
                // Inner wedge cells: 3 tetrahedra per sector
                for itheta in 0..ntheta {
                    let itheta_next = (itheta + 1) % ntheta;

                    let n_center_bot = node_index(0, 0, iz);
                    let n_a_bot = node_index(1, itheta, iz);
                    let n_b_bot = node_index(1, itheta_next, iz);
                    let n_center_top = node_index(0, 0, iz + 1);
                    let n_a_top = node_index(1, itheta, iz + 1);
                    let n_b_top = node_index(1, itheta_next, iz + 1);

                    let tets = [
                        [n_center_bot, n_a_bot, n_b_bot, n_center_top],
                        [n_a_bot, n_b_bot, n_center_top, n_a_top],
                        [n_b_bot, n_b_top, n_center_top, n_a_top],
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
            } else {
                // Outer hex cells: 6 tetrahedra each
                for itheta in 0..ntheta {
                    let itheta_next = (itheta + 1) % ntheta;

                    let n000 = node_index(ir, itheta, iz);
                    let n100 = node_index(ir + 1, itheta, iz);
                    let n010 = node_index(ir, itheta_next, iz);
                    let n110 = node_index(ir + 1, itheta_next, iz);
                    let n001 = node_index(ir, itheta, iz + 1);
                    let n101 = node_index(ir + 1, itheta, iz + 1);
                    let n011 = node_index(ir, itheta_next, iz + 1);
                    let n111 = node_index(ir + 1, itheta_next, iz + 1);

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
    }

    Ok(FeaMesh { nodes, elements })
}

/// Generate a structured tetrahedral mesh for a prism domain.
///
/// Triangular cross-section with vertices at (0,0), (dx,0), (0,dy), extruded
/// from z=0 to z=dz. Each prism cell is split into 3 tetrahedra.
pub fn mesh_prism(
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
    if dx <= 0.0 || dy <= 0.0 || dz <= 0.0 || !dx.is_finite() || !dy.is_finite() || !dz.is_finite()
    {
        return Err(KernelError::Geometry(
            "FEA_MESH_INVALID_DIMENSIONS: prism dimensions must be positive and finite".into(),
        ));
    }

    let sx = dx / nx as f64;
    let sy = dy / ny as f64;
    let sz = dz / nz as f64;

    let mut node_map = vec![u32::MAX; (nx + 1) * (ny + 1) * (nz + 1)];
    let mut nodes = Vec::new();
    let mut node_id: u32 = 0;

    let grid_index = |ix: usize, iy: usize, iz: usize| -> usize {
        iz * (ny + 1) * (nx + 1) + iy * (nx + 1) + ix
    };

    for iz in 0..=nz {
        for iy in 0..=ny {
            for ix in 0..=nx {
                let frac_x = ix as f64 / nx as f64;
                let frac_y = iy as f64 / ny as f64;
                if frac_x + frac_y <= 1.0 + 1e-12 {
                    let idx = grid_index(ix, iy, iz);
                    node_map[idx] = node_id;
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
    }

    let mut elements = Vec::new();
    let mut elem_id: u32 = 0;

    for iz in 0..nz {
        for iy in 0..ny {
            for ix in 0..nx {
                let frac_x = ix as f64 / nx as f64;
                let frac_y = iy as f64 / ny as f64;
                let frac_x1 = (ix + 1) as f64 / nx as f64;
                let frac_y1 = (iy + 1) as f64 / ny as f64;

                // Lower triangle: (ix,iy), (ix+1,iy), (ix,iy+1)
                if frac_x + frac_y <= 1.0 + 1e-12
                    && frac_x1 + frac_y <= 1.0 + 1e-12
                    && frac_x + frac_y1 <= 1.0 + 1e-12
                {
                    let n000 = node_map[grid_index(ix, iy, iz)];
                    let n100 = node_map[grid_index(ix + 1, iy, iz)];
                    let n010 = node_map[grid_index(ix, iy + 1, iz)];
                    let n001 = node_map[grid_index(ix, iy, iz + 1)];
                    let n101 = node_map[grid_index(ix + 1, iy, iz + 1)];
                    let n011 = node_map[grid_index(ix, iy + 1, iz + 1)];

                    let tets = [
                        [n000, n100, n010, n001],
                        [n100, n010, n001, n101],
                        [n010, n001, n101, n011],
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

                // Upper triangle: (ix+1,iy), (ix+1,iy+1), (ix,iy+1)
                if frac_x1 + frac_y <= 1.0 + 1e-12
                    && frac_x1 + frac_y1 <= 1.0 + 1e-12
                    && frac_x + frac_y1 <= 1.0 + 1e-12
                {
                    let n100 = node_map[grid_index(ix + 1, iy, iz)];
                    let n110 = node_map[grid_index(ix + 1, iy + 1, iz)];
                    let n010 = node_map[grid_index(ix, iy + 1, iz)];
                    let n101 = node_map[grid_index(ix + 1, iy, iz + 1)];
                    let n111 = node_map[grid_index(ix + 1, iy + 1, iz + 1)];
                    let n011 = node_map[grid_index(ix, iy + 1, iz + 1)];

                    let tets = [
                        [n100, n110, n010, n101],
                        [n110, n010, n101, n111],
                        [n010, n101, n111, n011],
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
    }

    if elements.is_empty() {
        return Err(KernelError::Geometry(
            "FEA_MESH_PRISM_EMPTY: no elements generated".into(),
        ));
    }

    Ok(FeaMesh { nodes, elements })
}

/// Mesh quality metrics.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct MeshQuality {
    pub min_aspect_ratio: f64,
    pub max_aspect_ratio: f64,
    pub avg_aspect_ratio: f64,
    pub min_volume: f64,
    pub max_volume: f64,
    pub degenerate_count: usize,
}

/// Compute mesh quality metrics: aspect ratio and volume statistics.
pub fn mesh_quality(mesh: &FeaMesh) -> MeshQuality {
    if mesh.elements.is_empty() {
        return MeshQuality {
            min_aspect_ratio: 0.0,
            max_aspect_ratio: 0.0,
            avg_aspect_ratio: 0.0,
            min_volume: 0.0,
            max_volume: 0.0,
            degenerate_count: 0,
        };
    }

    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();

    let mut min_ar = f64::INFINITY;
    let mut max_ar = 0.0f64;
    let mut sum_ar = 0.0f64;
    let mut min_vol = f64::INFINITY;
    let mut max_vol = 0.0f64;
    let mut degenerate = 0usize;

    for elem in &mesh.elements {
        let ids = [elem.n0, elem.n1, elem.n2, elem.n3];
        let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i as usize]).collect();
        let volume = tetra_volume(&coords);

        if volume <= 1e-30 {
            degenerate += 1;
            continue;
        }

        let edges = [
            dist(&coords[0], &coords[1]),
            dist(&coords[0], &coords[2]),
            dist(&coords[0], &coords[3]),
            dist(&coords[1], &coords[2]),
            dist(&coords[1], &coords[3]),
            dist(&coords[2], &coords[3]),
        ];
        let max_edge = edges.iter().cloned().fold(0.0f64, f64::max);

        // Aspect ratio: max_edge^3 / (8.485 * volume)
        let ar = max_edge.powi(3) / (8.485_281_374_238_57 * volume);

        min_ar = min_ar.min(ar);
        max_ar = max_ar.max(ar);
        sum_ar += ar;
        min_vol = min_vol.min(volume);
        max_vol = max_vol.max(volume);
    }

    let valid_count = mesh.elements.len() - degenerate;
    let avg_ar = if valid_count > 0 {
        sum_ar / valid_count as f64
    } else {
        0.0
    };

    MeshQuality {
        min_aspect_ratio: min_ar,
        max_aspect_ratio: max_ar,
        avg_aspect_ratio: avg_ar,
        min_volume: if min_vol.is_infinite() { 0.0 } else { min_vol },
        max_volume: max_vol,
        degenerate_count: degenerate,
    }
}

fn dist(a: &[f64; 3], b: &[f64; 3]) -> f64 {
    let dx = a[0] - b[0];
    let dy = a[1] - b[1];
    let dz = a[2] - b[2];
    (dx * dx + dy * dy + dz * dz).sqrt()
}

fn tetra_volume(coords: &[[f64; 3]]) -> f64 {
    let [x1, y1, z1] = coords[0];
    let [x2, y2, z2] = coords[1];
    let [x3, y3, z3] = coords[2];
    let [x4, y4, z4] = coords[3];
    let ax = x2 - x1;
    let ay = y2 - y1;
    let az = z2 - z1;
    let bx = x3 - x1;
    let by = y3 - y1;
    let bz = z3 - z1;
    let cx = x4 - x1;
    let cy = y4 - y1;
    let cz = z4 - z1;
    let det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    det.abs() / 6.0
}

/// Estimate appropriate mesh divisions for a box of given dimensions.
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
        assert_eq!(mesh.nodes.len(), 27);
        assert_eq!(mesh.elements.len(), 48);
    }

    #[test]
    fn box_mesh_node_positions() {
        let mesh = mesh_box(0.1, 0.05, 0.025, 2, 1, 1).unwrap();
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
        assert_eq!(x0_nodes.len(), 9);

        let z1_nodes = nodes_on_face(&mesh, "z1", 0.1, 0.05, 0.025, 1e-10);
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
        assert_eq!(nz, 3);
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

    #[test]
    fn cylinder_mesh_valid() {
        let mesh = mesh_cylinder(0.05, 0.1, 3, 12, 4).unwrap();
        // 5 z-levels, each with 1 center + 3*12 = 37 nodes = 185 total
        assert_eq!(mesh.nodes.len(), 5 * 37);
        assert!(!mesh.elements.is_empty());
        // All node IDs valid
        let node_count = mesh.nodes.len() as u32;
        for elem in &mesh.elements {
            assert!(elem.n0 < node_count);
            assert!(elem.n1 < node_count);
            assert!(elem.n2 < node_count);
            assert!(elem.n3 < node_count);
        }
    }

    #[test]
    fn cylinder_mesh_params_rejected() {
        assert!(mesh_cylinder(0.05, 0.1, 0, 12, 4).is_err());
        assert!(mesh_cylinder(0.05, 0.1, 3, 2, 4).is_err());
        assert!(mesh_cylinder(-1.0, 0.1, 3, 12, 4).is_err());
    }

    #[test]
    fn prism_mesh_valid() {
        let mesh = mesh_prism(0.1, 0.1, 0.05, 4, 4, 2).unwrap();
        assert!(!mesh.nodes.is_empty());
        assert!(!mesh.elements.is_empty());
        let node_count = mesh.nodes.len() as u32;
        for elem in &mesh.elements {
            assert!(elem.n0 < node_count);
            assert!(elem.n1 < node_count);
            assert!(elem.n2 < node_count);
            assert!(elem.n3 < node_count);
        }
    }

    #[test]
    fn prism_mesh_params_rejected() {
        assert!(mesh_prism(0.1, 0.1, 0.05, 0, 4, 2).is_err());
        assert!(mesh_prism(-1.0, 0.1, 0.05, 4, 4, 2).is_err());
    }

    #[test]
    fn mesh_quality_reports_degenerate() {
        let mesh = mesh_box(1.0, 1.0, 1.0, 2, 2, 2).unwrap();
        let q = mesh_quality(&mesh);
        assert_eq!(q.degenerate_count, 0);
        assert!(q.min_aspect_ratio > 0.0);
        assert!(q.min_volume > 0.0);
    }
}
