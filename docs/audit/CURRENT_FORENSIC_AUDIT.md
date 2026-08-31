# CURRENT FORENSIC AUDIT

> **Authority note (2026-08-17):** This document is a historical pre-React-migration snapshot. For current source truth, use `AUTHORITATIVE_CONTINUATION_AUDIT.md`, `SHELL_INTEGRATION_STATUS.md`, and the current filesystem. Its frontend sections describing vanilla `main.ts` as active and the TypeScript build as failed are superseded.

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr
**Head commit:** `9fdd060` — "PHASE 1 COMPLETE: Real geometry kernel + isolated STEP ingestion"
**Branch:** master
**Auditor:** Kilo (automated)
**Mode:** INSPECTION ONLY. No source code modified.

---

## 1. REPOSITORY IDENTITY

| Attribute | Value | Verification |
|-----------|-------|--------------|
| Repository path | C:\Projects\zylforge-mr | VERIFIED |
| Adjacent repo | C:\Projects\zylforge (untouched) | VERIFIED |
| Language | Rust + TypeScript | VERIFIED |
| Framework | Tauri 2 + React 19 | VERIFIED |
| Geometry kernel | OCCT 8.0.0 via cadrum 0.8.16 | VERIFIED |
| Product | ZylForge MR — AI-native Engineering OS | VERIFIED |
| Unreal Engine integration | NOT PRESENT | VERIFIED |

**Stop condition check:** Repository identity is consistent with the Rust/OCCT/Tauri architecture. No contradiction detected.

---

## 2. GIT STATE

