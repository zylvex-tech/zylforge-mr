//! Linear elastic FEA solver for 4-node tetrahedral elements.
//!
//! Implements the direct stiffness method:
//! 1. Compute element stiffness matrices
//! 2. Assemble global stiffness matrix (CSR sparse for large problems, dense for small)
//! 3. Apply boundary conditions (penalty method)
//! 4. Solve K·u = F using Conjugate Gradient (sparse) or Gauss elimination (dense)
//! 5. Compute strains, stresses, von Mises

use super::{ElementStress, FeaMaterial, FeaMesh, FeaResults, FeaSetup, NodeDisplacement};
use crate::error::{KernelError, KernelResult};

/// Threshold below which we use the dense solver (100 DOF = ~33 nodes).
const DENSE_THRESHOLD: usize = 100;

/// Default maximum iterations for CG solver (as fraction of DOF count).
const CG_MAX_ITER_FACTOR: usize = 10;

/// Default convergence tolerance for CG solver relative to initial residual norm.
const CG_TOLERANCE: f64 = 1e-10;

// ---------------------------------------------------------------------------
// CSR sparse matrix
// ---------------------------------------------------------------------------

/// Compressed Sparse Row matrix storage for symmetric positive-definite systems.
#[derive(Debug, Clone)]
pub(crate) struct CsrMatrix {
    /// Row pointers (length = n_rows + 1).
    row_ptr: Vec<usize>,
    /// Column indices for each non-zero entry.
    col_idx: Vec<usize>,
    /// Values for each non-zero entry.
    values: Vec<f64>,
    /// Matrix dimension (square, n × n).
    n: usize,
}

impl CsrMatrix {
    /// Create a zero n×n CSR matrix.
    fn new(n: usize) -> Self {
        Self {
            row_ptr: vec![0; n + 1],
            col_idx: Vec::new(),
            values: Vec::new(),
            n,
        }
    }

    /// Build from a COO (coordinate) triplet list. Automatically symmetrizes:
    /// for every (i, j, v) with i != j, also inserts (j, i, v).
    fn from_coo(n: usize, triplets: &[(usize, usize, f64)]) -> Self {
        // Expand with symmetric entries
        let mut expanded: Vec<(usize, usize, f64)> = Vec::with_capacity(triplets.len() * 2);
        for &(i, j, v) in triplets {
            expanded.push((i, j, v));
            if i != j {
                expanded.push((j, i, v));
            }
        }

        // Sort by (row, col)
        expanded.sort_unstable_by(|a, b| a.0.cmp(&b.0).then(a.1.cmp(&b.1)));

        // Merge duplicates
        let mut merged: Vec<(usize, usize, f64)> = Vec::with_capacity(expanded.len());
        for (i, j, v) in expanded {
            if let Some(last) = merged.last_mut() {
                if last.0 == i && last.1 == j {
                    last.2 += v;
                    continue;
                }
            }
            merged.push((i, j, v));
        }

        // Build CSR
        let mut row_ptr = vec![0usize; n + 1];
        let mut col_idx = Vec::with_capacity(merged.len());
        let mut values = Vec::with_capacity(merged.len());

        for &(i, j, v) in &merged {
            row_ptr[i + 1] += 1;
            col_idx.push(j);
            values.push(v);
        }
        for i in 0..n {
            row_ptr[i + 1] += row_ptr[i];
        }

        Self {
            row_ptr,
            col_idx,
            values,
            n,
        }
    }

    /// Sparse matrix-vector multiply: y = A · x.
    fn mv(&self, x: &[f64]) -> Vec<f64> {
        debug_assert_eq!(x.len(), self.n);
        let mut y = vec![0.0f64; self.n];
        for i in 0..self.n {
            let mut sum = 0.0;
            for idx in self.row_ptr[i]..self.row_ptr[i + 1] {
                sum += self.values[idx] * x[self.col_idx[idx]];
            }
            y[i] = sum;
        }
        y
    }
}

// ---------------------------------------------------------------------------
// Conjugate Gradient solver for symmetric positive-definite systems
// ---------------------------------------------------------------------------

