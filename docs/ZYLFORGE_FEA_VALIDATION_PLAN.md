# ZylForge FEA Validation Plan

**Created:** 2026-09-15, Tier 2 forensic start at HEAD `f9175d6`
**Purpose:** Define the reference problems and validation criteria required before any FEA analysis type can be declared VERIFIED for engineering use.

## Current Solver Inventory

| Solver | File | Element | Status |
|---|---|---|---|
| Linear static | `solver.rs:214` | Tet4 (4-node tetrahedron, constant strain) | 1 analytical test |
| Steady-state thermal | `solver.rs:572` | Tet4 (scalar conductivity) | 0 solver-level tests |
| Modal (subspace iteration) | `solver.rs:892` | Tet4 + consistent mass matrix | 0 solver-level tests |
| Topology optimization (SIMP) | `topopt.rs` | Uses linear static solver | 8 behavioral tests, 0 reference comparisons |

**NOT implemented:** transient thermal, dynamic (time-domain), nonlinear geometric, nonlinear material, contact, coupled thermal-structural.

---

## Validation Framework

For each analysis type, a reference problem is required with:
- **Geometry:** exact dimensions
- **Material:** named material with exact properties from the kernel's database
- **Loads/BCs:** exact values
- **Mesh:** specified density
- **Analytical/reference solution:** formula or published benchmark
- **Acceptance criterion:** maximum acceptable error (%)
- **Convergence study:** result at 2+ mesh densities showing convergence toward the analytical value

---

## 1. Linear Static — Reference Problems

### 1.1 Axial Bar Tension (ALREADY VERIFIED)

| Parameter | Value |
|---|---|
| Geometry | 100mm × 10mm × 10mm rectangular bar |
| Material | A36 steel (E=200 GPa, ν=0.26, σy=250 MPa) |
| Load | F = 10 kN axial tension at +X face |
| BC | Fixed at X=0 face |
| Mesh | 4×1×1 divisions |
| Analytical | σ = F/A = 100 MPa; δ = FL/(AE) = 5×10⁻⁵ m |
| Acceptance | Displacement < 5% error; stress < 15% error |
| Location | `solver.rs:1504` `simple_tension_matches_f_over_A` |
| Status | **VERIFIED** |

### 1.2 Cantilever Beam Tip Deflection (MISSING)

| Parameter | Value |
|---|---|
| Geometry | 200mm × 20mm × 10mm cantilever |
| Material | A36 steel |
| Load | P = 1 kN downward at free end (distributed over end face nodes) |
| BC | Fixed at X=0 |
| Mesh | 10×2×1, 20×4×2 (convergence study) |
| Analytical | δ = PL³/(3EI) where I = bh³/12 |
| Acceptance | Displacement error < 15% (Tet4 bending); stress error < 15% |
| Actual result (T2.1A) | **CANNOT VALIDATE bending.** Dense solver (4×1×1, 60 DOF): δ_fea=4.88e-5 m vs δ_analytical=8.0e-3 m → 99.39% error. The tested Tet4 discretization with inadequate through-thickness refinement produces an axial-dominated response instead of bending. Sparse CG (10×2×1, 198 DOF): `FEA_CG_BREAKDOWN`. The current Tet4 formulation/meshing strategy fails the benchmark at the tested practical resolution. The linear static solver CAN solve tension (verified by `simple_tension_matches_f_over_a`). |
| Status | **BLOCKED** — current Tet4 discretization fails the bending benchmark and the sparse solver encounters CG breakdown. Candidate remediation includes higher-order elements (e.g. Tet10), improved conditioning/preconditioning (ILU0/SSOR), alternative essential-BC enforcement (Lagrange multipliers), and/or refined through-thickness meshing. Final remediation architecture requires validation. |
| Notes | This is the standard FEA textbook benchmark. Topology optimization tests already use a cantilever geometry but only check convergence, not tip deflection. |

### 1.3 Thick-Walled Cylinder Pressure (MISSING)

