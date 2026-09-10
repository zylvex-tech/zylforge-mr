//! Linear elastic FEA solver for4-node tetrahedral elements.
//!
//! Implements the direct stiffness method:
//! 1. Compute element stiffness matrices
//! 2. Assemble global stiffness matrix
//! 3. Apply boundary conditions (penalty method)
//! 4. Solve K·u = F using Gauss elimination
//! 5. Compute strains, stresses, von Mises

use super::{ElementStress, FeaMaterial, FeaMesh, FeaResults, FeaSetup, NodeDisplacement};
use crate::error::{KernelError, KernelResult};

/// Solve an FEA setup and return results.
pub fn solve(setup: &FeaSetup) -> KernelResult<FeaResults> {
    let mesh = &setup.mesh;
    let mat = &setup.material;

    if mesh.nodes.is_empty() {
        return Err(KernelError::Geometry(
            "FEA_EMPTY_MESH: mesh has no nodes".into(),
        ));
    }
    if mesh.elements.is_empty() {
        return Err(KernelError::Geometry(
            "FEA_NO_ELEMENTS: mesh has no elements".into(),
        ));
    }

    let n_nodes = mesh.nodes.len();
    let n_dof = n_nodes * 3; // 3 DOF per node (x, y, z)

    // Validate material properties
    if mat.elastic_modulus_pa <= 0.0 || !mat.elastic_modulus_pa.is_finite() {
        return Err(KernelError::Geometry(
            "FEA_INVALID_E: elastic modulus must be positive".into(),
        ));
    }
    if mat.poisson_ratio <= -1.0 || mat.poisson_ratio >= 0.5 || !mat.poisson_ratio.is_finite() {
        return Err(KernelError::Geometry(
            "FEA_INVALID_NU: Poisson's ratio must be in (-1, 0.5)".into(),
        ));
    }

    // Build node position lookup
    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();

    // Assemble global stiffness matrix (dense, column-major)
    // For v1, use dense matrix for simplicity. Production would use sparse.
    let mut k_global = vec![0.0f64; n_dof * n_dof];

    // Constitutive matrix for isotropic linear elastic material (6x6)
    let c = constitutive_matrix(mat);

    for elem in &mesh.elements {
        let ids = [
            elem.n0 as usize,
            elem.n1 as usize,
            elem.n2 as usize,
            elem.n3 as usize,
        ];
        let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();

        let k_elem = element_stiffness(&coords, &c)?;
        let volume = tetra_volume(&coords);

        if volume <= 0.0 {
            return Err(KernelError::Geometry(format!(
                "FEA_DEGENERATE_ELEMENT: element {} has non-positive volume ({})",
                elem.id, volume
            )));
        }

        // Assemble into global matrix
        for (a, &na) in ids.iter().enumerate() {
            for (b, &nb) in ids.iter().enumerate() {
                for i in 0..3 {
                    for j in 0..3 {
                        let row = na * 3 + i;
                        let col = nb * 3 + j;
                        k_global[row * n_dof + col] += k_elem[(a * 3 + i) * 12 + (b * 3 + j)];
                    }
                }
            }
        }
    }

    // Build load vector
    let mut f_global = vec![0.0f64; n_dof];
    apply_loads(&mut f_global, setup, &node_pos)?;

    // Identify constrained DOFs and apply penalty method
    let penalty = mat.elastic_modulus_pa * 1.0e8; // Large stiffness for fixed DOFs
    let constrained = constrained_dofs(setup, n_nodes);

    for &dof in &constrained {
        k_global[dof * n_dof + dof] += penalty;
        f_global[dof] = 0.0; // Force fixed DOFs to zero displacement
    }

    // Solve K·u = F using Gauss elimination with partial pivoting
    let displacements = gauss_solve(&k_global, &f_global, n_dof)?;

    // Extract per-node displacements
    let node_displacements: Vec<NodeDisplacement> = mesh
        .nodes
        .iter()
        .enumerate()
        .map(|(i, node)| {
            let dx = displacements[i * 3];
            let dy = displacements[i * 3 + 1];
            let dz = displacements[i * 3 + 2];
            NodeDisplacement {
                node_id: node.id,
                dx,
                dy,
                dz,
                magnitude: (dx * dx + dy * dy + dz * dz).sqrt(),
            }
        })
        .collect();

    // Compute per-element stresses
    let stresses = compute_element_stresses(mesh, &displacements, &node_pos, mat, &c)?;

    // Summary statistics
    let max_displacement = node_displacements
        .iter()
        .map(|d| d.magnitude)
        .fold(0.0f64, f64::max);

    let max_von_mises = stresses
        .iter()
        .map(|s| s.von_mises_pa)
        .fold(0.0f64, f64::max);

    let min_safety_factor = stresses
        .iter()
        .map(|s| s.safety_factor)
        .fold(f64::INFINITY, f64::min);

    Ok(FeaResults {
        displacements: node_displacements,
        stresses,
        max_displacement_m: max_displacement,
        max_von_mises_pa: max_von_mises,
        min_safety_factor,
        element_count: mesh.elements.len(),
        node_count: mesh.nodes.len(),
        converged: true,
    })
}