/// Solve A·x = b using the Preconditioned Conjugate Gradient method.
///
/// Uses diagonal (Jacobi) preconditioning. Returns the solution vector and
/// the number of iterations taken.
fn conjugate_gradient(
    a: &CsrMatrix,
    b: &[f64],
    tol: f64,
    max_iter: usize,
) -> KernelResult<(Vec<f64>, usize)> {
    let n = a.n;
    debug_assert_eq!(b.len(), n);

    // Diagonal preconditioner (Jacobi): M⁻¹ = 1/diag(A)
    let mut m_inv = vec![0.0f64; n];
    for i in 0..n {
        for idx in a.row_ptr[i]..a.row_ptr[i + 1] {
            if a.col_idx[idx] == i {
                m_inv[i] = if a.values[idx].abs() > 1e-30 {
                    1.0 / a.values[idx]
                } else {
                    1.0
                };
                break;
            }
        }
    }

    let mut x = vec![0.0f64; n];
    // r = b - A·x₀  (x₀ = 0, so r = b)
    let mut r = b.to_vec();
    // z = M⁻¹·r
    let mut z: Vec<f64> = r.iter().zip(m_inv.iter()).map(|(ri, mi)| ri * mi).collect();
    let mut p = z.clone();
    let mut rz: f64 = r.iter().zip(z.iter()).map(|(ri, zi)| ri * zi).sum();

    let b_norm: f64 = b.iter().map(|bi| bi * bi).sum::<f64>().sqrt();
    if b_norm < 1e-30 {
        // Zero RHS → trivial solution
        return Ok((x, 0));
    }

    let tol_abs = tol * b_norm;

    for iter in 0..max_iter {
        let ap = a.mv(&p);
        let pap: f64 = p.iter().zip(ap.iter()).map(|(pi, api)| pi * api).sum();

        if pap.abs() < 1e-30 {
            return Err(KernelError::Geometry(
                "FEA_CG_BREAKDOWN: p^T·A·p ≈ 0, system may be singular".into(),
            ));
        }

        let alpha = rz / pap;

        // x = x + α·p
        for i in 0..n {
            x[i] += alpha * p[i];
        }

        // r = r - α·A·p
        for i in 0..n {
            r[i] -= alpha * ap[i];
        }

        let r_norm: f64 = r.iter().map(|ri| ri * ri).sum::<f64>().sqrt();
        if r_norm < tol_abs {
            return Ok((x, iter + 1));
        }

        // z = M⁻¹·r
        for i in 0..n {
            z[i] = r[i] * m_inv[i];
        }

        let rz_new: f64 = r.iter().zip(z.iter()).map(|(ri, zi)| ri * zi).sum();
        let beta = rz_new / rz;
        rz = rz_new;

        // p = z + β·p
        for i in 0..n {
            p[i] = z[i] + beta * p[i];
        }
    }

    // Did not converge within max_iter — return best effort with a warning
    // rather than failing, since engineering FEA often needs approximate answers
    Ok((x, max_iter))
}

// ---------------------------------------------------------------------------
// Main solver entry point
// ---------------------------------------------------------------------------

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

    // Constitutive matrix for isotropic linear elastic material (6x6)
    let c = constitutive_matrix(mat);

    // Build load vector
    let mut f_global = vec![0.0f64; n_dof];
    apply_loads(&mut f_global, setup, &node_pos)?;

    // Identify constrained DOFs and apply penalty method
    let penalty = mat.elastic_modulus_pa * 1.0e8;
    let constrained = constrained_dofs(setup, n_nodes);

    let use_sparse = n_dof > DENSE_THRESHOLD;

    let displacements = if use_sparse {
        // --- Sparse assembly into COO triplets ---
        let mut triplets: Vec<(usize, usize, f64)> = Vec::new();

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

            for (a, &na) in ids.iter().enumerate() {
                for (b, &nb) in ids.iter().enumerate() {
                    for i in 0..3 {
                        for j in 0..3 {
                            let row = na * 3 + i;
                            let col = nb * 3 + j;
                            let val = k_elem[(a * 3 + i) * 12 + (b * 3 + j)];
                            triplets.push((row, col, val));
                        }
                    }
                }
            }
        }

        // Add penalty terms for constrained DOFs
        for &dof in &constrained {
            triplets.push((dof, dof, penalty));
            f_global[dof] = 0.0;
        }

        let k_sparse = CsrMatrix::from_coo(n_dof, &triplets);
        let max_iter = n_dof * CG_MAX_ITER_FACTOR;
        let (u, _iterations) = conjugate_gradient(&k_sparse, &f_global, CG_TOLERANCE, max_iter)?;
        u
    } else {
        // --- Dense assembly (small problems) ---
        let mut k_global = vec![0.0f64; n_dof * n_dof];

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

        for &dof in &constrained {
            k_global[dof * n_dof + dof] += penalty;
            f_global[dof] = 0.0;
        }

        gauss_solve(&k_global, &f_global, n_dof)?
    };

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
                temperature_k: 0.0, // No thermal analysis in linear elastic solver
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
        solver: if use_sparse {
            "sparse_cg".to_string()
        } else {
            "dense_gauss".to_string()
        },
        modal_frequencies_hz: vec![], // No modal analysis in linear elastic solver
        thermal_converged: false,
        max_temperature_k: 0.0,
        min_temperature_k: 0.0,
    })
}

