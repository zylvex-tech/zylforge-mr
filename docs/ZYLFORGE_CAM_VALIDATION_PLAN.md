# ZylForge CAM Validation Plan

**Created:** 2026-09-15, Tier 2 forensic start at HEAD `f9175d6`
**Purpose:** Define the reference jobs and validation criteria required before CAM capabilities can be declared VERIFIED for shop use.

## Current CAM Inventory

| Component | File | Tests | Status |
|---|---|---|---|
| Contour 2.5D | `toolpath.rs:127` | 3 tests | VERIFIED |
| Pocket 2.5D | `toolpath.rs:294` | 1 test | VERIFIED |
| Finish pass | `toolpath.rs:547` | 1 test | VERIFIED |
| Arc contour (G2/G3) | `toolpath.rs:681` | 1 test | VERIFIED |
| Ramp/helical entry | `toolpath.rs:813` | 1 test | VERIFIED |
| Profile from geometry | `toolpath.rs:638` | 1 test | IMPLEMENTED |
| Drill | `toolpath.rs:422` | 1 test | IMPLEMENTED |
| G-code generator | `gcode.rs:51` | 5 tests | VERIFIED |
| Feeds/speeds lookup | `cam/mod.rs` | 0 dedicated | IMPLEMENTED |
| Cutter comp (G41/G42) | `gcode.rs:82-96` | 0 | PARTIAL |
| WCS G54-G59 | `gcode.rs` | 0 | PARTIAL |
| Tool-length comp (G43) | `gcode.rs` | 0 | PARTIAL |
| Multi-axis (static A/B) | `gcode.rs:121` | 0 | STUB |
| Postprocessors | — | — | ABSENT |
| Machine definitions | `machining.ts` static table | 0 | PARTIAL |
| Simulation/collision | — | — | ABSENT |

---

## Validation Framework

For each CAM capability, a reference job is required with:
- **Part geometry:** described or referenced
- **Material:** named, with feeds/speeds
- **Tool:** diameter, type, material
- **Operation:** strategy, parameters
- **Expected G-code properties:** move counts, Z levels, feed rates, arc presence
- **Acceptance criteria:** quantitative checks on generated output

---

## 1. 2.5D Contour — Reference Jobs

### 1.1 Rectangular Contour (VERIFIED)

| Parameter | Value |
|---|---|
| Boundary | 100mm × 50mm rectangle |
| Material | Aluminum 6061-T6 |
| Tool | Ø10mm carbide end mill |
| Depth | -15mm in 3 passes (5mm step-down) |
| Expected | 3 plunge passes, linear moves along boundary, retract at safe height |
| Acceptance | 3 depth levels, >10 linear moves, correct feed rate |
| Location | `toolpath.rs:789` `contour_generates_correct_depth_levels` |
| Status | **VERIFIED** |

### 1.2 Contour with Ramp Entry (VERIFIED)

| Parameter | Value |
|---|---|
| Same as 1.1 but with ramp angle 10° |
| Expected | Ramp segments instead of plunge moves |
| Acceptance | 8 ramp segments (4 per depth level) |
| Location | `toolpath.rs:813` |
| Status | **VERIFIED** |

### 1.3 Contour with Arc Moves (VERIFIED)

| Parameter | Value |
|---|---|
| Boundary | Semicircular arc, R=30mm |
| Expected | ArcCcw move with correct center offset and endpoint |
| Acceptance | End point within 0.1mm |
| Location | `toolpath.rs:1016` |
| Status | **VERIFIED** |

---

## 2. 2.5D Pocket — Reference Jobs

### 2.1 Zigzag Pocket (VERIFIED)

| Parameter | Value |
|---|---|
| Boundary | Rectangular |
| Strategy | Zigzag fill |
| Expected | Linear cutting moves covering area |
| Acceptance | >0 linear moves exist |
| Location | `toolpath.rs:857` |
| Status | **VERIFIED** |

### 2.2 Pocket with Step-over (MISSING)

| Parameter | Value |
|---|---|
| Boundary | 80mm × 40mm rectangle |
| Step-over | 50% of tool diameter |
| Expected | Correct number of passes based on tool width and step-over |
| Acceptance | Pass count ≈ width / (tool_diameter × step_over) ±1 |

---

## 3. Multi-Axis — Reference Jobs

### 3.1 Indexed 4-Axis Positioning (MISSING — current code is STUB)

| Parameter | Value |
|---|---|
| Part | Cylindrical with features at 0° and 90° |
| Expected | G-code with A0 and A90 index moves between operation segments |
| Acceptance | Two distinct A positions in output; each segment machines correctly in XYZ |
| Notes | Current code emits a single static A angle on every move. Needs per-segment angle control. |