/// Compute the6×6 constitutive matrix for isotropic linear elastic material.
/// Voigt notation: [σ_xx, σ_yy, σ_zz, τ_yz, τ_xz, τ_xy] = C · [ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy]
fn constitutive_matrix(mat: &FeaMaterial) -> [[f64; 6]; 6] {
    let e = mat.elastic_modulus_pa;
    let nu = mat.poisson_ratio;
    let d = e / ((1.0 + nu) * (1.0 - 2.0 * nu));

    let mut c = [[0.0f64; 6]; 6];
    c[0][0] = d * (1.0 - nu);
    c[1][1] = d * (1.0 - nu);
    c[2][2] = d * (1.0 - nu);
    c[0][1] = d * nu;
    c[0][2] = d * nu;
    c[1][0] = d * nu;
    c[1][2] = d * nu;
    c[2][0] = d * nu;
    c[2][1] = d * nu;
    c[3][3] = d * (1.0 - 2.0 * nu) / 2.0;
    c[4][4] = d * (1.0 - 2.0 * nu) / 2.0;
    c[5][5] = d * (1.0 - 2.0 * nu) / 2.0;
    c
}

/// Compute the12×12 element stiffness matrix for a4-node tetrahedron.
/// k = V * B^T * C * B where V is the element volume and B is the strain-displacement matrix.
fn element_stiffness(coords: &[[f64; 3]], c: &[[f64; 6]; 6]) -> KernelResult<[f64; 144]> {
    let volume = tetra_volume(coords);
    if volume <= 0.0 {
        return Err(KernelError::Geometry(
            "FEA_NEGATIVE_VOLUME: degenerate tetrahedron".into(),
        ));
    }

    // Compute B matrix (6×12)
    let b = strain_displacement_matrix(coords, volume)?;

    // Compute B^T * C * B * V
    let mut k = [0.0f64; 144];

    // B^T * C (12×6)
    let mut btc = [0.0f64; 72];
    for i in 0..12 {
        for j in 0..6 {
            let mut sum = 0.0;
            for kk in 0..6 {
                sum += b[kk * 12 + i] * c[kk][j];
            }
            btc[i * 6 + j] = sum;
        }
    }

    // (B^T * C) * B * V (12×12)
    for i in 0..12 {
        for j in 0..12 {
            let mut sum = 0.0;
            for kk in 0..6 {
                sum += btc[i * 6 + kk] * b[kk * 12 + j];
            }
            k[i * 12 + j] = sum * volume;
        }
    }

    Ok(k)
}