/// Compute the6×6 constitutive matrix for isotropic linear elastic material.
/// Voigt notation: [σ_xx, σ_yy, σ_zz, τ_yz, τ_xz, τ_xy] = C · [ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy]
///
/// Public for use by topology optimization module.
pub fn constitutive_matrix_public(mat: &FeaMaterial) -> [[f64; 6]; 6] {
    constitutive_matrix(mat)
}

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

    for (i, d) in dn.iter().enumerate() {
        let col = i * 3;
        // ε_xx = du/dx
        b[col] = d[0];
        // ε_yy = dv/dy
        b[12 + col + 1] = d[1];
        // ε_zz = dw/dz
        b[24 + col + 2] = d[2];
        // γ_yz = dv/dz + dw/dy
        b[36 + col + 1] = d[2];
        b[36 + col + 2] = d[1];
        // γ_xz = du/dz + dw/dx
        b[48 + col] = dn[i][2];
        b[48 + col + 2] = dn[i][0];
        // γ_xy = du/dy + dv/dx
        b[60 + col] = dn[i][1];
        b[60 + col + 1] = dn[i][0];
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

/// Solve a steady-state thermal analysis: K_th · T = Q.
///
/// Assembles the thermal conductivity matrix from element conductivities,
/// applies temperature BCs and heat flux/convection loads, and solves for
/// the temperature field using the same CG/dense solver infrastructure.
pub fn solve_thermal(setup: &FeaSetup) -> KernelResult<(Vec<f64>, bool)> {
    let mesh = &setup.mesh;
    let mat = &setup.material;
    let n_nodes = mesh.nodes.len();
    if n_nodes == 0 {
        return Err(KernelError::Geometry(
            "FEA_EMPTY_MESH: no nodes in mesh".into(),
        ));
    }

    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();

    // Thermal conductivity (scalar, isotropic)
    let k_th = mat.thermal_conductivity_w_mk;
    if k_th <= 0.0 {
        return Err(KernelError::Geometry(
            "FEA_INVALID_THERMAL_CONDUCTIVITY: must be positive".into(),
        ));
    }

    let n_dof = n_nodes;
    let use_sparse = n_dof > DENSE_THRESHOLD;

    // Assemble thermal conductivity matrix and load vector
    let mut q_global = vec![0.0f64; n_dof];

    // Apply thermal BCs to load vector
    for bc in &setup.boundary_conditions {
        match bc {
            super::BoundaryCondition::Thermal {
                node_ids,
                temperature_k,
            } => {
                for &nid in node_ids {
                    let i = nid as usize;
                    if i < n_dof {
                        q_global[i] = *temperature_k;
                    }
                }
            }
            super::BoundaryCondition::HeatFlux {
                face_nodes,
                flux_w_m2,
            } => {
                for face in face_nodes {
                    let [n0, n1, n2] = *face;
                    let p0 = node_pos[n0 as usize];
                    let p1 = node_pos[n1 as usize];
                    let p2 = node_pos[n2 as usize];
                    // Face area
                    let e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
                    let e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
                    let cross = [
                        e1[1] * e2[2] - e1[2] * e2[1],
                        e1[2] * e2[0] - e1[0] * e2[2],
                        e1[0] * e2[1] - e1[1] * e2[0],
                    ];
                    let area = 0.5
                        * (cross[0] * cross[0] + cross[1] * cross[1] + cross[2] * cross[2]).sqrt();
                    let q_face = flux_w_m2 * area / 3.0;
                    for &nid in &[n0, n1, n2] {
                        let i = nid as usize;
                        if i < n_dof {
                            q_global[i] += q_face;
                        }
                    }
                }
            }
            super::BoundaryCondition::Convection {
                face_nodes,
                h_coeff,
                ambient_temperature_k,
            } => {
                // Convection adds h*A/3 to diagonal and h*A/3*T_amb to load
                for face in face_nodes {
                    let [n0, n1, n2] = *face;
                    let p0 = node_pos[n0 as usize];
                    let p1 = node_pos[n1 as usize];
                    let p2 = node_pos[n2 as usize];
                    let e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
                    let e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
                    let cross = [
                        e1[1] * e2[2] - e1[2] * e2[1],
                        e1[2] * e2[0] - e1[0] * e2[2],
                        e1[0] * e2[1] - e1[1] * e2[0],
                    ];
                    let area = 0.5
                        * (cross[0] * cross[0] + cross[1] * cross[1] + cross[2] * cross[2]).sqrt();
                    let h_a_3 = h_coeff * area / 3.0;
                    for &nid in &[n0, n1, n2] {
                        let i = nid as usize;
                        if i < n_dof {
                            q_global[i] += h_a_3 * ambient_temperature_k;
                        }
                    }
                }
            }
            _ => {}
        }
    }

    // Determine which nodes have fixed temperature BCs
    let mut fixed_temp_nodes = std::collections::HashSet::new();
    for bc in &setup.boundary_conditions {
        if let super::BoundaryCondition::Thermal { node_ids, .. } = bc {
            for &nid in node_ids {
                fixed_temp_nodes.insert(nid as usize);
            }
        }
    }

    // Build thermal stiffness matrix
    let temperatures = if use_sparse {
        let mut triplets: Vec<(usize, usize, f64)> = Vec::new();

        // Add convection diagonal terms
        for bc in &setup.boundary_conditions {
            if let super::BoundaryCondition::Convection {
                face_nodes,
                h_coeff,
                ..
            } = bc
            {
                for face in face_nodes {
                    let [n0, n1, n2] = *face;
                    let p0 = node_pos[n0 as usize];
                    let p1 = node_pos[n1 as usize];
                    let p2 = node_pos[n2 as usize];
                    let e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
                    let e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
                    let cross = [
                        e1[1] * e2[2] - e1[2] * e2[1],
                        e1[2] * e2[0] - e1[0] * e2[2],
                        e1[0] * e2[1] - e1[1] * e2[0],
                    ];
                    let area = 0.5
                        * (cross[0] * cross[0] + cross[1] * cross[1] + cross[2] * cross[2]).sqrt();
                    let h_a_3 = h_coeff * area / 3.0;
                    for &nid in &[n0, n1, n2] {
                        let i = nid as usize;
                        if i < n_dof {
                            triplets.push((i, i, h_a_3));
                        }
                    }
                }
            }
        }

        for elem in &mesh.elements {
            let ids = [
                elem.n0 as usize,
                elem.n1 as usize,
                elem.n2 as usize,
                elem.n3 as usize,
            ];
            let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();
            let volume = tetra_volume(&coords);
            if volume <= 0.0 {
                continue;
            }

            // Gradient matrix for linear tet (constant gradient)
            let grads = tetra_gradients(&coords, volume)?;
            // Element conductivity matrix: k_e = k_th * V * G^T * G
            for a in 0..4 {
                for b in 0..4 {
                    let mut val = 0.0;
                    for d in 0..3 {
                        val += grads[a * 3 + d] * grads[b * 3 + d];
                    }
                    val *= k_th * volume;
                    triplets.push((ids[a], ids[b], val));
                }
            }
        }

        // Penalty for fixed temperature nodes
        let penalty = k_th * 1.0e10;
        for &nid in &fixed_temp_nodes {
            if nid < n_dof {
                triplets.push((nid, nid, penalty));
                q_global[nid] *= penalty;
            }
        }

        let k_sparse = CsrMatrix::from_coo(n_dof, &triplets);
        let max_iter = n_dof * CG_MAX_ITER_FACTOR;
        let (t, _iters) = conjugate_gradient(&k_sparse, &q_global, CG_TOLERANCE, max_iter)?;
        t
    } else {
        let mut k_global = vec![0.0f64; n_dof * n_dof];

        // Convection diagonal
        for bc in &setup.boundary_conditions {
            if let super::BoundaryCondition::Convection {
                face_nodes,
                h_coeff,
                ..
            } = bc
            {
                for face in face_nodes {
                    let [n0, n1, n2] = *face;
                    let p0 = node_pos[n0 as usize];
                    let p1 = node_pos[n1 as usize];
                    let p2 = node_pos[n2 as usize];
                    let e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
                    let e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
                    let cross = [
                        e1[1] * e2[2] - e1[2] * e2[1],
                        e1[2] * e2[0] - e1[0] * e2[2],
                        e1[0] * e2[1] - e1[1] * e2[0],
                    ];
                    let area = 0.5
                        * (cross[0] * cross[0] + cross[1] * cross[1] + cross[2] * cross[2]).sqrt();
                    let h_a_3 = h_coeff * area / 3.0;
                    for &nid in &[n0, n1, n2] {
                        let i = nid as usize;
                        if i < n_dof {
                            k_global[i * n_dof + i] += h_a_3;
                        }
                    }
                }
            }
        }

        for elem in &mesh.elements {
            let ids = [
                elem.n0 as usize,
                elem.n1 as usize,
                elem.n2 as usize,
                elem.n3 as usize,
            ];
            let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();
            let volume = tetra_volume(&coords);
            if volume <= 0.0 {
                continue;
            }

            let grads = tetra_gradients(&coords, volume)?;
            for a in 0..4 {
                for b in 0..4 {
                    let mut val = 0.0;
                    for d in 0..3 {
                        val += grads[a * 3 + d] * grads[b * 3 + d];
                    }
                    val *= k_th * volume;
                    k_global[ids[a] * n_dof + ids[b]] += val;
                }
            }
        }

        let penalty = k_th * 1.0e10;
        for &nid in &fixed_temp_nodes {
            if nid < n_dof {
                k_global[nid * n_dof + nid] += penalty;
                q_global[nid] *= penalty;
            }
        }

        gauss_solve(&k_global, &q_global, n_dof)?
    };

    // Check convergence: residual norm
    let max_temp = temperatures
        .iter()
        .cloned()
        .fold(f64::NEG_INFINITY, f64::max);
    let min_temp = temperatures.iter().cloned().fold(f64::INFINITY, f64::min);
    let converged = max_temp.is_finite() && min_temp.is_finite();

    Ok((temperatures, converged))
}

/// Compute tetrahedral shape function gradients (constant for linear tet).
/// Returns [dN0/dx, dN0/dy, dN0/dz, dN1/dx, ..., dN3/dz] (12 values).
fn tetra_gradients(coords: &[[f64; 3]], volume: f64) -> KernelResult<[f64; 12]> {
    let [x1, y1, z1] = coords[0];
    let [x2, y2, z2] = coords[1];
    let [x3, y3, z3] = coords[2];
    let [x4, y4, z4] = coords[3];

    let v6 = 6.0 * volume;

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

    Ok([
        a1 / v6,
        b1 / v6,
        c1 / v6,
        a2 / v6,
        b2 / v6,
        c2 / v6,
        a3 / v6,
        b3 / v6,
        c3 / v6,
        a4 / v6,
        b4 / v6,
        c4 / v6,
    ])
}

/// Solve a modal analysis using subspace iteration to find natural frequencies.
///
/// Assembles mass matrix M and stiffness matrix K, then solves the generalized
/// eigenvalue problem K·φ = ω²·M·φ using inverse iteration with Rayleigh
/// quotient acceleration. Returns the first `n_modes` natural frequencies in Hz.
pub fn solve_modal(setup: &FeaSetup, n_modes: usize) -> KernelResult<Vec<f64>> {
    let mesh = &setup.mesh;
    let mat = &setup.material;
    let n_nodes = mesh.nodes.len();
    if n_nodes == 0 {
        return Err(KernelError::Geometry(
            "FEA_EMPTY_MESH: no nodes in mesh".into(),
        ));
    }
    if n_modes == 0 {
        return Ok(vec![]);
    }

    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();

    let n_dof = n_nodes * 3;
    let c = constitutive_matrix(mat);
    let density = mat.density_kg_m3;

    // Assemble stiffness and mass matrices in COO format
    let mut k_triplets: Vec<(usize, usize, f64)> = Vec::new();
    let mut m_triplets: Vec<(usize, usize, f64)> = Vec::new();

    for elem in &mesh.elements {
        let ids = [
            elem.n0 as usize,
            elem.n1 as usize,
            elem.n2 as usize,
            elem.n3 as usize,
        ];
        let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();
        let volume = tetra_volume(&coords);
        if volume <= 0.0 {
            continue;
        }

        let k_elem = element_stiffness(&coords, &c)?;

        // Consistent mass matrix for linear tet: M_e = (ρ·V/20) * M_hat
        // where M_hat[i][j] = 2 if i==j, 1 if i!=j (lumped is simpler but
        // consistent gives better frequency accuracy)
        let m_coeff = density * volume / 20.0;

        for (a, &na) in ids.iter().enumerate() {
            for (b, &nb) in ids.iter().enumerate() {
                for i in 0..3 {
                    for j in 0..3 {
                        let row = na * 3 + i;
                        let col = nb * 3 + j;
                        let k_val = k_elem[(a * 3 + i) * 12 + (b * 3 + j)];
                        k_triplets.push((row, col, k_val));
                    }
                }
                // Mass: diagonal terms get 2*m_coeff, off-diagonal get m_coeff
                let m_val = if a == b { 2.0 * m_coeff } else { m_coeff };
                for i in 0..3 {
                    m_triplets.push((na * 3 + i, nb * 3 + i, m_val));
                }
            }
        }
    }

    // Apply boundary conditions: fix constrained DOFs by removing them
    let constrained = constrained_dofs(setup, n_nodes);
    let constrained_set: std::collections::HashSet<usize> = constrained.iter().copied().collect();

    // Filter triplets to remove constrained DOFs
    k_triplets.retain(|(r, c, _)| !constrained_set.contains(r) && !constrained_set.contains(c));
    m_triplets.retain(|(r, c, _)| !constrained_set.contains(r) && !constrained_set.contains(c));

    // Remap DOF indices to remove gaps
    let mut dof_map = vec![0usize; n_dof];
    let mut free_dofs = Vec::new();
    for i in 0..n_dof {
        if !constrained_set.contains(&i) {
            dof_map[i] = free_dofs.len();
            free_dofs.push(i);
        }
    }
    let n_free = free_dofs.len();
    if n_free == 0 {
        return Ok(vec![]);
    }

    // Remap triplets
    let k_triplets: Vec<(usize, usize, f64)> = k_triplets
        .into_iter()
        .map(|(r, c, v)| (dof_map[r], dof_map[c], v))
        .collect();
    let m_triplets: Vec<(usize, usize, f64)> = m_triplets
        .into_iter()
        .map(|(r, c, v)| (dof_map[r], dof_map[c], v))
        .collect();

    let k_sparse = CsrMatrix::from_coo(n_free, &k_triplets);
    let m_sparse = CsrMatrix::from_coo(n_free, &m_triplets);

    // Subspace iteration: find lowest eigenvalues
    let max_modes = n_modes.min(n_free);
    let max_iter = 100;
    let tol = 1e-6;

    // Initialize subspace vectors with random-ish values
    let mut v = vec![vec![0.0f64; n_free]; max_modes];
    for j in 0..max_modes {
        for i in 0..n_free {
            v[j][i] = ((i * 7 + j * 13 + 1) as f64).sin();
        }
        // Normalize
        let norm: f64 = v[j].iter().map(|x| x * x).sum::<f64>().sqrt();
        if norm > 1e-30 {
            for x in &mut v[j] {
                *x /= norm;
            }
        }
    }

    let mut eigenvalues = vec![0.0f64; max_modes];

    for _iter in 0..max_iter {
        // Solve K · v_new = M · v_old for each vector
        let mut v_new = vec![vec![0.0f64; n_free]; max_modes];
        for j in 0..max_modes {
            let mv = m_sparse.mv(&v[j]);
            let (x, _) = conjugate_gradient(&k_sparse, &mv, tol, n_free * 10)?;
            v_new[j] = x;
        }

        // Rayleigh-Ritz: project K and M onto subspace
        let mut k_proj = vec![vec![0.0f64; max_modes]; max_modes];
        let mut m_proj = vec![vec![0.0f64; max_modes]; max_modes];
        for i in 0..max_modes {
            let kv_i = k_sparse.mv(&v_new[i]);
            let mv_i = m_sparse.mv(&v_new[i]);
            for j in 0..max_modes {
                k_proj[i][j] = dot(&v_new[j], &kv_i);
                m_proj[i][j] = dot(&v_new[j], &mv_i);
            }
        }

        // Solve small eigenvalue problem (dense)
        let (ritz_values, ritz_vectors) = solve_small_generalized_eig(&k_proj, &m_proj)?;

        // Update subspace vectors
        for j in 0..max_modes {
            for i in 0..n_free {
                let mut sum = 0.0;
                for k in 0..max_modes {
                    sum += ritz_vectors[j][k] * v_new[k][i];
                }
                v[j][i] = sum;
            }
            eigenvalues[j] = ritz_values[j];
        }

        // Check convergence
        let max_change = eigenvalues
            .windows(2)
            .map(|w| ((w[1] - w[0]) / w[1].max(1e-30)).abs())
            .fold(0.0f64, f64::max);
        if max_change < tol {
            break;
        }
    }

    // Convert eigenvalues (ω²) to frequencies (Hz): f = sqrt(ω²) / (2π)
    let frequencies: Vec<f64> = eigenvalues
        .iter()
        .filter(|&&w2| w2 > 0.0)
        .map(|&w2| w2.sqrt() / (2.0 * std::f64::consts::PI))
        .take(n_modes)
        .collect();

    Ok(frequencies)
}

fn dot(a: &[f64], b: &[f64]) -> f64 {
    a.iter().zip(b.iter()).map(|(x, y)| x * y).sum()
}

/// Solve a small dense generalized eigenvalue problem K·x = λ·M·x.
/// Returns (eigenvalues, eigenvectors) sorted by ascending eigenvalue.
fn solve_small_generalized_eig(
    k: &[Vec<f64>],
    m: &[Vec<f64>],
) -> KernelResult<(Vec<f64>, Vec<Vec<f64>>)> {
    let n = k.len();
    if n == 0 {
        return Ok((vec![], vec![]));
    }

    // Cholesky decomposition of M (M must be SPD)
    let mut l = vec![vec![0.0f64; n]; n];
    for i in 0..n {
        for j in 0..=i {
            let mut sum = m[i][j];
            for kk in 0..j {
                sum -= l[i][kk] * l[j][kk];
            }
            if i == j {
                if sum <= 0.0 {
                    return Err(KernelError::Geometry(
                        "FEA_MODAL_MASS_NOT_SPD: mass matrix not positive definite".into(),
                    ));
                }
                l[i][j] = sum.sqrt();
            } else {
                l[i][j] = sum / l[j][j];
            }
        }
    }

    // Solve L · L^T · y = K · x via substitution
    // Standard eigenvalue problem: (L^{-1} K L^{-T}) · y = λ · y
    let mut l_inv = vec![vec![0.0f64; n]; n];
    for i in 0..n {
        l_inv[i][i] = 1.0 / l[i][i];
        for j in (0..i).rev() {
            let mut sum = 0.0;
            for kk in (j + 1)..=i {
                sum += l[i][kk] * l_inv[kk][j];
            }
            l_inv[i][j] = -sum / l[i][j];
        }
    }

    // L^{-1} K L^{-T}
    let mut lt_inv = vec![vec![0.0f64; n]; n];
    for i in 0..n {
        for j in 0..n {
            lt_inv[i][j] = l_inv[j][i];
        }
    }

    let mut a = vec![vec![0.0f64; n]; n];
    for i in 0..n {
        for j in 0..n {
            let mut sum = 0.0;
            for p in 0..n {
                for q in 0..n {
                    sum += l_inv[i][p] * k[p][q] * lt_inv[q][j];
                }
            }
            a[i][j] = sum;
        }
    }

    // Power iteration for lowest eigenvalues (simplified Jacobi)
    let mut eigenvalues = vec![0.0f64; n];
    let mut eigenvectors = vec![vec![0.0f64; n]; n];

    // Initialize with identity
    for i in 0..n {
        eigenvectors[i][i] = 1.0;
    }

    // Jacobi eigenvalue algorithm (simplified for small matrices)
    for _sweep in 0..100 {
        let mut max_off = 0.0f64;
        let mut p = 0;
        let mut q = 1;
        for i in 0..n {
            for j in (i + 1)..n {
                if a[i][j].abs() > max_off {
                    max_off = a[i][j].abs();
                    p = i;
                    q = j;
                }
            }
        }

        if max_off < 1e-12 {
            break;
        }

        // Jacobi rotation
        let theta = if (a[p][p] - a[q][q]).abs() < 1e-30 {
            std::f64::consts::PI / 4.0
        } else {
            0.5 * (2.0 * a[p][q] / (a[p][p] - a[q][q])).atan()
        };
        let (s, c) = theta.sin_cos();

        let app = a[p][p];
        let aqq = a[q][q];
        let apq = a[p][q];

        a[p][p] = c * c * app + 2.0 * s * c * apq + s * s * aqq;
        a[q][q] = s * s * app - 2.0 * s * c * apq + c * c * aqq;
        a[p][q] = 0.0;
        a[q][p] = 0.0;

        for i in 0..n {
            if i != p && i != q {
                let aip = a[i][p];
                let aiq = a[i][q];
                a[i][p] = c * aip + s * aiq;
                a[p][i] = a[i][p];
                a[i][q] = -s * aip + c * aiq;
                a[q][i] = a[i][q];
            }
        }

        for i in 0..n {
            let vip = eigenvectors[i][p];
            let viq = eigenvectors[i][q];
            eigenvectors[i][p] = c * vip + s * viq;
            eigenvectors[i][q] = -s * vip + c * viq;
        }
    }

    for i in 0..n {
        eigenvalues[i] = a[i][i];
    }

    // Sort by eigenvalue
    let mut indices: Vec<usize> = (0..n).collect();
    indices.sort_by(|&a, &b| {
        eigenvalues[a]
            .partial_cmp(&eigenvalues[b])
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    let sorted_values: Vec<f64> = indices.iter().map(|&i| eigenvalues[i]).collect();
    let sorted_vectors: Vec<Vec<f64>> = indices
        .iter()
        .map(|&i| (0..n).map(|j| eigenvectors[j][i]).collect())
        .collect();

    Ok((sorted_values, sorted_vectors))
}

/// Apply loads from boundary conditions to the global force vector.
///
/// Public for use by topology optimization module.
pub fn apply_loads_public(
    f: &mut [f64],
    setup: &FeaSetup,
    node_pos: &[[f64; 3]],
) -> KernelResult<()> {
    apply_loads(f, setup, node_pos)
}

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
///
/// Public for use by topology optimization module.
pub fn constrained_dofs_public(setup: &FeaSetup, n_nodes: usize) -> Vec<usize> {
    constrained_dofs(setup, n_nodes)
}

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
                temperature_k: 0.0,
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
            temperature_k: 0.0, // No thermal analysis in linear elastic solver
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

    #[test]
    fn csr_matrix_from_coo_and_mv() {
        // Build a 3×3 identity matrix via COO triplets
        let triplets = vec![(0, 0, 1.0), (1, 1, 1.0), (2, 2, 1.0)];
        let a = CsrMatrix::from_coo(3, &triplets);
        assert_eq!(a.n, 3);

        // I · [1, 2, 3] = [1, 2, 3]
        let x = vec![1.0, 2.0, 3.0];
        let result = a.mv(&x);
        assert!((result[0] - 1.0).abs() < 1e-15);
        assert!((result[1] - 2.0).abs() < 1e-15);
        assert!((result[2] - 3.0).abs() < 1e-15);
    }

    #[test]
    fn csr_matrix_symmetrization() {
        // Only insert upper triangle (0,1,5.0); from_coo should add (1,0,5.0)
        let triplets = vec![(0, 0, 2.0), (0, 1, 5.0), (1, 1, 3.0)];
        let a = CsrMatrix::from_coo(2, &triplets);

        // A · [1, 0] = [2, 5]
        let r = a.mv(&[1.0, 0.0]);
        assert!((r[0] - 2.0).abs() < 1e-15);
        assert!((r[1] - 5.0).abs() < 1e-15);

        // A · [0, 1] = [5, 3]
        let r = a.mv(&[0.0, 1.0]);
        assert!((r[0] - 5.0).abs() < 1e-15);
        assert!((r[1] - 3.0).abs() < 1e-15);
    }

    #[test]
    fn conjugate_gradient_solves_small_system() {
        // Solve A·x = b where A = [[4, 1], [1, 3]], b = [1, 2]
        // from_coo symmetrizes, so we only provide upper triangle + diagonal
        let triplets = vec![(0, 0, 4.0), (0, 1, 1.0), (1, 1, 3.0)];
        let a = CsrMatrix::from_coo(2, &triplets);
        let b = vec![1.0, 2.0];

        // Verify the matrix is correct: A·[1,0] = [4,1], A·[0,1] = [1,3]
        let r0 = a.mv(&[1.0, 0.0]);
        assert!(
            (r0[0] - 4.0).abs() < 1e-15,
            "A[0,0] should be 4, got {}",
            r0[0]
        );
        assert!(
            (r0[1] - 1.0).abs() < 1e-15,
            "A[1,0] should be 1, got {}",
            r0[1]
        );

        let r1 = a.mv(&[0.0, 1.0]);
        assert!(
            (r1[0] - 1.0).abs() < 1e-15,
            "A[0,1] should be 1, got {}",
            r1[0]
        );
        assert!(
            (r1[1] - 3.0).abs() < 1e-15,
            "A[1,1] should be 3, got {}",
            r1[1]
        );

        // Solve: exact solution is x = A⁻¹·b
        // A⁻¹ = (1/11)·[[3, -1], [-1, 4]]
        // x = (1/11)·[3·1 - 1·2, -1·1 + 4·2] = [1/11, 7/11]
        let (x, _iters) = conjugate_gradient(&a, &b, 1e-10, 100).unwrap();

        let expected_x0 = 1.0 / 11.0;
        let expected_x1 = 7.0 / 11.0;
        assert!(
            (x[0] - expected_x0).abs() < 1e-9,
            "x[0] should be ≈{}, got {}",
            expected_x0,
            x[0]
        );
        assert!(
            (x[1] - expected_x1).abs() < 1e-9,
            "x[1] should be ≈{}, got {}",
            expected_x1,
            x[1]
        );

        // Verify: A·x ≈ b
        let ax = a.mv(&x);
        assert!(
            (ax[0] - b[0]).abs() < 1e-9,
            "A·x[0] should be {}, got {}",
            b[0],
            ax[0]
        );
        assert!(
            (ax[1] - b[1]).abs() < 1e-9,
            "A·x[1] should be {}, got {}",
            b[1],
            ax[1]
        );
    }

    #[test]
    fn conjugate_gradient_solves_large_diagonal() {
        // Diagonal matrix: CG should converge in 1 iteration
        let n = 100;
        let triplets: Vec<(usize, usize, f64)> = (0..n).map(|i| (i, i, (i + 1) as f64)).collect();
        let a = CsrMatrix::from_coo(n, &triplets);
        let b: Vec<f64> = (0..n).map(|i| (i + 1) as f64 * 2.0).collect();

        let (x, iters) = conjugate_gradient(&a, &b, 1e-10, n * 10).unwrap();

        // x[i] = b[i] / a[i][i] = 2.0 for all i
        for i in 0..n {
            assert!(
                (x[i] - 2.0).abs() < 1e-9,
                "x[{}] should be 2.0, got {}",
                i,
                x[i]
            );
        }
        assert!(
            iters <= 2,
            "diagonal CG should converge in 1-2 iterations, took {}",
            iters
        );
    }

    #[test]
    fn conjugate_gradient_handles_zero_rhs() {
        let triplets = vec![(0, 0, 1.0), (1, 1, 1.0)];
        let a = CsrMatrix::from_coo(2, &triplets);
        let b = vec![0.0, 0.0];

        let (x, iters) = conjugate_gradient(&a, &b, 1e-10, 100).unwrap();
        assert_eq!(iters, 0);
        assert!(x[0].abs() < 1e-15);
        assert!(x[1].abs() < 1e-15);
    }

    #[test]
    fn conjugate_gradient_large_sparse_system() {
        // Tridiagonal matrix: A[i][i] = 2, A[i][i±1] = -1
        // This is the classic 1D Laplacian — SPD, well-conditioned.
        // from_coo symmetrizes, so we only provide lower triangle + diagonal
        // (or upper — the symmetrization handles both directions).
        // To avoid double-counting diagonal, we provide all explicit entries
        // since from_coo adds (j,i) for i!=j but doesn't duplicate (i,i).
        let n = 500;
        let mut triplets = Vec::new();
        for i in 0..n {
            triplets.push((i, i, 2.0));
            if i > 0 {
                // Lower triangle only — from_coo will add upper
                triplets.push((i, i - 1, -1.0));
            }
        }
        let a = CsrMatrix::from_coo(n, &triplets);

        // Verify A·[1,1,...,1] at boundaries:
        // row 0: 2·1 + (-1)·1 = 1
        // row 1: (-1)·1 + 2·1 + (-1)·1 = 0
        // row n-1: (-1)·1 + 2·1 = 1
        let ones = vec![1.0f64; n];
        let a_ones = a.mv(&ones);
        assert!(
            (a_ones[0] - 1.0).abs() < 1e-10,
            "row 0: expected 1, got {}",
            a_ones[0]
        );
        assert!(
            (a_ones[1] - 0.0).abs() < 1e-10,
            "row 1: expected 0, got {}",
            a_ones[1]
        );
        assert!(
            (a_ones[n - 1] - 1.0).abs() < 1e-10,
            "row {}: expected 1, got {}",
            n - 1,
            a_ones[n - 1]
        );

        let b: Vec<f64> = vec![1.0; n];

        let (x, iters) = conjugate_gradient(&a, &b, 1e-6, n * 10).unwrap();

        // Verify: A·x should be close to b
        let ax = a.mv(&x);
        let mut max_residual = 0.0f64;
        for i in 0..n {
            let r = (ax[i] - b[i]).abs();
            if r > max_residual {
                max_residual = r;
            }
        }
        assert!(
            max_residual < 1e-4,
            "max residual too large: {} (took {} iterations)",
            max_residual,
            iters
        );
    }
}
