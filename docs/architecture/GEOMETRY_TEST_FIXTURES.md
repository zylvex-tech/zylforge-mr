# GEOMETRY TEST FIXTURES

**Status:** CURRENT — fixtures authored and verified on 2026-08-15
**Scope:** Independent, oracle-backed STEP fixtures used to verify the geometry kernel adapter. Governed by the ZylForge MASTER IMPLEMENTATION DIRECTIVE: **expected values must never be derived from the implementation under test**; all expected values below come from closed-form geometry (independent of cadrum/OCCT).

---

## 1. Principle: The Oracle

Every fixture carries a **hand-computed expected value set** (volume, area, center, bounding box, topology counts) derived from the defining dimensions using closed-form formulas. The kernel's output is compared against these values within a documented tolerance.

Sources of expected values are ranked by independence:

1. **Closed-form math** (preferred — used for all primitives here).
2. **Independent tooling** (the fixtures themselves are authored by an independent generator, `gen_box.py`, not by the kernel).
3. **Kernel round-trip** (write → read) — only as a *stability* check, never as the expected-value source.

---

## 2. Fixture Inventory

### 2.1 `box_10x20x30.step` — canonical oracle fixture ✅ verified

- **Author:** `gen_box.py` (independent AP214 box generator — Python, no CAD library).
- **Schema:** ISO 10303-21, **AP214**, units **millimetres** (`LENGTH_UNIT` = `MILLI.METRE`), `GEOMETRIC_REPRESENTATION_CONTEXT(3)` + `GLOBAL_UNIT_ASSIGNED_CONTEXT`.
- **Structure:** full product/representation chain (`PRODUCT` → `PRODUCT_DEFINITION` → `PRODUCT_DEFINITION_SHAPE` → `SHAPE_DEFINITION_REPRESENTATION` → `ADVANCED_BREP_SHAPE_REPRESENTATION`) wrapping a `MANIFOLD_SOLID_BREP`; edges bound via `SURFACE_CURVE` + `PCURVE` (mandatory — bare `LINE` edges are not transferred by OCCT; see §4).
- **Geometry:** box spanning `(0,0,0)`–`(10,20,30)` mm.
- **Size:** 12,157 bytes, ~300 lines.

**Expected values (closed-form):**

| Property | Expected | Kernel (cadrum/OCCT 8.0.0) | Result |
|---|---|---|---|
| Body count | 1 | 1 | ✅ |
| Volume | 10·20·30 = **6000 mm³** | 6000 | ✅ exact |
| Surface area | 2(10·20 + 10·30 + 20·30) = **2200 mm²** | 2200 | ✅ exact |
| Center | (5, 10, 15) mm | (5, 10, 15) | ✅ exact |
| Bounding box | [0,0,0]–[10,20,30] | [≈-1e-7 … ≈10.0000001, 20.0000001, 30.0000001] | ✅ within 1e-7 tolerance |
| Face count | 6 | 6 | ✅ |
| Edge count | 12 | 12 | ✅ |

### 2.2 `box_meters.step` — SI-unit normalization fixture ✅ verified

- Same generator, dimensions **1 × 2 × 3 metres** (`SI_UNIT($,.METRE.)`).
- **Purpose:** prove unit handling. **Empirical result: OCCT's STEP reader normalizes the file's SI units to millimetres internally; the cadrum API always reports millimetres.**

**Expected vs kernel:**

| Property | Expected (mm) | Kernel | Result |
|---|---|---|---|
| Volume | 1·2·3 m³ = 6 m³ = **6,000,000,000 mm³** | 6,000,000,000 | ✅ exact |
| Bounding box | [0–1000, 0–2000, 0–3000] mm | [0,0,0]–[1000,2000,3000] | ✅ |
| Surface area | 2(1·2+1·3+2·3) m² = 22 m² = **22,000,000 mm²** | 22,000,000 | ✅ |

**Consequence for the domain model:** canonical length unit is **mm**; `GEOMETRY_DOMAIN_MODEL.md` §Units.

### 2.3 Planned fixtures (to be generated with independent expected values)