/// Compute the6×12 strain-displacement matrix B for a4-node tetrahedron.
/// Strain = B * u (Voigt: [ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy])
fn strain_displacement_matrix(coords: &[[f64; 3]], volume: f64) -> KernelResult<[f64; 72]> {
    let [x1, y1, z1] = coords[0];
    let [x2, y2, z2] = coords[1];
    let [x3, y3, z3] = coords[2];
    let [x4, y4, z4] = coords[3];

    // Shape function derivatives (constant for linear tetrahedron)
    // dNi/dx, dNi/dy, dNi/dz for each node i
    let v6 = 6.0 * volume;

    // Cofactors for shape function derivatives
    let a1 = (y2 - y4) * (z3 - z4) - (y3 - y4) * (z2 - z4);
    let b1 = -((x2 - x4) * (z3 - z4) - (x3 - x4) * (z2 - z4));
    let c1 = (x2 - x4) * (y3 - y4) - (x3 - x4) * (y2 - y4);

    let a2 = -((y1 - y4) * (z3 - z4) - (y3 - y4) * (z1 - z4));
    let b2 = (x1 - x4) * (z3 - z4) - (x3 - x4) * (z1 - z4);
    let c2 = -((x1 - x4) * (y3 - y4) - (x3 - x4) * (y1 - y4));

    let a3 = (y1 - y4) * (z2 - z4) - (y2 - y4) * (z1 - z4);
    let b3 = -((x1 - x4) * (z2 - z4) - (x2 - x4) * (z1 - z4));
    let c3 = (x1 - x4) * (y2 - y4) - (x2 - x4) * (y1 - y4);

    let a4 = -a1 - a2 - a3;
    let b4 = -b1 - b2 - b3;
    let c4 = -c1 - c2 - c3;

    let dn = [
        [a1 / v6, b1 / v6, c1 / v6],
        [a2 / v6, b2 / v6, c2 / v6],
        [a3 / v6, b3 / v6, c3 / v6],
        [a4 / v6, b4 / v6, c4 / v6],
    ];

    // B matrix (6 rows × 12 columns)
    // Row order: ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy
    // Column order: u1, v1, w1, u2, v2, w2, u3, v3, w3, u4, v4, w4
    let mut b = [0.0f64; 72];

    for i in 0..4 {
        let col = i * 3;
        // ε_xx = du/dx
        b[0 * 12 + col] = dn[i][0];
        // ε_yy = dv/dy
        b[1 * 12 + col + 1] = dn[i][1];
        // ε_zz = dw/dz
        b[2 * 12 + col + 2] = dn[i][2];
        // γ_yz = dv/dz + dw/dy
        b[3 * 12 + col + 1] = dn[i][2];
        b[3 * 12 + col + 2] = dn[i][1];
        // γ_xz = du/dz + dw/dx
        b[4 * 12 + col] = dn[i][2];
        b[4 * 12 + col + 2] = dn[i][0];
        // γ_xy = du/dy + dv/dx
        b[5 * 12 + col] = dn[i][1];
        b[5 * 12 + col + 1] = dn[i][0];
    }

    Ok(b)
}

/// Compute the volume of a tetrahedron defined by4 nodes.
fn tetra_volume(coords: &[[f64; 3]]) -> f64 {
    let [x1, y1, z1] = coords[0];
    let [x2, y2, z2] = coords[1];
    let [x3, y3, z3] = coords[2];
    let [x4, y4, z4] = coords[3];

    // V = |det([p2-p1, p3-p1, p4-p1])| / 6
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

/// Apply loads from boundary conditions to the global force vector.
fn apply_loads(f: &mut [f64], setup: &FeaSetup, node_pos: &[[f64; 3]]) -> KernelResult<()> {
    for bc in &setup.boundary_conditions {
        match bc {
            super::BoundaryCondition::Force {
                node_ids,
                fx,
                fy,
                fz,
            } => {
                // Distribute force equally among all nodes
                let n = node_ids.len() as f64;
                if n == 0.0 {
                    continue;
                }
                for &nid in node_ids {
                    let i = nid as usize;
                    if i * 3 + 2 >= f.len() {
                        return Err(KernelError::Geometry(format!(
                            "FEA_INVALID_NODE_ID: node {nid} out of range"
                        )));
                    }
                    f[i * 3] += fx / n;
                    f[i * 3 + 1] += fy / n;
                    f[i * 3 + 2] += fz / n;
                }
            }
            super::BoundaryCondition::Pressure {
                face_nodes,
                pressure_pa,
            } => {
                // Convert pressure to nodal forces on triangular faces
                for face in face_nodes {
                    let [n0, n1, n2] = *face;
                    let p0 = node_pos[n0 as usize];
                    let p1 = node_pos[n1 as usize];
                    let p2 = node_pos[n2 as usize];

                    // Face normal (cross product of edges)
                    let e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
                    let e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
                    let normal = [
                        e1[1] * e2[2] - e1[2] * e2[1],
                        e1[2] * e2[0] - e1[0] * e2[2],
                        e1[0] * e2[1] - e1[1] * e2[0],
                    ];

                    // Face area = 0.5 * |normal|
                    let area = 0.5
                        * (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2])
                            .sqrt();

                    // Force = pressure * area, distributed equally to 3 nodes
                    let f_mag = pressure_pa * area / 3.0;
                    let normal_len =
                        (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2])
                            .sqrt();
                    let n_hat = if normal_len > 1e-30 {
                        [
                            normal[0] / normal_len,
                            normal[1] / normal_len,
                            normal[2] / normal_len,
                        ]
                    } else {
                        continue; // Degenerate face
                    };

                    for &nid in &[n0, n1, n2] {
                        let i = nid as usize;
                        f[i * 3] += f_mag * n_hat[0];
                        f[i * 3 + 1] += f_mag * n_hat[1];
                        f[i * 3 + 2] += f_mag * n_hat[2];
                    }
                }
            }
            _ => {} // Fixed BCs don't add forces
        }
    }
    Ok(())
}

