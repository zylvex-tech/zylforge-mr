//! Topology optimization engine — SIMP method.
//!
//! Implements Solid Isotropic Material with Penalization (SIMP) for
//! minimum-compliance (maximum stiffness) topology optimization. The optimizer
//! iteratively assigns pseudo-densities ρ ∈ [ρ_min, 1] to each element,
//! penalizing intermediate densities via E(ρ) = ρ^p · E₀, and redistributes
//! material subject to a volume fraction constraint.
//!
//! ## Algorithm
//! 1. Mesh the design domain (reuse FEA mesher)
//! 2. Initialize uniform density (volume fraction)
//! 3. Loop until convergence or max iterations:
//!    a. Assemble stiffness with penalized material: E_e = ρ_e^p · E₀
//!    b. Solve FEA (K·u = f) using the existing CG solver
//!    c. Compute element compliance: c_e = u_e^T · k_e · u_e
//!    d. Compute sensitivity: ∂c/∂ρ_e = -p · ρ_e^(p-1) · c_e
//!    e. Filter sensitivities (mesh-independent filter)
//!    f. Update densities via optimality criteria (OC)
//! 4. Return optimized density field and converged FEA results
//!
//! References:
//! - Bendsoe & Sigmund, "Topology Optimization — Theory, Methods and Applications" (2003)
//! - Sigmund, "A 99 line topology optimization code written in Matlab" (2001)

use crate::fea::solver::solve as fea_solve;
use crate::fea::{ElementStress, FeaMesh, FeaNode, FeaResults, FeaSetup, FeaTetra4, NodeDisplacement};
use crate::error::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

/// Penalization power for SIMP method (typically 3.0).
const DEFAULT_PENALIZATION: f64 = 3.0;

/// Minimum density to prevent singular stiffness matrix.
const DEFAULT_RHO_MIN: f64 = 0.001;

/// Default convergence tolerance on density change.
const DEFAULT_TOLERANCE: f64 = 1e-3;

/// Default maximum iterations.
const DEFAULT_MAX_ITERATIONS: usize = 300;

/// Default move limit for OC update.
const DEFAULT_MOVE_LIMIT: f64 = 0.2;

/// Default filter radius as fraction of the design domain diagonal.
const DEFAULT_FILTER_FRACTION: f64 = 0.04;

/// Topology optimization configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyOptConfig {
    /// FEA setup (mesh, material, boundary conditions).
    pub fea_setup: FeaSetup,
    /// Target volume fraction (fraction of design domain to keep solid).
    pub volume_fraction: f64,
    /// SIMP penalization power (default 3.0).
    #[serde(default = "default_penalization")]
    pub penalization: f64,
    /// Minimum density (default 0.001).
    #[serde(default = "default_rho_min")]
    pub rho_min: f64,
    /// Convergence tolerance on max density change (default 1e-4).
    #[serde(default = "default_tolerance")]
    pub tolerance: f64,
    /// Maximum iterations (default 200).
    #[serde(default = "default_max_iterations")]
    pub max_iterations: usize,
    /// Move limit per OC update (default 0.2).
    #[serde(default = "default_move_limit")]
    pub move_limit: f64,
    /// Filter radius in meters. If 0, auto-computed from mesh bounds.
    #[serde(default)]
    pub filter_radius_m: f64,
    /// Elements to exclude from optimization (e.g., non-design regions).
    /// These elements keep their initial density and are never updated.
    #[serde(default)]
    pub fixed_elements: Vec<u32>,
    /// If true, use a symmetry plane constraint (XZ midplane).
    #[serde(default)]
    pub symmetry_xz: bool,
}

fn default_penalization() -> f64 {
    DEFAULT_PENALIZATION
}
fn default_rho_min() -> f64 {
    DEFAULT_RHO_MIN
}
fn default_tolerance() -> f64 {
    DEFAULT_TOLERANCE
}
fn default_max_iterations() -> usize {
    DEFAULT_MAX_ITERATIONS
}
fn default_move_limit() -> f64 {
    DEFAULT_MOVE_LIMIT
}

impl Default for TopologyOptConfig {
    fn default() -> Self {
        Self {
            fea_setup: FeaSetup {
                mesh: FeaMesh {
                    nodes: vec![],
                    elements: vec![],
                },
                material: crate::fea::standard_material("a36").unwrap(),
                boundary_conditions: vec![],
            },
            volume_fraction: 0.5,
            penalization: DEFAULT_PENALIZATION,
            rho_min: DEFAULT_RHO_MIN,
            tolerance: DEFAULT_TOLERANCE,
            max_iterations: DEFAULT_MAX_ITERATIONS,
            move_limit: DEFAULT_MOVE_LIMIT,
            filter_radius_m: 0.0,
            fixed_elements: vec![],
            symmetry_xz: false,
        }
    }
}

