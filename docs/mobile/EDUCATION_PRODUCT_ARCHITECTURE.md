# ZylForge Education — Product Architecture

**Version:** 1.0 (2026-09-09)
**Status:** Architecture document — not yet implemented

---

## 1. Product Vision

ZylForge Education is a premium, global engineering and technical education platform delivered initially through Android (ZylForge Mobile), with future iOS and Web clients sharing platform contracts.

**Value proposition:** Practical, project-based engineering education that takes learners from fundamentals through real-world fabrication, with verifiable evidence of competency.

---

## 2. Target Audiences

### Primary
- Secondary/technical students (ages 15–18)
- Polytechnic students
- University engineering students
- Apprentices
- Vocational learners

### Secondary
- Fabricators and technicians upskilling
- Makers and hobbyists
- Working engineers learning new domains
- Unemployed/underemployed seeking practical skills

### Institutional
- Educators and instructors
- Technical colleges and polytechnics
- Universities
- Vocational centres
- Corporate training organizations
- Government skills programmes

---

## 3. Product Tiers

### FREE
**Purpose:** Genuinely useful entry product — not a crippled demo.

**Includes:**
- Onboarding and orientation
- ONE complete foundational learning path per domain
- All demonstrations and exercises within the free path
- 3D viewport with all 23 operations (6 geometry preview + 17 educational visualization)
- Quiz-based assessments (automatic grading)
- Local progress tracking
- Local evidence collection (HMAC-signed, not portable)
- Full offline capability
- Light and dark themes

**What's NOT included:**
- Additional learning paths (require Individual or above)
- Practical assessments (require Individual or above)
- Portable evidence export (require Individual or above)
- Instructor feedback (require Institution or above)
- Custom curriculum (require Institution or above)

### PAID INDIVIDUAL
**Purpose:** Complete self-paced learning with evidence.

**Includes everything in Free, plus:**
- Full course catalogue
- Structured learning paths
- Practical projects with step-by-step guidance
- Advanced interactive exercises
- Assessments with automatic grading
- Progress tracking with history
- Project evidence preservation
- Downloadable/offline content
- Certificates of completion
- Future Pass integration (when platform contract approved)

### INSTITUTION
**Purpose:** Managed learning environments for organizations.

**Includes everything in Individual, plus:**
- Educator accounts with class management
- Learner enrollment and cohort management
- Assignment creation and distribution
- Assessment with rubrics
- Progress dashboards per learner/cohort/course
- Institutional content upload and management
- Organization licensing and seat management
- Administrative controls
- Audit trail
- Reporting and analytics

### ENTERPRISE / TRAINING
**Purpose:** Corporate training programmes.

**Includes everything in Institution, plus:**
- Custom curriculum integration
- SSO/SAML integration
- API access for LMS integration
- Dedicated support
- Custom branding options
- Compliance reporting

---

## 4. Learning Hierarchy

```
Learning Path (e.g., "Welding Fundamentals")
  └─ Course (e.g., "MIG Welding Basics")
       └─ Module (e.g., "Joint Preparation")
            └─ Lesson (e.g., "Understanding Joint Types")
                 ├─ Demonstration (interactive visualization)
                 ├─ Exercise (practice activity)
                 └─ Practical Project (real-world application)
            └─ Assessment
                 ├─ Quiz (automatic grading)
                 └─ Project Submission (human review)
       └─ Competency
            └─ Evidence (artifacts proving capability)
```

---

## 5. Learning Flow

```
LEARN → PRACTICE → PROJECT → ASSESS → PROVE → ADVANCE
```

| Phase | Description | Example |
|-------|-------------|---------|
| LEARN | Understand the concept through lessons and demonstrations | Watch a lesson on joint types |
| PRACTICE | Interact with exercises to reinforce understanding | Identify joint types in a visual quiz |
| PROJECT | Apply knowledge to a real-world task | Design and document a welding table |
| ASSESS | Demonstrate understanding through quizzes and submissions | Complete a quiz on joint selection |
| PROVE | Preserve evidence of capability | Photograph completed weld, record measurements |
| ADVANCE | Unlock next capability based on demonstrated competency | Progress to "MIG Welding Techniques" |

---

## 6. Interactive Engineering Playground

The existing Modelling Playground evolves into an **Engineering Playground** with activities classified as:

| Classification | Description | Example |
|---|---|---|
| THREE.JS GEOMETRY PREVIEW | Real Three.js mesh construction on mobile (NOT authoritative engineering geometry) | Extrude, Box, Cylinder |
| EDUCATIONAL VISUALIZATION | Conceptual/simplified visual demo (not engineering geometry) | Boolean union, FEA stress visualization |
| REFERENCE DATA | Static lookup tables | Material properties, conversion factors |
| FUTURE: KERNEL-VALIDATED | Reserved — only when result computed by ZylForge OS kernel | (not yet available on mobile) |

**Every interactive activity must display its classification.** Never present educational visualizations as authoritative engineering geometry.

### Playground Domains (future)
- Geometry and modelling
- Materials science
- Forces and stress concepts
- Manufacturing processes
- Measurement and inspection
- Tolerances and fits
- Assemblies
- Fabrication techniques
- Machining operations
- Welding processes
- Cutting and forming
- Costing and quotation

---

## 7. Project-Based Learning

Major differentiator: every learning path culminates in real projects.

