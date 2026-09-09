# Education: Student Start

A comprehensive guide for students starting with ZylForge's education
platform — from enrollment and module selection to kernel-backed tasks,
competency badges, and building your engineering portfolio.

## Overview

ZylForge's education platform is not a Help subsection — it is a full
platform for learners, lecturers, and institutions. The platform provides:

- **9 interactive learning modules** with real teaching content
- **Kernel-backed tasks** verified by the OCCT kernel (not typed answers)
- **Competency badges** earned from genuine recorded achievement
- **Progress tracking** persisted locally and surviving restarts
- **Hands-on 3D exercises** using the live Engineering Workbench

This guide covers everything a student needs to get started.

## Prerequisites

| Requirement | Details |
|-------------|---------|
| ZylForge desktop installed | Launch the app and enter Local Engineering Mode |
| Engineering Workbench accessible | Navigate to Engineering → Workbench |
| Kernel connected | The status bar should show "Kernel: connected" |

No account is required. All progress is saved locally on your machine.

## Getting Started

### Step 1: Open the Education Section

1. Click **Education** in the left navigation rail
2. The Education landing page shows:
   - Module library with all available modules
   - Your progress (completed modules, earned badges)
   - Links to the live workbench for hands-on exercises

### Step 2: Choose a Learning Path

ZylForge offers several learning paths:

| Path | Description | Duration |
|------|-------------|----------|
| Engineering Fundamentals | CAD, geometry, validation basics | ~60 min |
| Materials & Machining | Material selection, feeds and speeds | ~30 min |
| GD&T & Tolerancing | Dimensioning and tolerancing | ~15 min |
| AI-Assisted Engineering | Using the AI engineer | ~12 min |
| Boolean & Feature History | Boolean operations, feature history | ~14 min |
| Export & Collaboration | STEP/STL export, sharing | ~10 min |

Start with **Engineering Fundamentals** if you're new to CAD or ZylForge.

### Step 3: Complete Modules

Each module has:

1. **Numbered steps** with concept text and worked examples
2. **Verification exercises** where you compute a value and check it
3. **Kernel-backed tasks** where the OCCT kernel verifies your work
4. **Quiz questions** with answer keys and explanations

## Learning Modules

### Module 1: CAD Sketching & Primitives (Beginner, 12 min)

Learn how 2D sketches live on planes, how coordinates place geometry, and how
primitives, constraints, and dimensions turn into extruded solids.

**Steps:**
1. Sketching Planes — XY, XZ, YZ reference planes
2. Coordinate Systems — local vs. world coordinates
3. Line, Arc & Circle Primitives — building blocks of sketches
4. Constraints vs. Dimensions — geometric relationships vs. numeric sizes
5. Closed Profiles — why sketches must be closed before extrusion
6. From Sketch to Solid: Extrusion — area × depth = volume

**Kernel-backed task:**
Build a 100 × 50 × 20 mm box and confirm the kernel measures V=100,000 mm³.

**Badge earned:** CAD Modeler 🏅

### Module 2: STEP Import & Inspection (Beginner, 10 min)

Understand what STEP files are, how to validate imported solids for
watertightness and correct measures, and why parsing must run in isolation.

**Steps:**
1. What Is a STEP File? — ISO 10303-21 standard
2. Units & Tolerances in STEP — unit detection and conversion
3. Watertightness — closed shell validation
4. Volume, Area & Bounding Box — sanity checks on import
5. Face & Edge Topology — B-Rep structure inspection
6. Why Parsing Must Be Isolated — security and stability

**Kernel-backed task:**
Load the bundled sample solid and confirm V=6,000 mm³ (10×20×30 box).

**Badge earned:** Geometry Inspector 🏅

### Module 3: Dimensioning & GD&T Basics (Intermediate, 15 min)

Learn why tolerances exist, how to read nominal and basic dimensions, and how
feature control frames, datums, and ISO 2768 general tolerances work.

**Steps:**
1. Why Tolerances Exist — acceptable variation ranges
2. Nominal vs. Basic Dimensions — target vs. theoretically exact
3. ASME Y14.5 vs. ISO GPS — two major standards
4. The Feature Control Frame — geometric requirement box
5. Datum References — reference features for measurement
6. ISO 2768 General Tolerances — title-block conventions