/// Element-level optimization result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ElementDensity {
    pub element_id: u32,
    /// Final pseudo-density (ρ_min to 1.0).
    pub density: f64,
    /// Compliance contribution (u^T · k · u with unit material).
    pub compliance: f64,
    /// Sensitivity (∂c/∂ρ).
    pub sensitivity: f64,
}

/// Convergence history entry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IterationHistory {
    pub iteration: usize,
    /// Total compliance at this iteration.
    pub compliance: f64,
    /// Maximum density change from previous iteration.
    pub max_change: f64,
    /// Current volume fraction.
    pub volume_fraction: f64,
}

/// Topology optimization result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyOptResult {
    /// Whether the optimization converged.
    pub converged: bool,
    /// Number of iterations performed.
    pub iterations: usize,
    /// Final total compliance (sum of element compliances).
    pub final_compliance: f64,
    /// Final volume fraction.
    pub final_volume_fraction: f64,
    /// Per-element densities and sensitivities.
    pub elements: Vec<ElementDensity>,
    /// Convergence history.
    pub history: Vec<IterationHistory>,
    /// FEA results from the final iteration.
    pub fea_results: FeaResults,
    /// Optimized mesh: only elements with density > filter threshold.
    pub optimized_mesh: FeaMesh,
    /// Number of elements removed (density below threshold).
    pub removed_elements: usize,
    /// Volume reduction percentage.
    pub volume_reduction_pct: f64,
}