| Parameter | Value |
|---|---|
| Geometry | Cylinder, ri=50mm, ro=100mm, L=50mm |
| Material | A36 steel |
| Load | Internal pressure p = 10 MPa |
| BC | Fixed at one axial end |
| Mesh | Structured radial×circumferential×axial |
| Analytical | Lamé equations: σr = p·ri²/(ro²-ri²)·(1-ro²/r²), σθ = p·ri²/(ro²-ri²)·(1+ro²/r²) |
| Acceptance | Hoop stress at inner surface < 5% error |

---

## 2. Steady-State Thermal — Reference Problems

### 2.1 1D Plane Wall Conduction (MISSING)

| Parameter | Value |
|---|---|
| Geometry | 100mm × 10mm × 10mm slab |
| Material | A36 steel (k = 51.9 W/m·K) |
| BC | T=100°C at X=0, T=20°C at X=100mm |
| Mesh | 10×1×1 |
| Analytical | T(x) = 100 − 800·x (°C, x in m), q'' = k·ΔT/L. Use the solver's own k value for the expected flux (A36 `standard_material` uses k=50 W/mK → q'' = **40,000 W/m²**; the 51.9 W/mK value in domain/materials.ts yields 41,520 W/m²). The test must use the kernel's material, not a hand-typed constant. |
| Acceptance | Temperature at midpoint < 1% error; heat flux < 2% error |
| Actual result (T2.1A) | **VERIFIED:** T_max=373.15 K (exact), T_mid=333.15 K (exact), q''=40,000 W/m² (exact, 0.00% error at both 10×1×1 and 20×2×2) |
| Status | **VERIFIED** — homogeneous 1D steady-state Dirichlet conduction benchmark. Overall thermal solver status remains **PARTIALLY VALIDATED** until convection (2.2) and composite-material (2.3) reference problems are tested. |

### 2.2 Convection Boundary (MISSING)

| Parameter | Value |
|---|---|
| Geometry | Same slab |
| Material | A36 steel |
| BC | T=100°C at X=0, convection h=100 W/m²K, T_amb=20°C at X=100mm |
| Analytical | q = (T_hot - T_amb)/(L/k + 1/h), T_cold = T_amb + q/h |
| Acceptance | Surface temperature < 2% error |

### 2.3 Composite Wall (MISSING)

| Parameter | Value |
|---|---|
| Geometry | Two-material slab (steel 50mm + aluminum 50mm) |
| BC | T=200°C at X=0, T=25°C at X=100mm |
| Analytical | Thermal resistance network: R = L₁/k₁ + L₂/k₂ |
| Acceptance | Interface temperature < 2% error |

---

## 3. Modal Analysis — Reference Problems

### 3.1 Fixed-Free Rod Longitudinal Vibration (MISSING)

| Parameter | Value |
|---|---|
| Geometry | 1000mm × 50mm × 50mm steel bar, fixed at X=0 |
| Material | A36 steel (E=200 GPa, ρ=7850 kg/m³) |
| Modes | First 5 |
| Analytical | ω_n = (2n−1)·π/(2L) · √(E/ρ), so **f_n = (2n−1)/(4L) · √(E/ρ)** for n = 1, 2, … |
| Analytical | ω_n = (2n−1)·π/(2L) · √(E/ρ), so **f_n = (2n−1)/(4L) · √(E/ρ)** for n = 1, 2, … |
| Acceptance | First mode < 5% error; first 3 modes < 10% error |
| Actual result (T2.1A) | **CANNOT VALIDATE:** solver fails with `FEA_CG_BREAKDOWN` for all meshes tested (3×1×1 through 20×2×2). CG solver in subspace iteration reports `p^T·A·p ≈ 0` — K is effectively singular in the subspace context. This is a real P1 engineering issue regardless of the mass-matrix finding below. |
| Mass-matrix forensic (T2.1A) | The coefficient `ρV/20` is **CORRECT** for physical tetrahedral volume V. For linear Tet4 shape functions: `∫(Ni·Nj) = V/20 · (1 + δ_ij)`, giving diagonal = `2·ρV/20 = ρV/10` and off-diagonal = `ρV/20`. Mass conservation verified: `1^T M 1 = ρV` for scalar, `3·ρV` for 3D elasticity (correct). The `tetra_volume()` function computes `|det J|/6` (physical volume), not raw `|det J|`. Therefore `ρV/20` and `ρ|det J|/120` are equivalent. NOT a bug. |
| Analytical values (documented) | f₁=1,261.89 Hz, f₂=3,785.66 Hz, f₃=6,309.43 Hz (for L=1.0 m, A36 steel) |
| Status | **BLOCKED** (CG breakdown in subspace iteration — real P1 issue; mass coefficient confirmed correct) |