**Verification exercise:**
A shaft is specified Ø20 ±0.1 mm. Compute its maximum allowable diameter.
Answer: 20.1 mm

**Badge earned:** GD&T Reader 🏅

### Module 4: Materials Selection (Intermediate, 14 min)

Compare materials by density, stiffness, and strength, screen them with
specific-property ratios, and weigh cost and environment before choosing.

**Steps:**
1. Material Property Families — density, stiffness, strength
2. Stiffness-Limited vs. Strength-Limited Design
3. Specific Stiffness E/ρ — stiffness per unit mass
4. Cost Tiers — from commodity to aerospace
5. Corrosion & Environment — service environment requirements
6. Specific Strength UTS/ρ — load capacity per unit mass

**Verification exercise:**
Compute specific strength of 6061-T6 aluminum (UTS=310 MPa, ρ=2.70 g/cm³).
Answer: 114.8 MPa·cm³/g

**Badge earned:** Materials Selector 🏅

### Module 5: Machining 101: Feeds & Speeds (Intermediate, 16 min)

Master the core machining numbers: surface speed, spindle RPM, feed rate,
depth of cut, material removal rate, and when to choose carbide over HSS.

**Steps:**
1. Surface Speed (SFM) — cutting speed at the workpiece
2. From SFM to Spindle RPM — RPM = SFM × 12 / (π × D)
3. Feed per Tooth & Feed Rate — FR = RPM × teeth × FPT
4. Depth & Width of Cut — axial and radial engagement
5. Material Removal Rate (MRR) — volume per minute
6. HSS vs. Carbide — tool material selection

**Verification exercise:**
Compute RPM for a 12 mm end mill at 300 SFM.
Answer: 95.49 rpm

**Badge earned:** Machinist 🏅

### Module 6: Intro to FEA / Static Stress (Intermediate, 18 min)

Learn what finite element analysis computes, how meshes and boundary
conditions drive results, and how to hand-check stress and safety factor.

**Steps:**
1. What FEA Does — approximate fields from element solutions
2. Mesh & Elements — tetrahedra, hexahedra, shells, beams
3. Boundary Conditions & Loads — constraints and forces
4. Stress = F / A — the first hand-check
5. Von Mises Stress — combined stress for yield comparison
6. Safety Factor — yield / working stress

**Verification exercise:**
Safety factor for 6061-T6 (yield 276 MPa) at 92 MPa working stress.
Answer: 3.0

**Badge earned:** FEA Foundations 🏅

### Module 7: Boolean Operations & Feature History (Intermediate, 14 min)

Understand union, subtract, and intersect booleans, how tool bodies work,
and how the feature history tree records every operation for replay.

**Steps:**
1. What Is a Boolean Operation? — set theory on solids
2. Active Body vs. Tool Body — the two operands
3. Boolean Union — merging two solids
4. Boolean Subtract — removing material
5. Boolean Intersect — keeping the overlap
6. Feature History Tree — recording every operation
7. Replay & Regeneration — parametric associativity

**Verification exercise:**
A 100,000 mm³ box unioned with a 14,137 mm³ cylinder (overlap 7,069 mm³).
Result volume: 107,068 mm³

**Badge earned:** Boolean Specialist 🏅

### Module 8: Export & Collaboration (Beginner, 10 min)

Export geometry as STEP or STL, share models with collaborators, and
understand export formats and their limitations.

**Steps:**
1. Export Formats — STEP (exact) vs. STL (mesh)
2. STEP Export — B-Rep preservation
3. STL Export — tessellation for 3D printing
4. Sharing Models — vendor-neutral exchange
5. Export Evidence — provenance in exported files

**Verification exercise:**
A STEP file exported from a 288,000 mm³ model. Recipient measures 288,000 mm³.
Match: Yes (within 1 mm³ tolerance)

**Badge earned:** Export Specialist 🏅

### Module 9: AI-Assisted Engineering (Beginner, 12 min)

Use the ZylForge AI engineer to describe geometry intents, get tool-call
suggestions, and understand the boundary between AI interpretation and
authoritative kernel results.

**Steps:**
1. What the AI Engineer Does — Socratic gatekeeper
2. Provider Setup — API keys, model selection
3. Kernel Tool Calls — approval-gated geometry creation
4. Project Context in AI — what the AI knows about your model
5. AI vs. Kernel Authority — the fundamental boundary
6. Chat Sessions — create, switch, export

