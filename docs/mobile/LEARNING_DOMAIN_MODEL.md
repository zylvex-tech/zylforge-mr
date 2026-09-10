# Learning Domain Model

> ZylForge Education Platform — Domain taxonomy, hierarchy, and competency framework.
> Status: Architecture (no curriculum content authored). Date: 2026-09-10.

---

## 1. Domain Taxonomy

ZylForge organises engineering education into **domains**. Each domain is a top-level discipline that contains one or more **learning paths**.

| ID | Domain | Description | OS Kernel Support |
|---|---|---|---|
| `mechanical` | Mechanical Engineering | Parts, assemblies, tolerances, GD&T | Geometry preview (6 ops), educational visualization (17 ops) |
| `civil` | Civil / Structural | Beams, frames, FEA for structures | Geometry preview only |
| `electrical` | Electrical / Electronics | PCB outlines, enclosure design | Geometry preview only |
| `chemical` | Chemical / Process | Vessel design, pipe routing | Geometry preview only |
| `aerospace` | Aerospace | Aerodynamic surfaces, composites | Geometry preview only |
| `automotive` | Automotive | Chassis, powertrain, BIW | Geometry preview only |
| `materials` | Materials Science | Material properties, selection | Reference data only |
| `manufacturing` | Manufacturing / CAM | CNC paths, additive manufacturing | Geometry preview only |
| `industrial` | Industrial Engineering | Plant layout, ergonomics | Geometry preview only |
| `biomedical` | Biomedical Engineering | Implant design, prosthetics | Geometry preview only |
| `marine` | Marine / Naval | Hull forms, stability | Geometry preview only |
| `energy` | Energy / Power | Turbine blades, solar structures | Geometry preview only |
| `robotics` | Robotics / Mechatronics | Link design, actuator mounts | Geometry preview only |
| `agricultural` | Agricultural Engineering | Equipment design, irrigation | Geometry preview only |
| `mining` | Mining Engineering | Excavation tools, tunnel profiles | Geometry preview only |
| `environmental` | Environmental Engineering | Tank design, filtration systems | Geometry preview only |
| `nuclear` | Nuclear Engineering | Reactor vessel, shielding | Geometry preview only |
| `software` | Software / Systems | Digital twin interfaces, PLM | Concept only |
| `quality` | Quality / Reliability | Inspection, tolerance analysis | Reference data only |
| `safety` | Safety Engineering | Risk assessment, fail-safe design | Concept only |

**Support levels:**
- **Geometry preview**: Three.js mesh constructions on mobile (NOT authoritative engineering geometry)
- **Educational visualization**: Conceptual/simplified visual demonstrations
- **Reference data**: Lookup tables, material properties, standards
- **Concept**: Descriptive content; no interactive tooling

> **Note:** The mobile app does NOT have an OpenCASCADE kernel, cadrum, or any B-rep geometry engine.
> All "geometry preview" operations are local Three.js mesh constructions that correspond conceptually
> to ZylForge OS operations but are NOT authoritative engineering geometry. The OS kernel support column
> above describes what exists on the desktop platform, not on mobile.

---

## 2. Learning Hierarchy

Every learning experience follows a strict hierarchy. Each level has a defined purpose, authoring contract, and completion criteria.

```
Learning Path (domain-scoped)
  └── Course (topic area)
       └── Module (skill cluster)
            └── Lesson (single concept)
                 ├── Demonstration (watch / read)
                 ├── Exercise (guided practice)
                 └── Project (open-ended creation)
            └── Assessment
                 ├── Quiz (knowledge check)
                 ├── Practical (submit work)
                 └── Portfolio Piece (evidence)
       └── Competency Badge
            └── Evidence Record
```

### 2.1 Path

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique path identifier |
| `domain` | `string` | Parent domain ID |
| `title` | `string` | Display title |
| `description` | `string` | One-paragraph summary |
| `prerequisites` | `string[]` | Required path IDs |
| `estimatedHours` | `number` | Total estimated effort |
| `level` | `enum` | `beginner`, `intermediate`, `advanced`, `expert` |
| `courses` | `string[]` | Ordered course IDs |

