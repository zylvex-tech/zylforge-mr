# EDUCATION STRATEGY AUDIT

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | Hypothesis validation — owner-rejected priorities marked |

---

## 1. REJECTED PRIORITIES (Owner Directive)

| Recommendation | Owner Decision | Rationale |
|---|---|---|
| Student programme as P0 | ❌ REJECTED | Product not stable enough |
| Certification as P0 | ❌ REJECTED | Product not stable enough |
| `zylforge.edu` creation | ❌ REJECTED | Premature |
| `.edu` email verification | ❌ REJECTED | Too US-centric |

---

## 2. CURRENT STATE

### Desktop Education
- Education screens exist (routed in desktop app)
- Learning content as JSON modules
- Gamification (XP/badges/streaks)
- EIM (Engineering Intent Model) — implemented but not wired (no IPC)

### Education Module Code
- `crates/kernel/src/institution/` — Institution roles, audit, academic integrity
- `crates/kernel/src/eim/` — Engineering Intent Model (103 LOC types + constraint model)
- `apps/desktop/src/components/education/` — Education screens
- `apps/desktop/src/domain/learningModules.ts` — Learning content JSON

### Academic Integrity System
- 4 tiers of assist levels
- Per-feature breach reporting
- Provenance tracking (5 origin classes)
- **This is the strongest differentiator in the repo**

---

## 3. EDUCATION VERIFICATION (Required)

### Owner Directive
Must be global: institution-issued email OR institution verification OR student/educator documentation, with privacy safeguards — not `.edu` email alone.

### Verification Methods (Proposed)

| Method | Description | Privacy Consideration |
|---|---|---|
| Institution-issued email | Email from `.ac.uk`, `.edu.xx`, etc. | Low risk — email is public |
| Institution verification | Admin confirms enrollment | Requires institution cooperation |
| Student documentation | Student ID, enrollment letter | Medium risk — PII |
| Educator documentation | Faculty ID, employment letter | Medium risk — PII |

### Privacy Safeguards Required
- Data minimisation — collect only what's needed
- Purpose limitation — use only for verification
- Storage limitation — delete after verification
- Consent — explicit opt-in
- Right to erasure — allow account deletion

---

## 4. CERTIFICATION TAXONOMY (Hypothesis)

### Levels

| Level | Description | Evidence Required | Infrastructure |
|---|---|---|---|
| 1. Learning completion | Finished a course/module | Completion record | Course management |
| 2. Skill assessment | Passed a test/quiz | Assessment score | Assessment engine |
| 3. Digital badge | Earned a badge | Badge issuance | Badge system |
| 4. ZylForge professional credential | ZylForge-issued credential | Credential issuance | Credential system |
| 5. Externally recognized certification | Industry-recognized | Accreditation agreement | Accreditation partnerships |
| 6. Accredited qualification | Formal qualification | Accreditation body | Accreditation body partnership |

### Key Principle
Each level requires distinct evidence, governance, and infrastructure. No level should be claimed without the preceding levels being operational.

---

## 5. RECOMMENDATIONS

### For the 20–30 September Execution Master Prompt

1. **Do not build certification system yet.** Product is not stable enough.

2. **Do not build `zylforge.edu` yet.** Premature.

3. **Do not implement `.edu` email verification.** Too US-centric.

4. **Do implement global education verification** when education features are ready:
   - Institution-issued email (global TLDs)
   - Institution verification (admin confirms)
   - Student/educator documentation (with privacy safeguards)

5. **Focus on the core product first.** Education features can be added once the product works end-to-end.

6. **Design the education system architecture** so it can be implemented cleanly later:
   - Course management (content, progress, assessment)
   - Verification engine (global methods)
   - Badge system (issuance, display)
   - Credential system (issuance, verification)
   - Accreditation partnerships (external recognition)

---

## 6. EDUCATION SYSTEM ARCHITECTURE (Future)

### Components Needed

| Component | Purpose | Priority |
|---|---|---|
| Course management | Create, deliver, track courses | P2 (when education features ready) |
| Assessment engine | Tests, quizzes, practical assessments | P2 (when education features ready) |
| Verification engine | Global education verification | P2 (when education features ready) |
| Badge system | Issue and display badges | P3 (when certification needed) |
| Credential system | Issue and verify credentials | P3 (when certification needed) |
| Accreditation partnerships | External recognition | P4 (when accreditation needed) |

### Implementation Approach

1. **Start with course management** — Simple content delivery + progress tracking
2. **Add assessment engine** — Tests and quizzes
3. **Add verification engine** — Global methods with privacy safeguards
4. **Add badge system** — Simple digital badges
5. **Add credential system** — ZylForge-issued credentials
6. **Add accreditation partnerships** — External recognition (long-term)