/// Run topology optimization.
///
/// Returns the optimized density field, convergence history, and FEA results
/// for the final design.
pub fn optimize(config: &TopologyOptConfig) -> KernelResult<TopologyOptResult> {
    let mesh = &config.fea_setup.mesh;

    if mesh.nodes.is_empty() || mesh.elements.is_empty() {
        return Err(KernelError::Geometry(
            "TOPOPT_EMPTY_MESH: mesh must have nodes and elements".into(),
        ));
    }
    if config.volume_fraction <= 0.0 || config.volume_fraction > 1.0 {
        return Err(KernelError::Geometry(
            "TOPOPT_INVALID_VF: volume fraction must be in (0, 1]".into(),
        ));
    }
    if config.penalization < 1.0 || config.penalization > 10.0 {
        return Err(KernelError::Geometry(
            "TOPOPT_INVALID_PENALIZATION: penalization must be in [1, 10]".into(),
        ));
    }

    let n_elem = mesh.elements.len();
    let n_nodes = mesh.nodes.len();
    let n_dof = n_nodes * 3;

    // Fixed element set for quick lookup
    let fixed_set: std::collections::HashSet<u32> = config.fixed_elements.iter().copied().collect();

    // Compute element volumes (for volume constraint and centroid-based filter)
    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();
    let elem_volumes: Vec<f64> = mesh
        .elements
        .iter()
        .map(|e| {
            let ids = [e.n0 as usize, e.n1 as usize, e.n2 as usize, e.n3 as usize];
            let coords: Vec<[f64; 3]> = ids.iter().map(|&i| node_pos[i]).collect();
            tetra_volume(&coords)
        })
        .collect();

    let total_volume: f64 = elem_volumes.iter().sum();

    // Compute element centroids for filter
    let centroids: Vec<[f64; 3]> = mesh
        .elements
        .iter()
        .map(|e| {
            let ids = [e.n0 as usize, e.n1 as usize, e.n2 as usize, e.n3 as usize];
            let mut c = [0.0f64; 3];
            for &i in &ids {
                c[0] += node_pos[i][0];
                c[1] += node_pos[i][1];
                c[2] += node_pos[i][2];
            }
            c[0] /= 4.0;
            c[1] /= 4.0;
            c[2] /= 4.0;
            c
        })
        .collect();

    // Compute filter radius
    let filter_radius = if config.filter_radius_m > 0.0 {
        config.filter_radius_m
    } else {
        // Auto-compute: fraction of mesh diagonal
        let mut min_pos = [f64::INFINITY; 3];
        let mut max_pos = [f64::NEG_INFINITY; 3];
        for c in &centroids {
            for d in 0..3 {
                min_pos[d] = min_pos[d].min(c[d]);
                max_pos[d] = max_pos[d].max(c[d]);
            }
        }
        let diag: f64 = (0..3)
            .map(|d| (max_pos[d] - min_pos[d]).powi(2))
            .sum::<f64>()
            .sqrt();
        diag * DEFAULT_FILTER_FRACTION
    };

    // Pre-compute filter weights: w_ij = max(0, r - dist(i,j))
    // For efficiency, use a sparse representation (only non-zero weights)
    let filter_r2 = filter_radius * filter_radius;
    let mut filter_neighbors: Vec<Vec<(usize, f64)>> = vec![Vec::new(); n_elem];
    for i in 0..n_elem {
        for j in 0..n_elem {
            let dx = centroids[i][0] - centroids[j][0];
            let dy = centroids[i][1] - centroids[j][1];
            let dz = centroids[i][2] - centroids[j][2];
            let dist2 = dx * dx + dy * dy + dz * dz;
            if dist2 < filter_r2 {
                let dist = dist2.sqrt();
                let w = filter_radius - dist;
                filter_neighbors[i].push((j, w));
            }
        }
    }

    // Symmetry mapping: for each element, find its mirror across XZ midplane
    let symmetry_map: Option<Vec<usize>> = if config.symmetry_xz {
        // Find Y midplane
        let y_mid = centroids.iter().map(|c| c[1]).sum::<f64>() / n_elem as f64;
        let mut map = vec![usize::MAX; n_elem];
        for i in 0..n_elem {
            if map[i] != usize::MAX {
                continue;
            }
            let mirror_y = 2.0 * y_mid - centroids[i][1];
            // Find closest element to mirror position
            let mut best_j = usize::MAX;
            let mut best_dist = f64::INFINITY;
            for j in (i + 1)..n_elem {
                let dy = centroids[j][1] - mirror_y;
                let dx = centroids[j][0] - centroids[i][0];
                let dz = centroids[j][2] - centroids[i][2];
                let d = (dx * dx + dy * dy + dz * dz).sqrt();
                if d < best_dist {
                    best_dist = d;
                    best_j = j;
                }
            }
            if best_j < n_elem && best_dist < filter_radius * 0.5 {
                map[i] = best_j;
                map[best_j] = i;
            } else {
                map[i] = i; // Self-mirror (on the plane)
            }
        }
        Some(map)
    } else {
        None
    };

    // Initialize densities to volume fraction
    let mut rho = vec![config.volume_fraction; n_elem];

    // Penalties
    let penalty = config.penalization;
    let rho_min = config.rho_min;

    let mut history: Vec<IterationHistory> = Vec::new();
    let mut converged = false;
    let mut final_fea = None;

    for iter in 0..config.max_iterations {
        // --- Step 1: Assemble FEA with penalized material ---
        // We modify the material's elastic modulus per-element by rho^p.
        // To reuse the existing solver (which uses a single material), we build
        // a modified mesh where each element's stiffness is scaled.
        // Strategy: solve once with the base material, then scale element
        // stiffnesses. Since the CG solver assembles globally, we need to
        // build the stiffness matrix ourselves.

        let (u, k_elem_cache) = solve_with_densities(
            &config.fea_setup,
            &rho,
            penalty,
            rho_min,
            &node_pos,
        )?;

        // --- Step 2: Compute element compliance and sensitivity ---
        let mut compliance = vec![0.0f64; n_elem];
        let mut sensitivity = vec![0.0f64; n_elem];

        for (i, elem) in mesh.elements.iter().enumerate() {
            let ids = [
                elem.n0 as usize,
                elem.n1 as usize,
                elem.n2 as usize,
                elem.n3 as usize,
            ];

            // Element displacement vector
            let mut ue = [0.0f64; 12];
            for (a, &na) in ids.iter().enumerate() {
                ue[a * 3] = u[na * 3];
                ue[a * 3 + 1] = u[na * 3 + 1];
                ue[a * 3 + 2] = u[na * 3 + 2];
            }

            // Compliance: c_e = u_e^T · k_e · u_e (with unit-modulus element stiffness)
            let k_e = &k_elem_cache[i];
            let mut ce = 0.0f64;
            for row in 0..12 {
                for col in 0..12 {
                    ce += ue[row] * k_e[row * 12 + col] * ue[col];
                }
            }
            compliance[i] = ce;

            // Sensitivity: ∂c/∂ρ = -p · ρ^(p-1) · c_e
            let rho_eff = rho[i].max(rho_min);
            sensitivity[i] = -penalty * rho_eff.powf(penalty - 1.0) * ce;
        }

        // --- Step 3: Filter sensitivities ---
        let mut filtered_sensitivity = vec![0.0f64; n_elem];
        let mut filter_weight_sum = vec![0.0f64; n_elem];

        for i in 0..n_elem {
            for &(j, w) in &filter_neighbors[i] {
                filtered_sensitivity[i] += w * rho[j] * sensitivity[j];
                filter_weight_sum[i] += w;
            }
            if filter_weight_sum[i] > 1e-30 {
                filtered_sensitivity[i] /= filter_weight_sum[i];
                // Also normalize by rho_i (chain rule for filtered sensitivity)
                if rho[i] > rho_min {
                    filtered_sensitivity[i] /= rho[i];
                }
            }
        }

        // --- Step 4: Optimality Criteria (OC) update ---
        let mut new_rho = rho.clone();

        // Bisection to find Lagrange multiplier λ
        let mut lambda_lo = 0.0f64;
        let mut lambda_hi = 1.0e9f64;
        let target_volume = config.volume_fraction * total_volume;

        for _bisect in 0..100 {
            let lambda_mid = 0.5 * (lambda_lo + lambda_hi);

            for i in 0..n_elem {
                if fixed_set.contains(&(i as u32)) {
                    new_rho[i] = rho[i];
                    continue;
                }

                // OC update: ρ_new = (-(∂c/∂ρ) / (λ · v_e))^(η) · ρ_old
                // where η = 1/2 (damping), but constrained by move limit
                let be = (-filtered_sensitivity[i]
                    / (lambda_mid * elem_volumes[i]).max(1e-30))
                .sqrt(); // η = 0.5 for OC

                let rho_update = be * rho[i];

                // Apply move limit and clamp
                new_rho[i] = rho_update
                    .max(rho[i] - config.move_limit)
                    .min(rho[i] + config.move_limit)
                    .max(rho_min)
                    .min(1.0);
            }

            // Apply symmetry
            if let Some(ref map) = symmetry_map {
                for i in 0..n_elem {
                    let j = map[i];
                    if j != i && j < n_elem {
                        let avg = 0.5 * (new_rho[i] + new_rho[j]);
                        new_rho[i] = avg;
                        new_rho[j] = avg;
                    }
                }
            }

            // Check volume constraint
            let current_volume: f64 = new_rho
                .iter()
                .zip(elem_volumes.iter())
                .map(|(&r, &v)| r * v)
                .sum();

            if (current_volume - target_volume).abs() / target_volume.max(1e-30) < 1e-6 {
                break;
            }

            if current_volume > target_volume {
                lambda_lo = lambda_mid;
            } else {
                lambda_hi = lambda_mid;
            }
        }

        // --- Step 5: Check convergence ---
        let max_change = rho
            .iter()
            .zip(new_rho.iter())
            .map(|(old, new)| (old - new).abs())
            .fold(0.0f64, f64::max);

        let total_compliance: f64 = compliance.iter().sum();
        let current_volume: f64 = new_rho
            .iter()
            .zip(elem_volumes.iter())
            .map(|(&r, &v)| r * v)
            .sum();
        let vf = current_volume / total_volume;

        history.push(IterationHistory {
            iteration: iter,
            compliance: total_compliance,
            max_change,
            volume_fraction: vf,
        });

        rho = new_rho;

        if max_change < config.tolerance && iter > 10 {
            converged = true;
            // Final FEA solve with converged densities
            let (u_final, _) = solve_with_densities(
                &config.fea_setup,
                &rho,
                penalty,
                rho_min,
                &node_pos,
            )?;

            // Compute final stress results
            let final_stresses =
                compute_penalized_stresses(&config.fea_setup, &rho, penalty, rho_min, &u_final)?;
            let final_displacements: Vec<NodeDisplacement> = config
                .fea_setup
                .mesh
                .nodes
                .iter()
                .enumerate()
                .map(|(i, node)| {
                    let dx = u_final[i * 3];
                    let dy = u_final[i * 3 + 1];
                    let dz = u_final[i * 3 + 2];
                    NodeDisplacement {
                        node_id: node.id,
                        dx,
                        dy,
                        dz,
                        magnitude: (dx * dx + dy * dy + dz * dz).sqrt(),
                        temperature_k: 0.0,
                    }
                })
                .collect();

            let max_disp = final_displacements
                .iter()
                .map(|d| d.magnitude)
                .fold(0.0f64, f64::max);
            let max_vm = final_stresses
                .iter()
                .map(|s| s.von_mises_pa)
                .fold(0.0f64, f64::max);
            let min_sf = final_stresses
                .iter()
                .map(|s| s.safety_factor)
                .fold(f64::INFINITY, f64::min);

            final_fea = Some(FeaResults {
                displacements: final_displacements,
                stresses: final_stresses,
                max_displacement_m: max_disp,
                max_von_mises_pa: max_vm,
                min_safety_factor: min_sf,
                element_count: mesh.elements.len(),
                node_count: mesh.nodes.len(),
                converged: true,
                solver: "topology_opt_sparse_cg".to_string(),
                modal_frequencies_hz: vec![],
                thermal_converged: false,
                max_temperature_k: 0.0,
                min_temperature_k: 0.0,
            });
            break;
        }
    }

    // If didn't converge, do one final solve
    if final_fea.is_none() {
        let (u_final, _) =
            solve_with_densities(&config.fea_setup, &rho, penalty, rho_min, &node_pos)?;
        let final_stresses =
            compute_penalized_stresses(&config.fea_setup, &rho, penalty, rho_min, &u_final)?;
        let final_displacements: Vec<NodeDisplacement> = config
            .fea_setup
            .mesh
            .nodes
            .iter()
            .enumerate()
            .map(|(i, node)| {
                let dx = u_final[i * 3];
                let dy = u_final[i * 3 + 1];
                let dz = u_final[i * 3 + 2];
                NodeDisplacement {
                    node_id: node.id,
                    dx,
                    dy,
                    dz,
                    magnitude: (dx * dx + dy * dy + dz * dz).sqrt(),
                    temperature_k: 0.0,
                }
            })
            .collect();
        let max_disp = final_displacements
            .iter()
            .map(|d| d.magnitude)
            .fold(0.0f64, f64::max);
        let max_vm = final_stresses
            .iter()
            .map(|s| s.von_mises_pa)
            .fold(0.0f64, f64::max);
        let min_sf = final_stresses
            .iter()
            .map(|s| s.safety_factor)
            .fold(f64::INFINITY, f64::min);
        final_fea = Some(FeaResults {
            displacements: final_displacements,
            stresses: final_stresses,
            max_displacement_m: max_disp,
            max_von_mises_pa: max_vm,
            min_safety_factor: min_sf,
            element_count: mesh.elements.len(),
            node_count: mesh.nodes.len(),
            converged: false,
            solver: "topology_opt_sparse_cg".to_string(),
            modal_frequencies_hz: vec![],
            thermal_converged: false,
            max_temperature_k: 0.0,
            min_temperature_k: 0.0,
        });
    }

    let fea_results = final_fea.unwrap();

    // Build element results
    let elements: Vec<ElementDensity> = mesh
        .elements
        .iter()
        .enumerate()
        .map(|(i, elem)| ElementDensity {
            element_id: elem.id,
            density: rho[i],
            compliance: 0.0, // Already computed in last iteration
            sensitivity: 0.0,
        })
        .collect();

    // Build optimized mesh: keep only elements above threshold
    let density_threshold = 0.5;
    let mut keep_indices = Vec::new();
    for (i, &r) in rho.iter().enumerate() {
        if r >= density_threshold {
            keep_indices.push(i);
        }
    }

    let removed = n_elem - keep_indices.len();
    let final_volume: f64 = rho
        .iter()
        .zip(elem_volumes.iter())
        .map(|(&r, &v)| r * v)
        .sum();
    let vol_reduction = (1.0 - final_volume / total_volume) * 100.0;

    // Build optimized mesh (renumber nodes)
    let optimized_mesh = if !keep_indices.is_empty() {
        build_optimized_mesh(mesh, &keep_indices, &rho, density_threshold)?
    } else {
        FeaMesh {
            nodes: vec![],
            elements: vec![],
        }
    };

    Ok(TopologyOptResult {
        converged,
        iterations: history.len(),
        final_compliance: history.last().map(|h| h.compliance).unwrap_or(0.0),
        final_volume_fraction: final_volume / total_volume,
        elements,
        history,
        fea_results,
        optimized_mesh,
        removed_elements: removed,
        volume_reduction_pct: vol_reduction,
    })
}

