# GEOMETRY DOMAIN MODEL

**Status:** CURRENT — derives from cadrum 0.8.16 / OCCT 8.0.0 behavior verified on 2026-08-15
**Scope:** The ZylForge-owned geometry domain abstraction that isolates the cadrum/OCCT kernel. Defines canonical units, the validity model, error mapping, threading constraints, and robustness boundaries the adapter must honor.

---

## 1. Layering (Mandatory)

```
ZylForge domain contracts  (GeometryDocument, GeometryBody, GeometryTopology,
                            GeometryProperties, GeometryValidation, GeometryError)
        │
ZylForge geometry adapter  (occt_backend.rs — the ONLY place cadrum appears)
        │
cadrum 0.8.16  (MIT)  ──►  OCCT 8.0.0  (LGPL-2.1, statically linked)
```

- `cadrum::Solid` (and any cadrum type) MUST NOT appear outside the adapter. ZylForge domain types are the contract surface; the adapter is the single translation point.
- This is the same layering already established in `GEOMETRY_KERNEL_DECISION.md` §5 and the P0 implementation plan; this document adds the semantic rules the domain types must encode.

---

## 2. Canonical Units: millimetres

**Empirically established (spike, box in SI_METRE units):** OCCT's STEP reader normalizes the file's length units to **millimetres** internally; `cadrum`'s API always reports millimetres.

- Canonical length unit: **mm**.
- Canonical derived units: **mm³** (volume), **mm²** (area), **mm** (linear dims, bbox, center).
- Model rule: every domain property is recorded as `{ value, unit, conversion_source }`. `conversion_source` states where the value came from (e.g. `kernel:mm-normalized` or `closed_form:fixture`), satisfying the provenance directive.
- STEP files in other units are normalized by the kernel at read time; the adapter does not re-implement unit conversion.
- `UNVERIFIED` item: no tolerance/epsilon value is enforced by cadrum on read; the adapter must define and apply its own comparison epsilon for tests (see `GEOMETRY_TEST_FIXTURES.md` §6).

---

## 3. Domain Types (contract)

| Domain type | Role | Key data (canonical units) |
|---|---|---|
| `GeometryDocument` | A STEP/BRep file's parsed content | body list, source file, parse status |
| `GeometryBody` | One solid/compound | `volume_mm3`, `area_mm2`, `center_mm`, `bbox_mm`, validity, provenance |
| `GeometryTopology` | Face/edge iteration (kernel-derived) | face count, edge count, per-face/per-edge query handles |
| `GeometryProperties` | Mass properties (volume, area, center, inertia) | from kernel `GProp_GProps` |
| `GeometryValidation` | Derived validity checks | boolean `is_valid` + the reason list (§5) |
| `GeometryError` | Adapter error mapping | §6 |

All geometry values originate from the kernel (kernel is the authority); nothing is fabricated or derived from file heuristics.

---

## 4. Geometry Sources (provenance)

| Source | Produces |
|---|---|
| `read_step` (color path, default features) | Solids + styled colors (XCAF) — **the shipping path** |
| `read_step` (non-color, `pure`) | Solids only — CI alternative path |
| Primitives (`Solid::cube(corner0, corner1)`, sphere, cylinder via construction) | Generated shapes |
| `write_step` / round-trip | Exported STEP (via `STEPControl_Writer`; color path uses XCAF `STEPCAFControl_Writer` for AP214 styled items) |
| `mesh` | `Mesh { vertices: Vec<DVec3>, indices: Vec<usize>, triangles: Vec<[DVec2;3]> }` |

Provenance records, per value: `{ source: kernel_op, file: <path or generated>, kernel: "cadrum 0.8.16 / OCCT 8.0.0", captured: true }`.

---

## 5. Validity Model (replaces the hard-coded `is_valid: true`)

`cadrum` does not expose OCCT's `BRepCheck_Analyzer` directly. Derived validity = all of:

1. `is_null()` == false (shape exists).
2. `read_step` succeeded with no error AND the shape parsed into ≥ 1 body (a `Ok(0 solids)` result is NOT valid — see §7).
3. `volume() > 0` and finite (empty/degenerate → invalid).
4. `area() > 0` and finite.
5. `bounding_box()` finite and non-degenerate (min < max in each axis).
6. Optional `clean()` round-trip: shape survives OCCT `clean` (= `UnifySameDomain`) with volume unchanged within tolerance — a cheap topology-health probe.