/// Collect all constrained DOF indices.
fn constrained_dofs(setup: &FeaSetup, n_nodes: usize) -> Vec<usize> {
    let mut constrained = Vec::new();
    for bc in &setup.boundary_conditions {
        if let super::BoundaryCondition::Fixed { node_ids } = bc {
            for &nid in node_ids {
                let i = nid as usize;
                if i < n_nodes {
                    constrained.push(i * 3);
                    constrained.push(i * 3 + 1);
                    constrained.push(i * 3 + 2);
                }
            }
        }
    }
    constrained.sort_unstable();
    constrained.dedup();
    constrained
}

/// Solve Ax = b using Gauss elimination with partial pivoting.
fn gauss_solve(a: &[f64], b: &[f64], n: usize) -> KernelResult<Vec<f64>> {
    let mut a = a.to_vec();
    let mut b = b.to_vec();

    // Forward elimination with partial pivoting
    for col in 0..n {
        // Find pivot
        let mut max_val = a[col * n + col].abs();
        let mut max_row = col;
        for row in (col + 1)..n {
            let val = a[row * n + col].abs();
            if val > max_val {
                max_val = val;
                max_row = row;
            }
        }

        if max_val < 1e-30 {
            return Err(KernelError::Geometry(
                "FEA_SINGULAR_MATRIX: stiffness matrix is singular. Check boundary conditions."
                    .into(),
            ));
        }

        // Swap rows
        if max_row != col {
            for j in 0..n {
                a.swap(col * n + j, max_row * n + j);
            }
            b.swap(col, max_row);
        }

        // Eliminate below
        let pivot = a[col * n + col];
        for row in (col + 1)..n {
            let factor = a[row * n + col] / pivot;
            for j in col..n {
                a[row * n + j] -= factor * a[col * n + j];
            }
            b[row] -= factor * b[col];
        }
    }

    // Back substitution
    let mut x = vec![0.0f64; n];
    for i in (0..n).rev() {
        let mut sum = b[i];
        for j in (i + 1)..n {
            sum -= a[i * n + j] * x[j];
        }
        x[i] = sum / a[i * n + i];
    }

    Ok(x)
}