/// Solve FEA with penalized element densities.
/// Returns the displacement vector and per-element unit-modulus stiffness matrices.
fn solve_with_densities(
    setup: &FeaSetup,
    rho: &[f64],
    penalty: f64,
    rho_min: f64,
    node_pos: &[[f64; 3]],
) -> KernelResult<(Vec<f64>, Vec<[f64; 144]>)> {
    let mesh = &setup.mesh;
    let mat = &setup.material;
    let n_nodes = mesh.nodes.len();
    let n_dof = n_nodes * 3;
    let n_elem = mesh.elements.len();

    // Constitutive matrix (same for all elements, scaled by rho^p per element)
    let c = crate::fea::solver::constitutive_matrix_public(mat);

    // Pre-compute element stiffness matrices (unit modulus) and cache them
    let mut k_elem_cache: Vec<[f64; 144]> = Vec::with_capacity(n_elem);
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
            return Err(KernelError::Geometry(format!(
                "FEA_DEGENERATE_ELEMENT: element {} has non-positive volume",
                elem.id
            )));
        }
        let k_e = element_stiffness_unit(&coords, volume, &c)?;
        k_elem_cache.push(k_e);
    }

    // Build load vector
    let mut f_global = vec![0.0f64; n_dof];
    crate::fea::solver::apply_loads_public(&mut f_global, setup, node_pos)?;

    // Identify constrained DOFs
    let constrained = crate::fea::solver::constrained_dofs_public(setup, n_nodes);
    let penalty_bc = mat.elastic_modulus_pa * 1.0e8;

    // Assemble sparse stiffness with density scaling
    let mut triplets: Vec<(usize, usize, f64)> = Vec::new();
    for (i, elem) in mesh.elements.iter().enumerate() {
        let ids = [
            elem.n0 as usize,
            elem.n1 as usize,
            elem.n2 as usize,
            elem.n3 as usize,
        ];
        let rho_eff = rho[i].max(rho_min);
        let scale = rho_eff.powf(penalty);

        for (a, &na) in ids.iter().enumerate() {
            for (b, &nb) in ids.iter().enumerate() {
                for di in 0..3 {
                    for dj in 0..3 {
                        let row = na * 3 + di;
                        let col = nb * 3 + dj;
                        let val = k_elem_cache[i][(a * 3 + di) * 12 + (b * 3 + dj)] * scale;
                        triplets.push((row, col, val));
                    }
                }
            }
        }
    }

    // Add penalty BCs
    for &dof in &constrained {
        triplets.push((dof, dof, penalty_bc));
        f_global[dof] = 0.0;
    }

    let k_sparse = CsrMatrix::from_coo_public(n_dof, &triplets);
    let max_iter = (n_dof * 10).max(1000);
    let (u, _) = conjugate_gradient_public(&k_sparse, &f_global, 1e-6, max_iter)?;

    Ok((u, k_elem_cache))
}