**Signed-volume caveat (`UNVERIFIED` in source, low risk):** OCCT `GProp_GProps` volume may return negative for inward-oriented (inverted-normal) solids. The adapter MUST report `abs(volume)` for display but MAY keep sign for orientation diagnostics. Test fixtures used are outward-oriented, so this does not affect fixture oracles.

**Documented limitation:** this is not a full `BRepCheck_Analyzer` audit (no self-intersection / sharp-edge diagnostics). It reliably detects invalid/empty/degenerate input. Full topology audit is a future enhancement behind the same facade — stated, not silently claimed.

---

## 6. Error Mapping (`GeometryError`)

| Kernel signal | Domain error | Notes |
|---|---|---|
| `Error::StepReadFailed` | `GeometryError::StepReadFailed` | Header-only / unreadable file |
| `Ok(0 solids)` (non-color path) | `GeometryError::NoBodies` | Empty geometry — must NOT be silently valid |
| Segfault during read | `GeometryError::KernelCrash` | Only reachable from the isolated reader process (§8) |
| Other `cadrum::Error` variants | mapped 1:1 | adapter preserves the kernel string for diagnostics |

Rules: never swallow a kernel error into a `false` validity; never fabricate a value when the kernel failed.

---

## 7. Failure Semantics (empirical, must be honored)

| Input class | Color path (shipping) | Non-color path (`pure`) |
|---|---|---|
| Header-only STEP | `Err(StepReadFailed)` | `Ok(0 solids)` |
| Malformed-but-plausible (no pcurves) | **segfault (0xC0000005)** | **segfault (0xC0000005)** |
| Valid AP214 | OK, exact | OK, exact |

- "0 solids" and "error" are distinct signals and are surfaced as distinct domain errors.
- Malformed STEP is a process-crash class, not a recoverable error → mandates §8.

---

## 8. Robustness Boundary (hard requirement)

**Malformed STEP can crash the whole process** (raw access violation during OCCT transfer; not catchable as a C++ exception). P0 adapter requirement:

- All user-supplied STEP ingestion runs in an **isolated child process** (the adapter process) so a bad file cannot take down the Tauri app.
- A crash in the reader process is reported as `GeometryError::KernelCrash` with a bounded retry policy.
- In-process kernel calls for generated shapes (primitives, calculations) are safe — the crash class is specific to untrusted file parsing.

---

## 9. Threading Model

- `cadrum::Solid` is `Send` but **not `Sync`** (auto-trait analysis; non-atomic OCCT `Handle` refcounts). Safe `Send` relies on three documented `unsafe impl Send` in cadrum, each carrying a written rationale. Adapter rule: **do not share** a `Solid`/shape across threads; own-and-move per call.
- `static LOFT_LOCK: Mutex<()>` serializes loft operations (OCCT loft is not thread-safe). Other single-shot operations (read/write/mesh) are treated as non-concurrent by the adapter; if the app ever calls them concurrently, they must be funneled through one geometry worker thread/queue.
- STEPControl_Reader is heap-allocated and intentionally leaked per read (OCCT 7.x destructor-crash workaround). Do not try to free or reuse it.
- At library load, OCCT's default stdout printer is statically cleared; diagnostics flow through the adapter's logger.
- Adapter exposure: one `GeometryEngine` instance, owned by the kernel crate; the Tauri IPC surface (single `get_kernel_status` / geometry commands) stays `Send`-safe because it only hands out owned data, never kernel handles.

---

## 10. Model Rules for the P0 Implementation

1. `GeometryEngine::new()` constructs the real OCCT-backed engine — no `[MOCK]`, no fake log.
2. `load_step(&Path)` → read in isolated process → `GeometryDocument` with real parsed bodies + provenance; failures map per §6.
3. `calculate_volume` returns the kernel-computed value (abs-ed per §5), never a stored guess.
4. Every domain value carries `{value, unit, provenance}` per §2.
5. Validity always derived from kernel signals per §5, never defaulted to `true`.
6. No cadrum type crosses the adapter boundary.