| Fixture | Definition (closed-form expected values) |
|---|---|
| `cylinder_r3_h10.step` | Cylinder, r=3, h=10. V = π·9·10 = 282.7433…, A = 2π·3·10 + 2π·9 = 245.044…, axis-aligned. |
| `sphere_r5.step` | Sphere, r=5, centered at origin. V = (4/3)π·125 = 523.5987…, A = 4π·25 = 314.159… |
| `bracket.step` | Multi-feature part (base plate + boss) with a through-hole; expected V/A derived by construction decomposition (plate + boss − hole), computed independently. |
| `multi_body.step` | Two disjoint solids in one file → **2 bodies**; per-body + total properties. Exercises `CompoundShape::decompose`. |
| `malformed.step` | Structurally plausible but invalid topology (edges with bare `LINE`, no `SURFACE_CURVE`/`PCURVE`). **Implemented** as `assets/models/malformed_no_pcurves.step` (derived from the box fixture by `scripts/gen_invalid_fixtures.py`). **Verified 2026-08-15:** clean zero-solids rejection — the earlier 0xC0000005 claim in §4 was NOT reproduced (see corrected §4). |
| `header_only.step` | ISO-10303-21 header, no data section. **Verified behavior:** color path → `Err(StepReadFailed)`; non-color path → `Ok(0 solids)`. Use as the rejection fixture (the repo's `assets/models/sample.step` is the existing instance of this class, 401 B). |
| `invalid_topology.step` | Non-manifold / open shell intended to produce degenerate geometry (volume → 0 or non-finite) — rejection via derived validity checks. |

---

## 3. Where Fixtures Live

- **Authoring tool:** `gen_box.py` — parameters `[outfile x y z si_unit]`, produces fully-bound AP214. Independent implementation (no cadrum/OCCT involvement).
- **Spike copies (evidence of kernel behavior):** `%TEMP%\opencode\cadrum-spike\fixtures\` — `box_10x20x30.step`, `box_meters.step`, `_kernel_reference.step` (kernel-written), `_iso.step` (round-trip).
- **ZylForge copies:** to be committed under `assets/models/` (or a dedicated `assets/fixtures/`) as the source of truth for kernel adapter tests, alongside `assets/models/sample.step` (the existing header-only rejection fixture).

---

## 4. Crash-Robustness: Isolated-Process Ingestion (malformed STEP)

**Empirical finding, corrected 2026-08-15 (probe against the vendored OCCT 8.0.0 + cadrum 0.8.16 this repo actually links):** the earlier spike claim that malformed STEP (edges lacking `SURFACE_CURVE`/`PCURVE` bindings) segfaults the process (0xC0000005) was **NOT reproduced**. 14 malformation classes were probed — truncation at 25/50/75/90/99 %, empty pcurve lists, dangling entity refs, edge→vertex binding, open shells, flat-z collapse, binary noise, bare-LINE edges, mixed face orientation — and **every one was rejected cleanly** ("STEP read failed" or zero solids). No crash observed on either reader path.

- **Why isolation remains a hard requirement:** a crash class that is not reproducible today may still exist in other reader versions or malformation shapes. A user-supplied or adversarial file must never be able to take down the app. Isolation is cheap insurance, not paranoia.
- **Implemented 2026-08-15:** all ingestion runs in the `zylforge-step-parser` child process (`crates/kernel/src/geometry/isolated_parser.rs`); the parent enforces a timeout and maps abnormal child exits to a structured error. See `docs/gates/PHASE1_GEOMETRY_GATE.md` Task 2.
- **Test placement:** negative fixtures are exercised through the isolated-process harness; the abnormal-exit containment branch is tested deterministically by pointing the parser slot at a non-protocol executable (`test_abnormal_child_exit_is_contained`, Windows-only).

---

## 5. Divergent Failure Semantics (documented, not a defect to paper over)

| Input | Color path (default features) | Non-color path (`pure`) |
|---|---|---|
| Header-only STEP | `Err(StepReadFailed)` | `Ok(0 solids)` |
| Malformed-but-plausible STEP | **Clean rejection** (zero solids / read error) — verified 2026-08-15; the previously documented Segfault was not reproducible | (same — no dual-path divergence observed) |
| Valid AP214 (independent) | OK, exact values | OK, exact values |
| Kernel-written STEP | OK | OK |

The adapter must treat "0 solids" and "error" as distinct signals and surface both to the caller; never silently accept an empty geometry as valid.

---

## 6. Verification Checklist for Kernel Adapter Tests

1. Expected values come from §2 only (closed-form), never from a previous kernel read.
2. Tolerance: exact for integer-scale primitive properties; `1e-6` relative for analytic values (matches `cadrum`'s `mass_properties.rs` oracles: cube I_xx = 2a⁵/3, sphere (4/3)πr³, etc.).
3. Every fixture is run through **both** reader feature paths in CI.
4. Every negative fixture asserts a **hard failure** (Err, or crash-in-isolated-process), not a silent partial success.
5. Multi-body fixture asserts per-body decomposition AND totals.