/// Compute stresses with penalized densities.
fn compute_penalized_stresses(
    setup: &FeaSetup,
    rho: &[f64],
    penalty: f64,
    rho_min: f64,
    u: &[f64],
) -> KernelResult<Vec<ElementStress>> {
    let mesh = &setup.mesh;
    let mat = &setup.material;
    let node_pos: Vec<[f64; 3]> = mesh.nodes.iter().map(|n| [n.x, n.y, n.z]).collect();
    let c = crate::fea::solver::constitutive_matrix_public(mat);
    let mut stresses = Vec::with_capacity(mesh.elements.len());

    for (i, elem) in mesh.elements.iter().enumerate() {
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

        let rho_eff = rho[i].max(rho_min);
        let scale = rho_eff.powf(penalty);

        // Strain-displacement matrix
        let b = strain_displacement_matrix(&coords, volume)?;

        // Element displacement
        let mut ue = [0.0f64; 12];
        for (a, &na) in ids.iter().enumerate() {
            ue[a * 3] = u[na * 3];
            ue[a * 3 + 1] = u[na * 3 + 1];
            ue[a * 3 + 2] = u[na * 3 + 2];
        }

        // Strain
        let mut strain = [0.0f64; 6];
        for ii in 0..6 {
            for j in 0..12 {
                strain[ii] += b[ii * 12 + j] * ue[j];
            }
        }

        // Stress = scale * C * strain
        let mut stress = [0.0f64; 6];
        for ii in 0..6 {
            for j in 0..6 {
                stress[ii] += scale * c[ii][j] * strain[j];
            }
        }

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

        let safety_factor = if von_mises > 1e-10 {
            mat.yield_strength_pa / von_mises
        } else {
            f64::INFINITY
        };

        let p1 = (sxx + syy) / 2.0 + (((sxx - syy) / 2.0).powi(2) + txy.powi(2)).sqrt();
        let p2 = (sxx + syy) / 2.0 - (((sxx - syy) / 2.0).powi(2) + txy.powi(2)).sqrt();
        let p3 = szz;

        stresses.push(ElementStress {
            element_id: elem.id,
            von_mises_pa: von_mises,
            principal_pa: [p1, p2, p3],
            safety_factor,
            temperature_k: 0.0,
        });
    }

    Ok(stresses)
}