### Example Projects
| Project | Domains Taught |
|---------|---------------|
| Fabricate a welding table | Drawing → Materials → Modelling → BOM → Safety → Fabrication → Inspection |
| Design a workbench | Measurement → Materials → Modelling → Cut list → Costing |
| Build shelving | Drawing → Materials → Cutting → Assembly → Safety |
| Design a gate | Drawing → Materials → Modelling → Fabrication → Costing |
| Create a machine guard | Safety → Drawing → Materials → Modelling → Fabrication |
| Build a solar frame | Drawing → Materials → Modelling → BOM → Assembly |
| Design a bracket | Modelling → Materials → FEA concepts → Manufacturing |
| Fabricate a tank stand | Drawing → Materials → Welding → Inspection → Safety |
| Machine a simple component | Drawing → Materials → Machining → Measurement → Inspection |

### Project Learning Chain
```
Drawing → Measurement → Material Selection → Modelling → BOM → Cut List →
Process Planning → Safety → Fabrication → Inspection → Costing
```

---

## 8. Assessment Engine

### Automatic Grading (objective)
- Multiple choice
- Numeric answers (with tolerance)
- Dimensional answers (with units)
- Matching exercises
- Sequence/process ordering
- Diagram identification

### Human Review (subjective)
- Project submissions
- Photographs of physical work
- Videos of process execution
- Measurement records
- Drawings and sketches
- Calculations
- Inspection results
- Written reports

### Rubrics
- Define competency criteria per assessment
- Support multiple assessors
- Track inter-rater reliability
- Provide feedback to learners

---

## 9. Practical Evidence

Evidence types preserved for learners:

| Type | Description |
|------|-------------|
| Photographs | Physical work documentation |
| Videos | Process execution recordings |
| Measurements | Dimensional inspection data |
| Drawings | Sketches and CAD outputs |
| BOM | Bill of materials |
| Cut lists | Material cutting schedules |
| Calculations | Engineering computations |
| Inspection results | Quality check records |
| Project reports | Written documentation |
| Instructor feedback | Assessment commentary |

---

## 10. Gamification (Professional)

Use professional motivation, not childish mechanics.

| Concept | Implementation |
|---------|---------------|
| Progress | Visual completion percentage per path/course/module |
| Skill levels | Novice → Competent → Proficient → Expert per domain |
| Completed projects | Portfolio of verified work |
| Learning streaks | Consecutive days/weeks of engagement |
| Mastery indicators | Per-competency mastery badges |
| Capability map | Visual representation of skills across domains |
| Challenges | Optional advanced exercises |
| Achievements | Milestone recognition (first project, first assessment pass, etc.) |

**Avoid:** meaningless points, leaderboards that discourage beginners, badges for trivial actions.

---

## 11. Personalization (Future)

Learning personalization based on:
- Stated goals (career, skill development, certification)
- Prior knowledge assessment
- Course progress and completion patterns
- Assessment performance and error patterns
- Preferred discipline and learning style
- Identified skill gaps

AI tutoring may eventually provide:
- Concept explanations
- Exercise hints
- Project guidance
- Assessment feedback
- Learning path recommendations

**Constraint:** AI must not hallucinate engineering facts. All engineering content requires human authoring and review.

---

## 12. Offline-First Architecture

Critical for users with expensive data, intermittent connectivity, or workshop environments.

```
Download course package
  → Learn offline (lessons, demonstrations, exercises)
  → Perform exercises and record progress locally
  → Synchronize when connectivity available
```

### Offline Package Contents
- Lesson content (Markdown + images)
- Interactive exercises (local state)
- Reference data (materials, formulas)
- Progress queue (pending sync)

### Sync Protocol
- Conflict resolution: last-write-wins for progress, manual merge for evidence
- Queue: offline actions replayed in order when online
- Bandwidth: delta sync, compressed packages

---

## 13. Internationalization

### Languages
- English (primary)
- Architect for RTL support
- Content translation pipeline (future)
- UI string externalization from day one

### Units
- SI (metric) as default
- Imperial as user-selectable preference
- All reference data in both systems
- Conversion utilities built-in

### Accessibility
- Screen reader support (TalkBack)
- High contrast mode
- Font scaling
- Touch target minimums (48dp)
- Content descriptions on all interactive elements

### Regional
- Regional curricula mapping
- Multiple currency support (future)
- Regional pricing (future)
- Local regulation references where applicable

---

## 14. Technical Architecture

### Layer Separation
```
┌─────────────────────────────────────────────┐
│  UI Layer (Android Compose / iOS / Web)     │
├─────────────────────────────────────────────┤
│  Domain Layer (Kotlin Multiplatform)        │
├─────────────────────────────────────────────┤
│  Data Layer (local DB + remote API)         │
├─────────────────────────────────────────────┤
│  Platform Layer (auth, sync, entitlements)  │
└─────────────────────────────────────────────┘
```

### Domain Contracts (platform-independent)
- Learning hierarchy models
- Assessment models
- Progress tracking models
- Entitlement models
- Evidence models
- User/institution models

### API Contracts (future)
- RESTful or gRPC
- Versioned (v1, v2, ...)
- Authentication: OAuth2/OIDC
- Authorization: role-based (learner, educator, admin)
- Rate limiting
- Pagination

---

## 15. Content Authoring

**Content is NOT auto-generated.** Curriculum requires:
- Subject matter expert authoring
- Peer review
- Pedagogical review
- Technical accuracy verification
- Regular updates for industry changes

### Content Pipeline
```
Author → Technical Review → Pedagogical Review → Publish → Version
```

### Content Versioning
- All content versioned
- Learners see version they enrolled in
- Updates announced, not forced
- Breaking changes require migration path

---

## 16. Success Metrics

| Metric | Target |
|--------|--------|
| Course completion rate | >60% |
| Assessment pass rate | >70% |
| Learner satisfaction (NPS) | >50 |
| Institution adoption | 10+ within first year |
| Active learners | 1000+ within first year |
| Evidence submissions | >80% of project completions |
| Offline usage | >30% of learning sessions |