### 3.2 Simply Supported Beam Bending (MISSING)

| Parameter | Value |
|---|---|
| Geometry | 500mm × 20mm × 10mm beam |
| Material | A36 steel |
| Modes | First 5 bending modes |
| Analytical | fn = (nπ)²/(2πL²) · √(EI/ρA) |
| Acceptance | First mode < 10% error |

---

## 4. Transient Thermal — Reference Problem (NOT IMPLEMENTED)

### 4.1 Lumped Capacitance (requires new solver)

| Parameter | Value |
|---|---|
| Geometry | Small steel cube (10mm side) |
| Material | A36 steel (ρ=7850, cp=486 J/kg·K, k=51.9) |
| BC | T_init=200°C, convection h=50, T_amb=25°C |
| Analytical | T(t) = T_amb + (T_init - T_amb)·exp(-hA/ρcV·t) |
| Bi check | Bi = hL/k < 0.1 required for lumped model validity |
| Acceptance | Temperature at t=10s < 5% error |

---

## 5. Nonlinear FEA — Reference Problems (NOT IMPLEMENTED)

### 5.1 Geometric Nonlinearity: Cantilever with Large Deflection (requires new solver)

| Parameter | Value |
|---|---|
| Geometry | 1000mm × 10mm × 10mm cantilever |
| Load | P = 50 N at tip (large deflection regime) |
| Analytical | Euler elastica or published FEA benchmark (NAFEMS) |
| Acceptance | Tip displacement within 10% of reference |

### 5.2 Material Nonlinearity: Elastoplastic Tension (requires new solver)

| Parameter | Value |
|---|---|
| Geometry | 100mm × 10mm × 10mm bar |
| Material | A36 steel with bilinear isotropic hardening (σy=250 MPa, Et=2 GPa) |
| Load | F ramped to cause plastic strain |
| Analytical | σ = σy + Et·εp in plastic regime |
| Acceptance | Force-displacement curve within 5% of analytical |

---

## 6. Contact — Reference Problem (NOT IMPLEMENTED)

### 6.1 Hertzian Contact (requires new solver)

| Parameter | Value |
|---|---|
| Geometry | Sphere on flat plate |
| Analytical | Hertz pressure distribution, contact radius a = (3FR/4E*)^(1/3) |
| Acceptance | Contact pressure peak < 10% error |

---

## Execution Priority

| Priority | Reference Problem | Solver Required | Effort |
|---|---|---|---|
| P1 | 1.2 Cantilever beam | Existing linear static | Small (test only) |
| P1 | 2.1 1D wall conduction | Existing thermal solver | Small (test only) |
| P1 | 3.1 Fixed-free rod | Existing modal solver | Small (test only) |
| P1 | 1.3 Thick cylinder | Existing linear static | Medium (mesh setup) |
| P2 | 2.2 Convection BC | Existing thermal solver | Small (test only) |
| P2 | 3.2 Simply supported beam | Existing modal solver | Small (test only) |
| P2 | 2.3 Composite wall | Existing thermal solver | Small (test only) |
| P3 | 4.1 Lumped capacitance | **New transient solver** | Large |
| P3 | 5.1 Large deflection | **New nonlinear solver** | Very large |
| P3 | 5.2 Elastoplastic | **New nonlinear solver** | Very large |
| P3 | 6.1 Hertzian contact | **New contact solver** | Very large |

The P1 reference problems require only new test functions — the solvers already exist. These should be the first implementation slice for FEA validation.