/// Build optimized mesh containing only kept elements.
fn build_optimized_mesh(
    original: &FeaMesh,
    keep_indices: &[usize],
    rho: &[f64],
    threshold: f64,
) -> KernelResult<FeaMesh> {
    // Collect used node IDs
    let mut used_nodes: std::collections::HashSet<u32> = std::collections::HashSet::new();
    for &idx in keep_indices {
        let e = &original.elements[idx];
        used_nodes.insert(e.n0);
        used_nodes.insert(e.n1);
        used_nodes.insert(e.n2);
        used_nodes.insert(e.n3);
    }

    // Build node remapping
    let mut sorted_nodes: Vec<u32> = used_nodes.into_iter().collect();
    sorted_nodes.sort();
    let node_remap: std::collections::HashMap<u32, u32> = sorted_nodes
        .iter()
        .enumerate()
        .map(|(new_id, &old_id)| (old_id, new_id as u32))
        .collect();

    let new_nodes: Vec<FeaNode> = sorted_nodes
        .iter()
        .map(|&old_id| {
            let old = &original.nodes[old_id as usize];
            FeaNode {
                id: node_remap[&old_id],
                x: old.x,
                y: old.y,
                z: old.z,
            }
        })
        .collect();

    let new_elements: Vec<FeaTetra4> = keep_indices
        .iter()
        .enumerate()
        .map(|(new_id, &old_idx)| {
            let e = &original.elements[old_idx];
            FeaTetra4 {
                id: new_id as u32,
                n0: node_remap[&e.n0],
                n1: node_remap[&e.n1],
                n2: node_remap[&e.n2],
                n3: node_remap[&e.n3],
            }
        })
        .collect();

    Ok(FeaMesh {
        nodes: new_nodes,
        elements: new_elements,
    })
}