| Item | Value |
|------|-------|
| Current branch | master |
| HEAD | 9fdd060 |
| Latest tag | phase-1-complete |
| Uncommitted modified | 7 files (apps/desktop/*) |
| Uncommitted untracked | 50+ files/folders |

**Modified files:**
- apps/desktop/index.html
- apps/desktop/package-lock.json
- apps/desktop/package.json
- apps/desktop/src-tauri/src/main.rs
- apps/desktop/src/main.ts
- apps/desktop/tsconfig.json
- apps/desktop/vite.config.ts

**Untracked highlights:**
- apps/desktop/src/App.tsx
- apps/desktop/src/components/* (60+ component files)
- apps/desktop/src/contexts/*
- docs/architecture/*
- docs/audit/*
- docs/design/*
- docs/integrations/*
- docs/roadmap/*
- .cline/skills/* (15 skills)
- .claude/skills/* (22 skills)

All user changes preserved. No destructive git operations performed.

---

## 3. WORKSPACE STRUCTURE

```
C:\Projects\zylforge-mr
├── Cargo.toml            # Rust workspace (3 members)
├── apps/desktop/         # Tauri 2 desktop app
│   ├── src-tauri/        # Rust backend
│   ├── src/              # TypeScript frontend
│   └── index.html        # CURRENT ACTIVE UI (inline HTML)
├── crates/kernel/        # Rust geometry kernel
├── crates/step-parser/   # Isolated STEP parser binary
├── docs/                 # Documentation (extensive)
├── vendor/occt-8.0.0/    # Vendored OCCT libs
└── .cline/skills/        # 15 ZylForge Cline skills
```

---

## 4. UNREAL ENGINE AUDIT

| Search Target | Result | Evidence |
|---------------|--------|----------|
| `unreal` in source | 0 matches | Verified via grep across entire repo |
| `unreal_render.ts` | NOT PRESENT | Verified via glob |
| `.uproject` / `.uasset` | NOT PRESENT | Verified via glob |
| Unreal dependencies | NOT PRESENT | Verified via Cargo.toml inspection |

**Conclusion:** No Unreal Engine integration exists. The repository is a Rust-based CAD/engineering platform.

---

## 5. RUST BASELINE

| Metric | Value | Status |
|--------|-------|--------|
| Workspace members | 3 (kernel, step-parser, desktop/src-tauri) | VERIFIED |
| Tests executed | `cargo test --workspace` | VERIFIED |
| Tests passing | 20 / 20 | VERIFIED |
| Geometry tests | 7 passing (volume, area, bbox, center, watertightness) | VERIFIED |
| Parser tests | 6 passing (isolated child process) | VERIFIED |
| Sync tests | 4 passing (Automerge CRDT) | VERIFIED |
| AI tests | 2 passing (mock NL→EIM) | VERIFIED |
| Init test | 1 passing | VERIFIED |

**Note:** AI runtime is currently mock/rule-based. No real inference backend.

---

## 6. FRONTEND BASELINE

| Metric | Value | Status |
|--------|-------|--------|
| Active UI | `index.html` + `main.ts` (vanilla JS) | VERIFIED |
| React scaffolding | Present but NOT wired into active UI | VERIFIED |
| TypeScript build | FAILED | VERIFIED |
| Build errors | 3 TS errors | VERIFIED |
| Package manager | npm (package-lock.json present) | VERIFIED |

**Build errors:**
- `apps/desktop/src/components/ProjectSwitcher.tsx(1,8):` React declared but never read
- `apps/desktop/src/components/WorkspaceSwitcher.tsx(48,20):` `plan` type mismatch (`string` vs `"free" | "professional" | "enterprise"`)
- `apps/desktop/src/contexts/GuestDataContext.tsx(123,32):` `userId` declared but never read

**Critical finding:** The active application is NOT using React Router or the ApplicationShell. `index.html` mounts nothing to `#root`; instead it loads `/src/main.ts` directly. The React app exists as untracked scaffolding but is disconnected from the live build.

---

## 7. TODO / FIXME / MOCK / console.log AUDIT

| Pattern | Count in project code | Locations |
|---------|----------------------|-----------|
| `TODO` / `FIXME` / `PLACEHOLDER` / `NOT_IMPLEMENTED` | 0 | — |
| `console.log` | 3 | SignIn.tsx, SignUp.tsx, SSOConfiguration.tsx |
| `MOCK` references | Multiple | docs/, main.ts comments, Phase 0a docs |

**console.log instances (all in auth components):**
- `apps/desktop/src/components/SignIn.tsx:49` — social sign in
- `apps/desktop/src/components/SignUp.tsx:62` — social sign up
- `apps/desktop/src/components/SSOConfiguration.tsx:50` — SSO initiation

These should be removed or replaced with proper logging before production.

---

## 8. SCREEN REGISTRY AUDIT

| Metric | Value |
|--------|-------|
| Total entries in registry | 126 |
| Confirmed unique screens | 99 |
| UI components (not screens) | 7 |
| Duplicates | 2 |
| Future screens | 14 |
| Distinct product surfaces | 106 |

**Registry gaps/inconsistencies:**
- Tier numbering jumps: SCREEN-028 → SCREEN-127 (missing 029–126 in Tier 0 block, though many exist later)
- SCREEN-090 marked as DUPLICATE of Licensing (but SCREEN-067 is also Licensing — contradictory)
- SCREEN-092 marked as DUPLICATE of Project Manager
- No validation that every registered route has a corresponding component file
- Only 17 Help screens are scaffolded; 82+ screens are PLANNED with no component

**Actual routed screens (in code):**
- `/` → inline HTML (not React)
- `/app` → inline HTML via ApplicationShell (React exists but not mounted)
- No other routes are registered in `App.tsx`

---

## 9. DESIGN SYSTEM AUDIT

| Item | Status | Evidence |
|------|--------|----------|
| DESIGN_SYSTEM_SPEC.md | PRESENT | 801 lines, comprehensive tokens |
| Colors defined | VERIFIED | #0b0e14 bg, #00b4d8 accent, #ffffff text |
| Typography defined | VERIFIED | Inter + JetBrains Mono |
| Spacing scale | VERIFIED | 0–24 scale |
| Engineering states | VERIFIED | valid, invalid, warning, loading, etc. |
| Semantic tokens | PARTIAL | Spec defines tokens, but inline HTML uses hard-coded classes |

**Contradiction:** The design system spec mandates semantic tokens, but the active `index.html` and `styles.css` use hard-coded class names and values.

---

## 10. AUTHENTICATION / EXPERIENCE / EDUCATION AUDIT

| Domain | Scaffolded | Connected | Notes |
|--------|-----------|-----------|-------|
| Authentication | Components exist | NOT CONNECTED | SignIn, SignUp, ForgotPassword, EmailVerification, SSOConfiguration |
| Experience levels | Context exists | NOT CONNECTED | ExperienceContext.tsx, ExperienceModeSwitcher.tsx |
| Guest mode | Context exists | NOT CONNECTED | GuestDataContext.tsx |
| Education | Components/docs exist | NOT CONNECTED | No education backend |
| Institutional | Docs/skills exist | NOT CONNECTED | No institutional backend |
| Help system | 17 components scaffolded | NOT ROUTED | components/help/*.tsx exist but no routes |

---

## 11. CONTRADICTIONS FOUND

| Claim | Evidence | Status |
|-------|----------|--------|
| Documentation says 110 screens | Registry has 126 entries / 99 unique | CONTRADICTION |
| Previous audit: `.cline/` absent | `.cline/skills/` has 15 skills | CONTRADICTION |
| Previous audit: No MCP config | `opencode.json` has TestSprite MCP | CONTRADICTION |
| Previous audit: components/ empty | `apps/desktop/src/components/` has 60+ files | CONTRADICTION |
| Design system requires semantic tokens | `index.html` uses hard-coded inline styles | CONTRADICTION |
| React app is active | `index.html` loads vanilla `main.ts`, no `#root` mount | CONTRADICTION |

---

## 12. RISKS

1. **Build breakage:** TypeScript build fails; React scaffold is disconnected from the active app.
2. **Registry drift:** Screen registry claims 110/126 screens; actual routed screens = 1.
3. **Stale audit docs:** Previous audit is from 2026-08-16 and is now factually incorrect on multiple points.
4. **Untracked user work:** 50+ untracked files include significant UI scaffolding that must be preserved.
5. **MCP vacuum:** No design/QA MCPs connected; 15 Stitch skills are unusable.
6. **Auth/Experience scaffolding orphaned:** Components exist but are unreachable.

---

## 13. RECOMMENDATIONS

1. Fix TypeScript build errors before further frontend work.
2. Decide on single-app strategy: inline HTML vs. React shell.
3. Update stale audit documents (this document supersedes the 2026-08-16 forensic audit).
4. Configure at least one high-priority MCP (Stitch or Playwright).
5. Wire Help screens and core routes into the router.
6. Do not resurrect Unreal assumptions.