/// Compute per-element stresses from displacements.
fn compute_element_stresses(
    mesh: &FeaMesh,
    u: &[f64],
    node_pos: &[[f64; 3]],
    mat: &FeaMaterial,
    c: &[[f64; 6]; 6],
) -> KernelResult<Vec<ElementStress>> {
    let mut stresses = Vec::with_capacity(mesh.elements.len());

    for elem in &mesh.elements {
        let ids = [
            elem.n0 as usize,
            elem.n1 as usize,
            elem.n2 as usize,
            elem.n3 as usize,
        ];
        let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();
        let volume = tetra_volume(&coords);

        if volume <= 1e-30 {
            stresses.push(ElementStress {
                element_id: elem.id,
                von_mises_pa: 0.0,
                principal_pa: [0.0; 3],
                safety_factor: f64::INFINITY,
            });
            continue;
        }

        let b = strain_displacement_matrix(&coords, volume)?;

        // Element displacement vector (12 components)
        let mut ue = [0.0f64; 12];
        for (a, &na) in ids.iter().enumerate() {
            ue[a * 3] = u[na * 3];
            ue[a * 3 + 1] = u[na * 3 + 1];
            ue[a * 3 + 2] = u[na * 3 + 2];
        }

        // Strain = B * u (6 components: ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy)
        let mut strain = [0.0f64; 6];
        for i in 0..6 {
            for j in 0..12 {
                strain[i] += b[i * 12 + j] * ue[j];
            }
        }

        // Stress = C * strain
        let mut stress = [0.0f64; 6];
        for i in 0..6 {
            for j in 0..6 {
                stress[i] += c[i][j] * strain[j];
            }
        }

        // Von Mises stress
        let sxx = stress[0];
        let syy = stress[1];
        let szz = stress[2];
        let tyz = stress[3];
        let txz = stress[4];
        let txy = stress[5];

        let von_mises = ((sxx - syy).powi(2)
            + (syy - szz).powi(2)
            + (szz - sxx).powi(2)
            + 6.0 * (tyz.powi(2) + txz.powi(2) + txy.powi(2)))
        .sqrt()
            / std::f64::consts::SQRT_2;

        // Safety factor
        let safety_factor = if von_mises > 1e-10 {
            mat.yield_strength_pa / von_mises
        } else {
            f64::INFINITY
        };

        // Principal stresses (simplified: from normal stresses only)
        let p1 = (sxx + syy) / 2.0 + (((sxx - syy) / 2.0).powi(2) + txy.powi(2)).sqrt();
        let p2 = (sxx + syy) / 2.0 - (((sxx - syy) / 2.0).powi(2) + txy.powi(2)).sqrt();
        let p3 = szz; // Approximate

        stresses.push(ElementStress {
            element_id: elem.id,
            von_mises_pa: von_mises,
            principal_pa: [p1, p2, p3],
            safety_factor,
        });
    }

    Ok(stresses)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fea::mesher::mesh_box;

    fn steel_material() -> super::super::FeaMaterial {
        super::super::standard_material("a36").unwrap()
    }

    #[test]
    fn simple_tension_matches_f_over_a() {
        // 100mm × 10mm × 10mm steel bar, fixed at x=0, 10kN at x=100mm
        let dx = 0.1; // 100mm in meters
        let dy = 0.01; // 10mm
        let dz = 0.01; // 10mm
        let mesh = mesh_box(dx, dy, dz, 4, 1, 1).unwrap();
        let mat = steel_material();

        // Fixed at x=0
        let fixed_nodes: Vec<u32> = mesh
            .nodes
            .iter()
            .filter(|n| n.x.abs() < 1e-10)
            .map(|n| n.id)
            .collect();

        // Force at x=dx (10kN = 10000N in +x direction)
        let force_nodes: Vec<u32> = mesh
            .nodes
            .iter()
            .filter(|n| (n.x - dx).abs() < 1e-10)
            .map(|n| n.id)
            .collect();

        let setup = FeaSetup {
            mesh,
            material: mat.clone(),
            boundary_conditions: vec![
                super::super::BoundaryCondition::Fixed {
                    node_ids: fixed_nodes,
                },
                super::super::BoundaryCondition::Force {
                    node_ids: force_nodes,
                    fx: 10000.0,
                    fy: 0.0,
                    fz: 0.0,
                },
            ],
        };

        let results = solve(&setup).unwrap();

        // Expected: σ = F/A = 10000 / (0.01 * 0.01) = 100 MPa
        // Expected: ε = σ/E = 100e6 / 200e9 = 5e-4
        // Expected: δ = ε * L = 5e-4 * 0.1 = 5e-5 m = 0.05 mm
        let expected_stress = 10000.0 / (dy * dz); // 100 MPa
        let expected_displacement = expected_stress / mat.elastic_modulus_pa * dx; // ~5e-5 m

        // Check max displacement is close to expected
        let rel_error =
            (results.max_displacement_m - expected_displacement).abs() / expected_displacement;
        assert!(
            rel_error < 0.05,
            "displacement error too large: got {}, expected {}, rel_error={}",
            results.max_displacement_m,
            expected_displacement,
            rel_error
        );

        // Check von Mises stress is close to expected
        let stress_rel_error = (results.max_von_mises_pa - expected_stress).abs() / expected_stress;
        assert!(
            stress_rel_error < 0.15,
            "stress error too large: got {}, expected {}, rel_error={}",
            results.max_von_mises_pa,
            expected_stress,
            stress_rel_error
        );
    }

    #[test]
    fn safety_factor_is_yield_over_stress() {
        let mesh = mesh_box(0.1, 0.01, 0.01, 2, 1, 1).unwrap();
        let mat = steel_material();

        let fixed_nodes: Vec<u32> = mesh
            .nodes
            .iter()
            .filter(|n| n.x.abs() < 1e-10)
            .map(|n| n.id)
            .collect();

        let force_nodes: Vec<u32> = mesh
            .nodes
            .iter()
            .filter(|n| (n.x - 0.1).abs() < 1e-10)
            .map(|n| n.id)
            .collect();

        let setup = FeaSetup {
            mesh,
            material: mat.clone(),
            boundary_conditions: vec![
                super::super::BoundaryCondition::Fixed {
                    node_ids: fixed_nodes,
                },
                super::super::BoundaryCondition::Force {
                    node_ids: force_nodes,
                    fx: 10000.0,
                    fy: 0.0,
                    fz: 0.0,
                },
            ],
        };

        let results = solve(&setup).unwrap();

        // Safety factor = yield / von_mises
        let expected_sf = mat.yield_strength_pa / results.max_von_mises_pa;
        let sf_error = (results.min_safety_factor - expected_sf).abs() / expected_sf;
        assert!(
            sf_error < 0.01,
            "safety factor error: got {}, expected {}",
            results.min_safety_factor,
            expected_sf
        );
    }

    #[test]
    fn empty_mesh_rejected() {
        let setup = FeaSetup {
            mesh: FeaMesh {
                nodes: vec![],
                elements: vec![],
            },
            material: steel_material(),
            boundary_conditions: vec![],
        };
        assert!(solve(&setup).is_err());
    }

    #[test]
    fn unconstrained_zero_load_produces_zero_displacement() {
        // No BCs at all → trivial solution u = 0
        let mesh = mesh_box(0.1, 0.01, 0.01, 2, 1, 1).unwrap();
        let setup = FeaSetup {
            mesh,
            material: steel_material(),
            boundary_conditions: vec![],
        };
        let results = solve(&setup).unwrap();
        assert!(
            results.max_displacement_m < 1e-20,
            "unconstrained zero-load should give zero displacement, got {}",
            results.max_displacement_m
        );
    }

    #[test]
    fn singularity_detected_when_load_exceeds_penalty() {
        // Very large force with no constraints should fail due to singularity
        let mesh = mesh_box(0.1, 0.01, 0.01, 2, 1, 1).unwrap();
        let force_nodes: Vec<u32> = mesh
            .nodes
            .iter()
            .filter(|n| (n.x - 0.1).abs() < 1e-10)
            .map(|n| n.id)
            .collect();

        let setup = FeaSetup {
            mesh,
            material: steel_material(),
            boundary_conditions: vec![super::super::BoundaryCondition::Force {
                node_ids: force_nodes,
                fx: 1e15,
                fy: 0.0,
                fz: 0.0,
            }],
        };
        // Should either error or produce very large displacements indicating singularity
        match solve(&setup) {
            Err(_) => {} // Error is acceptable
            Ok(results) => {
                assert!(
                    results.max_displacement_m > 1.0,
                    "unconstrained large force should produce huge displacement, got {}",
                    results.max_displacement_m
                );
            }
        }
    }
}