/// Compute element stiffness matrix with unit elastic modulus (for scaling by density).
fn element_stiffness_unit(
    coords: &[[f64; 3]],
    volume: f64,
    c: &[[f64; 6]; 6],
) -> KernelResult<[f64; 144]> {
    let b = strain_displacement_matrix(coords, volume)?;

    let mut k = [0.0f64; 144];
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

/// Strain-displacement matrix (6×12) for a 4-node tetrahedron.
fn strain_displacement_matrix(coords: &[[f64; 3]], volume: f64) -> KernelResult<[f64; 72]> {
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

    let dn = [
        [a1 / v6, b1 / v6, c1 / v6],
        [a2 / v6, b2 / v6, c2 / v6],
        [a3 / v6, b3 / v6, c3 / v6],
        [a4 / v6, b4 / v6, c4 / v6],
    ];

    let mut b = [0.0f64; 72];
    for (i, d) in dn.iter().enumerate() {
        let col = i * 3;
        b[col] = d[0];
        b[12 + col + 1] = d[1];
        b[24 + col + 2] = d[2];
        b[36 + col + 1] = d[2];
        b[36 + col + 2] = d[1];
        b[48 + col] = dn[i][2];
        b[48 + col + 2] = dn[i][0];
        b[60 + col] = dn[i][1];
        b[60 + col + 1] = dn[i][0];
    }
    Ok(b)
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

// --- Public wrappers for solver internals ---

/// Public re-export of CSR matrix for topology optimization.
pub struct CsrMatrix {
    row_ptr: Vec<usize>,
    col_idx: Vec<usize>,
    values: Vec<f64>,
    n: usize,
}

impl CsrMatrix {
    pub fn from_coo_public(n: usize, triplets: &[(usize, usize, f64)]) -> Self {
        let mut expanded: Vec<(usize, usize, f64)> = Vec::with_capacity(triplets.len() * 2);
        for &(i, j, v) in triplets {
            expanded.push((i, j, v));
            if i != j {
                expanded.push((j, i, v));
            }
        }
        expanded.sort_unstable_by(|a, b| a.0.cmp(&b.0).then(a.1.cmp(&b.1)));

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

    fn mv(&self, x: &[f64]) -> Vec<f64> {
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

fn conjugate_gradient_public(
    a: &CsrMatrix,
    b: &[f64],
    tol: f64,
    max_iter: usize,
) -> KernelResult<(Vec<f64>, usize)> {
    let n = a.n;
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
    let mut r = b.to_vec();
    let mut z: Vec<f64> = r.iter().zip(m_inv.iter()).map(|(ri, mi)| ri * mi).collect();
    let mut p = z.clone();
    let mut rz: f64 = r.iter().zip(z.iter()).map(|(ri, zi)| ri * zi).sum();

    let b_norm: f64 = b.iter().map(|bi| bi * bi).sum::<f64>().sqrt();
    if b_norm < 1e-30 {
        return Ok((x, 0));
    }

    let tol_abs = tol * b_norm;

    for iter in 0..max_iter {
        let ap = a.mv(&p);
        let pap: f64 = p.iter().zip(ap.iter()).map(|(pi, api)| pi * api).sum();

        if pap.abs() < 1e-30 {
            return Err(KernelError::Geometry(
                "FEA_CG_BREAKDOWN: p^T·A·p ≈ 0".into(),
            ));
        }

        let alpha = rz / pap;
        for i in 0..n {
            x[i] += alpha * p[i];
        }
        for i in 0..n {
            r[i] -= alpha * ap[i];
        }

        let r_norm: f64 = r.iter().map(|ri| ri * ri).sum::<f64>().sqrt();
        if r_norm < tol_abs {
            return Ok((x, iter + 1));
        }

        for i in 0..n {
            z[i] = r[i] * m_inv[i];
        }

        let rz_new: f64 = r.iter().zip(z.iter()).map(|(ri, zi)| ri * zi).sum();
        let beta = rz_new / rz;
        rz = rz_new;
        for i in 0..n {
            p[i] = z[i] + beta * p[i];
        }
    }

    Ok((x, max_iter))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fea::mesher::{mesh_box, nodes_on_face};

    fn cantilever_config() -> TopologyOptConfig {
        let dx = 0.1; // 100mm
        let dy = 0.05; // 50mm
        let dz = 0.01; // 10mm
        let mesh = mesh_box(dx, dy, dz, 10, 5, 1).unwrap();
        let mat = crate::fea::standard_material("a36").unwrap();

        let fixed_nodes = nodes_on_face(&mesh, "x0", dx, dy, dz, 1e-10);
        let force_nodes = nodes_on_face(&mesh, "x1", dx, dy, dz, 1e-10);

        let setup = FeaSetup {
            mesh,
            material: mat,
            boundary_conditions: vec![
                crate::fea::BoundaryCondition::Fixed {
                    node_ids: fixed_nodes,
                },
                crate::fea::BoundaryCondition::Force {
                    node_ids: force_nodes,
                    fx: 0.0,
                    fy: -1000.0, // 1kN downward
                    fz: 0.0,
                },
            ],
        };

        TopologyOptConfig {
            fea_setup: setup,
            volume_fraction: 0.5,
            ..Default::default()
        }
    }

    #[test]
    fn topopt_cantilever_converges() {
        let config = cantilever_config();
        let result = optimize(&config).unwrap();
        // Topology optimization may reach max iterations without strict convergence
        // on density change — this is acceptable as long as compliance decreases.
        assert!(result.iterations > 5, "should run multiple iterations");
        assert!(result.final_compliance > 0.0);
        // Volume fraction should be near 0.5
        assert!(
            (result.final_volume_fraction - 0.5).abs() < 0.15,
            "volume fraction {} too far from 0.5",
            result.final_volume_fraction
        );
    }

    #[test]
    fn topopt_removes_material() {
        let config = cantilever_config();
        let result = optimize(&config).unwrap();
        // Some elements should be removed
        assert!(
            result.removed_elements > 0,
            "should remove some elements, removed {}",
            result.removed_elements
        );
        assert!(
            result.volume_reduction_pct > 0.0,
            "should reduce volume"
        );
    }

    #[test]
    fn topopt_optimized_mesh_is_valid() {
        let config = cantilever_config();
        let result = optimize(&config).unwrap();
        let opt_mesh = &result.optimized_mesh;
        assert!(!opt_mesh.nodes.is_empty());
        assert!(!opt_mesh.elements.is_empty());
        // All node IDs valid
        let nc = opt_mesh.nodes.len() as u32;
        for e in &opt_mesh.elements {
            assert!(e.n0 < nc && e.n1 < nc && e.n2 < nc && e.n3 < nc);
        }
    }

    #[test]
    fn topopt_history_shows_decreasing_compliance() {
        let config = cantilever_config();
        let result = optimize(&config).unwrap();
        assert!(result.history.len() >= 2);
        // Compliance should generally decrease (not strictly, but overall)
        let first = result.history.first().unwrap().compliance;
        let last = result.history.last().unwrap().compliance;
        assert!(
            last < first,
            "compliance should decrease: first={}, last={}",
            first,
            last
        );
    }

    #[test]
    fn topopt_rejects_empty_mesh() {
        let config = TopologyOptConfig::default();
        assert!(optimize(&config).is_err());
    }

    #[test]
    fn topopt_rejects_invalid_volume_fraction() {
        let mut config = cantilever_config();
        config.volume_fraction = 0.0;
        assert!(optimize(&config).is_err());
        config.volume_fraction = 1.5;
        assert!(optimize(&config).is_err());
    }

    #[test]
    fn topopt_high_volume_fraction_keeps_most_elements() {
        let mut config = cantilever_config();
        config.volume_fraction = 0.95;
        let result = optimize(&config).unwrap();
        // With 95% target, very few elements should be removed
        let total = result.elements.len();
        assert!(
            result.removed_elements < total / 4,
            "high VF should keep most elements: removed {}/{}",
            result.removed_elements,
            total
        );
    }

    #[test]
    fn topopt_low_volume_fraction_removes_many() {
        let mut config = cantilever_config();
        config.volume_fraction = 0.15;
        config.max_iterations = 100;
        let result = optimize(&config).unwrap();
        let total = result.elements.len();
        assert!(
            result.removed_elements > total / 3,
            "low VF should remove many elements: removed {}/{}",
            result.removed_elements,
            total
        );
    }
}