**Verification exercise:**
If you send 3 messages in a chat session, how many messages are in the session?
Answer: 3 messages

**Badge earned:** AI Engineer 🏅

## Kernel-Backed Tasks

Kernel-backed tasks are the most important part of ZylForge education. Unlike
quiz questions (where you type an answer), kernel-backed tasks require you to
**build or load real geometry** and have the **OCCT kernel verify** the result.

### How Kernel-Backed Tasks Work

1. The task describes what to build or load
2. You perform the action in the Engineering Workbench
3. The kernel measures the result
4. The task checks if the measurement matches the expected value
5. If it matches (within tolerance), the task is marked as passed

### Example: Build a Box

```text
Task: Build a 100 × 50 × 20 mm box in the viewport, then confirm the kernel
measures its volume as 100,000 mm³.

Expected: volume_mm3 = 100,000 (tolerance: 1 mm³)

Steps:
1. Open the Engineering Workbench
2. Select Primitive Box
3. Enter dimensions: 100 × 50 × 20 mm
4. Plan Operation
5. Approve & Build
6. Check the Measurement Panel: V should be 100,000.000 mm³
7. The task automatically passes when the kernel reports the correct volume
```

### Example: Load the Sample Solid

```text
Task: Load the bundled sample solid and read the kernel's measured volume —
the 10 × 20 × 30 mm box should measure 6,000 mm³.

Expected: volume_mm3 = 6,000 (tolerance: 1 mm³)

Steps:
1. Open the Engineering Workbench
2. Click "Load Sample" in the toolbar
3. The kernel loads the 10×20×30 box
4. Check the Measurement Panel: V should be 6,000.000 mm³
5. The task automatically passes
```

## Competency Badges

Badges are earned from genuine recorded achievement — never granted for free:

| Badge | Module | Criteria |
|-------|--------|----------|
| 🏅 CAD Modeler | CAD Sketching & Primitives | Complete all steps |
| 🏅 Geometry Inspector | STEP Import & Inspection | Complete all steps |
| 🏅 GD&T Reader | Dimensioning & GD&T | Complete all steps |
| 🏅 Materials Selector | Materials Selection | Complete all steps |
| 🏅 Machinist | Machining 101 | Complete all steps |
| 🏅 FEA Foundations | Intro to FEA | Complete all steps |
| 🏅 Boolean Specialist | Boolean Operations | Complete all steps |
| 🏅 Export Specialist | Export & Collaboration | Complete all steps |
| 🏅 AI Engineer | AI-Assisted Engineering | Complete all steps |
| 🏅 Kernel Operator | (any module) | Pass at least 1 kernel-backed task |

## Verification-First Mindset

Every shape you build carries provenance: where it came from and how it was
measured. The verification HUD reports the kernel's evidence — expected,
deviation, and tolerance — so you learn to read engineering truth, not
renderings.

**Key principle:** The kernel is always authoritative. If the AI says a box is
100mm but the kernel measures 99.999mm, the kernel wins.

## Progress Tracking

Your progress is persisted locally:

- **Completed modules**: Stored in `zylforge-education-progress`
- **Passed kernel tasks**: Stored with module and step IDs
- **Earned badges**: Derived from completed modules and passed tasks
- **Survives restarts**: Progress persists across app restarts

Progress is stored via the `education_store_save` IPC command. In a browser
preview (no kernel), progress works in-memory but persists nothing — the
honest fallback.

## Related Articles

- [Learning Modules](/help/education/modules) — Full module catalog
- [CAD Fundamentals](/help/education/cad-fundamentals) — Sketching and primitives
- [GD&T Basics](/help/education/gdt-tolerancing) — Dimensioning and tolerancing
- [First Project](/help/tutorials/first-project) — Step-by-step first project
- [AI Assistant](/help/tutorials/ai-assistant) — Using the AI engineer
- [Kernel Tasks](/help/education/kernel-tasks) — Deep dive into kernel-backed tasks

## Media Placeholders

- `student-education-landing.png` — The Education landing page
- `student-module-library.png` — The module library with all 9 modules
- `student-module-detail.png` — A module detail page with steps
- `student-quiz.png` — A quiz question with answer options
- `student-kernel-task.png` — A kernel-backed task in progress
- `student-badges.png` — Earned competency badges
- `student-progress.png` — Progress tracking display