### 2.2 Course

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique course identifier |
| `pathId` | `string` | Parent path |
| `title` | `string` | Display title |
| `modules` | `string[]` | Ordered module IDs |
| `assessmentIds` | `string[]` | Linked assessments |
| `competencyIds` | `string[]` | Competencies unlocked on completion |

### 2.3 Module

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique module identifier |
| `courseId` | `string` | Parent course |
| `title` | `string` | Display title |
| `lessons` | `string[]` | Ordered lesson IDs |
| `skillFocus` | `string[]` | Skills developed |

### 2.4 Lesson

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique lesson identifier |
| `moduleId` | `string` | Parent module |
| `title` | `string` | Display title |
| `type` | `enum` | `demonstration`, `exercise`, `project` |
| `contentRef` | `string` | Path to content bundle |
| `kernelOperations` | `string[]` | ZylForge kernel ops used |
| `estimatedMinutes` | `number` | Estimated completion time |
| `interactivity` | `enum` | `passive`, `guided`, `open` |

### 2.5 Assessment

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique assessment identifier |
| `courseId` | `string` | Parent course |
| `type` | `enum` | `quiz`, `practical`, `portfolio` |
| `passThreshold` | `number` | Minimum score (0-100) |
| `questions` | `Question[]` | Quiz questions (if quiz type) |
| `practicalBrief` | `string` | Practical task description |
| `gradingMethod` | `enum` | `automatic`, `peer`, `instructor` |

### 2.6 Competency

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique competency identifier |
| `title` | `string` | Display title |
| `description` | `string` | What this competency proves |
| `domain` | `string` | Parent domain |
| `level` | `enum` | `foundational`, `applied`, `advanced`, `expert` |
| `evidenceRequired` | `number` | Minimum evidence items |

### 2.7 Evidence Record

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique evidence identifier |
| `competencyId` | `string` | Parent competency |
| `learnerId` | `string` | Learner identifier |
| `type` | `enum` | `project_output`, `assessment_result`, `peer_review`, `instructor_observation` |
| `artifactRef` | `string` | Path to artifact (model file, screenshot, report) |
| `timestamp` | `number` | Unix timestamp |
| `hmacSignature` | `string` | Integrity signature |

---

## 3. Competency Framework

Competencies are **not** tied to a single course. They represent demonstrable capability that can be evidenced from multiple sources.

### 3.1 Competency Levels

| Level | Meaning | Evidence Required | Assessment |
|---|---|---|---|
| **Foundational** | Can explain the concept | 1 quiz pass | Automatic |
| **Applied** | Can perform the task | 1 practical submission | Automatic + peer |
| **Advanced** | Can solve novel problems | 2+ portfolio pieces | Instructor review |
| **Expert** | Can teach and innovate | Published work or mentorship | Panel review |

### 3.2 Example Competencies (Mechanical Domain)

| ID | Title | Level | Path |
|---|---|---|---|
| `mech-001` | Parametric Part Modelling | Foundational | CAD Fundamentals |
| `mech-002` | Assembly Design | Applied | CAD Fundamentals |
| `mech-003` | GD&T Application | Advanced | Precision Engineering |
| `mech-004` | Design for Manufacturing | Advanced | Manufacturing |
| `mech-005` | FEA Validation | Expert | Simulation |
| `mech-006` | Release Documentation | Applied | Engineering Documentation |

---

## 4. Learning Flow

Each learner follows a structured flow through the hierarchy:

```
 ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
 │  LEARN   │───▶│PRACTICE │───▶│ PROJECT │───▶│ ASSESS  │───▶│  PROVE  │
 │          │    │         │    │         │    │         │    │         │
 │ Lessons  │    │Exercises│    │ Open-   │    │ Quiz +  │    │Evidence │
 │ + Demos  │    │Guided   │    │ ended   │    │Practical│    │ + Badge │
 └─────────┘    └─────────┘    └─────────┘    └─────────┘    └─────────┘
                                                                  │
                                                                  ▼
                                                            ┌─────────┐
                                                            │ ADVANCE │
                                                            │         │
                                                            │ Unlock  │
                                                            │ next    │
                                                            │ path    │
                                                            └─────────┘
```