### 3.2 Continuous 4-Axis Wrap (NOT IMPLEMENTED)

| Parameter | Value |
|---|---|
| Part | Helical groove on cylinder |
| Expected | A angle changes continuously with Z position |
| Acceptance | A values vary monotonically; groove pitch matches specification |
| Notes | Requires a kinematic model. Does not exist. |

### 3.3 Indexed 5-Axis Positioning (NOT IMPLEMENTED)

| Parameter | Value |
|---|---|
| Part | Angled pocket on compound surface |
| Expected | A and B index to orient tool normal to surface, then 3-axis cut |
| Acceptance | Correct tool orientation; no gouging in simulation |

### 3.4 Continuous 5-Axis (NOT IMPLEMENTED)

| Parameter | Value |
|---|---|
| Part | Turbine blade (industry standard benchmark) |
| Expected | A and B vary per point; tool stays normal to surface |
| Acceptance | Requires TCPM, singularity avoidance, collision check |

---

## 4. Cutter Compensation — Reference Jobs

### 4.1 G41 Left Compensation (MISSING)

| Parameter | Value |
|---|---|
| Part | Rectangular contour 100mm × 50mm |
| Tool | Ø10mm |
| Expected | G41 D{tool_number} before cutting moves; G40 after |
| Acceptance | G41 present in output; toolpath offset by tool radius |

### 4.2 Compensation Cancel (MISSING)

| Parameter | Value |
|---|---|
| Expected | G40 appears before retract |
| Acceptance | G40 present at end of contour |

---

## 5. G-code Correctness — Reference Jobs

### 5.1 Header/Footer (VERIFIED)

| Check | Expected | Location |
|---|---|---|
| Header | G21, G90, G17, G40 G80 | `gcode.rs:356` |
| Footer | M5 (spindle stop), M30 (program end) | `gcode.rs:356` |
| Status | **VERIFIED** | |

### 5.2 Tool Change (VERIFIED)

| Check | Expected | Location |
|---|---|---|
| T command | T{number} M6 | `gcode.rs:365` |
| Spindle | M3 S{rpm} | `gcode.rs:371` |
| Status | **VERIFIED** | |

### 5.3 Feed Rate Changes (VERIFIED)

| Check | Expected | Location |
|---|---|---|
| Plunge feed | Reduced (40% of cutting) | `gcode.rs:394` |
| Status | **VERIFIED** | |

---

## 6. Feeds and Speeds — Validation

### 6.1 Aluminum + Carbide Milling (MISSING dedicated test)

| Parameter | Value |
|---|---|
| Material family | Aluminum |
| Tool material | Carbide |
| Expected | SFM ≈ 800-1000, feed/tooth ≈ 0.05-0.10mm |
| Acceptance | Values within published range for 6061-T6 + carbide |

### 6.2 Steel + HSS Milling (MISSING)

| Parameter | Value |
|---|---|
| Material family | Steel |
| Tool material | HSS |
| Expected | SFM ≈ 80-120, feed/tooth ≈ 0.05-0.08mm |

---

## 7. Machine Definitions — Validation

### 7.1 Machine Profile Completeness (MISSING)

Current `machining.ts` has 5 static profiles. Validate that each profile has:
- Name, type (mill/lathe/plasma/laser)
- Axis count
- Max travel per axis
- Max spindle speed
- Max feed rate
- Controller type

Acceptance: all 5 profiles complete and internally consistent.

---

## 8. Postprocessor Framework (NOT IMPLEMENTED)

### Required for ZylForge 1.0:

A postprocessor translates the generic internal toolpath into machine-specific G-code. Required:

| Feature | Status |
|---|---|
| Post definition format | ABSENT |
| Machine-specific G/M code mapping | ABSENT |
| Variable substitution (line numbers, program names) | ABSENT |
| Dwell, coolant, spindle commands | PARTIAL (M3/M5 exist) |
| Subprogram support | ABSENT |
| Post validation (known output for known input) | ABSENT |

---

## Execution Priority

| Priority | Item | Effort |
|---|---|---|
| P1 | 2.2 Pocket step-over reference test | Small |
| P1 | 4.1/4.2 Cutter compensation tests | Small |
| P1 | 6.1/6.2 Feeds/speeds validation tests | Small |
| P1 | 7.1 Machine profile completeness test | Small |
| P2 | 3.1 Indexed 4-axis (per-segment angle) | Medium (code change) |
| P2 | 8.x Postprocessor framework | Large (new subsystem) |
| P3 | 3.2 Continuous 4-axis | Very large (kinematics) |
| P3 | 3.3/3.4 5-axis | Very large (kinematics + TCPM) |

P1 items require only new test functions against existing code. P2 items need code changes. P3 items are major new subsystems.
