# Finite Element Analysis (FEA)

ZylForge includes a built-in linear elastic FEA solver for basic structural
analysis of loaded geometry.

## What FEA Can Do

- **Linear elastic analysis** — stress, displacement, and safety factor computation
- **4-node tetrahedral elements** — linear tetrahedral mesh from box geometry
- **5 material models** — A36 Steel, 6061-T6 Aluminum, 7075-T6 Aluminum, 304 Stainless, Ti-6Al-4V
- **Boundary conditions** — fixed supports and applied forces
- **Von Mises stress** — from full 6-component stress tensor
- **Safety factor** — yield strength / von Mises stress per element

## Current Limitations

- **Box geometry only** — the structured tetrahedral mesher supports rectangular prisms
- **Dense solver** — O(n³) memory and time; practical limit ~1000 DOF
- **No sparse matrix** — production FEA requires a sparse solver for larger models
- **No convergence testing** — the `converged` flag is hardcoded to `true`
- **No nonlinear analysis** — linear elastic only
- **No thermal analysis** — structural only

## How to Run FEA

1. Load or create a box-shaped geometry
2. Navigate to **Engineering → Analysis**
3. Select geometry type (box)
4. Set dimensions (mm)
5. Select material
6. Apply force (N) in the X direction
7. Click **Generate Mesh** → **Run FEA**

## Results

| Result | Description |
|---|---|
| Max Displacement | Maximum nodal displacement (m) |
| Max Von Mises | Maximum von Mises stress (Pa) |
| Min Safety Factor | Minimum safety factor across all elements |
| Element Count | Number of tetrahedral elements |
| Converged | Whether the solver converged (currently always true) |

## Material Properties

| Material | E (GPa) | ν | Yield (MPa) |
|---|---|---|---|
| A36 Steel | 200 | 0.26 | 250 |
| 6061-T6 Aluminum | 68.9 | 0.33 | 276 |
| 7075-T6 Aluminum | 71.7 | 0.33 | 503 |
| 304 Stainless | 193 | 0.29 | 215 |
| Ti-6Al-4V | 113.8 | 0.34 | 880 |

## API

```
fea_supported_check(geometry_type) → support status
fea_mesh_generate(geometry_type, dimensions) → mesh data
fea_run_analysis(material_id, mesh, boundary_conditions) → results
```