### 4.1 Phase Descriptions

| Phase | Description | Content Types | Kernel Integration |
|---|---|---|---|
| **Learn** | Acquire knowledge through structured content | Text, video, interactive demos | Educational preview (3D viewport) |
| **Practice** | Apply knowledge in guided exercises | Step-by-step tasks with validation | Three.js geometry preview (6 ops) + educational visualization (17 ops) |
| **Project** | Solve an open-ended engineering problem | Brief → design → build → document | Full kernel access (appropriate ops) |
| **Assess** | Demonstrate competence | Quiz, practical submission, portfolio | Automatic grading where possible |
| **Prove** | Accumulate verifiable evidence | Competency badges, evidence records | HMAC-signed attestations |
| **Advance** | Unlock next learning path | Prerequisite check, recommendation engine | Progress-gated navigation |

---

## 5. Content Classification

All educational content must be classified using the same system as the modelling operations:

| Classification | Description | Visual Treatment |
|---|---|---|
| **Geometry Preview** | Content that exercises Three.js geometry previews (NOT authoritative engineering geometry) | Full visual fidelity, ZfTeal accents |
| **Educational Visualization** | Content that demonstrates concepts not backed by the kernel | Dimmed visuals, asterisk marker, disclosure card |
| **Reference Data** | Lookup tables, material properties, standards | Data tables, no 3D viewport |
| **Conceptual** | Theory, history, methodology | Text and diagrams only |

---

## 6. Skill Progression Model

Skills are tracked independently of courses. A skill can be developed across multiple courses and domains.

### 6.1 Skill Categories

| Category | Example Skills |
|---|---|
| **CAD Operations** | Extrude, revolve, boolean, fillet, chamfer, shell, loft, sweep |
| **Design Thinking** | Requirements gathering, concept generation, trade-off analysis |
| **Analysis** | Mesh generation, boundary conditions, result interpretation |
| **Documentation** | Orthographic drawings, BOM, specifications, release notes |
| **Standards** | GD&T, ISO 10303 (STEP), ISO 128 (drawings), ASME Y14.5 |
| **Collaboration** | Design review, version control, change management |

### 6.2 Skill Level Tracking

```
skill_level: 0 ─── 10 ─── 20 ─── 30 ─── 40 ─── 50 ─── 60 ─── 70 ─── 80 ─── 90 ─── 100
              │           │           │           │           │
              Novice      Beginner    Intermediate Advanced    Expert
```

Each exercise or project contributes to skill level based on:
- Complexity of the task
- Quality of the submission
- Whether it was first attempt or retry

---

## 7. Adaptive Pathways

The learning model supports adaptive pathways where the system recommends next steps based on:

1. **Completed prerequisites** — the learner has the required competencies
2. **Skill gaps** — the learner's current skills don't match their target competency
3. **Performance history** — areas where the learner struggled get reinforced
4. **Domain interest** — the learner's declared or inferred domain focus

Adaptive recommendations are **suggestions**, not forced paths. The learner always retains control over their progression.

---

## 8. Offline-First Content Bundling

Content is packaged into downloadable bundles for offline use:

| Bundle Type | Contents | Typical Size |
|---|---|---|
| **Path Bundle** | All courses, modules, lessons for a path | 50-200 MB |
| **Course Bundle** | Single course content | 10-50 MB |
| **Module Bundle** | Single module content | 2-10 MB |
| **Asset Bundle** | 3D models, videos, reference data | 10-100 MB |

Bundles are versioned and delta-updated when connectivity is available.

---

## 9. Data Model Summary

```
Domain ──┬── Path ──┬── Course ──┬── Module ──┬── Lesson
         │          │            │             ├── Exercise
         │          │            │             └── Project
         │          │            ├── Assessment
         │          │            └── Competency
         │          └── Prerequisites
         └── Skill Category
```

All IDs are globally unique strings. References use IDs, not embedded objects. The model is designed for local storage (DataStore / Room) with eventual cloud sync.
