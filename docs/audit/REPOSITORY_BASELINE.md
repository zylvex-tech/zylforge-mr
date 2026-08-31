# REPOSITORY BASELINE

> **Current authority (2026-08-17):** This baseline is historical where it conflicts with `AUTHORITATIVE_CONTINUATION_AUDIT.md`. Re-check Git, source, and command output before relying on any count or status below.

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr
**Head commit:** 9fdd060
**Branch:** master

---

## 1. GIT BASELINE

| Property | Value |
|----------|-------|
| Repository root | C:\Projects\zylforge-mr |
| Current branch | master |
| HEAD commit | 9fdd060 |
| Latest tag | phase-1-complete |
| Total commits visible | 2 |
| Modified files | 7 |
| Untracked files/folders | 50+ |

**Modified files (relative to HEAD):**
- apps/desktop/index.html
- apps/desktop/package-lock.json
- apps/desktop/package.json
- apps/desktop/src-tauri/src/main.rs
- apps/desktop/src/main.ts
- apps/desktop/tsconfig.json
- apps/desktop/vite.config.ts

**Important untracked directories:**
- apps/desktop/src/ (React scaffold)
- docs/architecture/
- docs/audit/
- docs/design/
- docs/integrations/
- docs/roadmap/
- .cline/skills/
- .claude/skills/

---

## 2. CODE METRICS

### Rust
| Metric | Value |
|--------|-------|
| Workspace members | 3 |
| Crates | kernel, step-parser, desktop/src-tauri |
| Test result | 20 passed, 0 failed |

### Frontend
| Metric | Value |
|--------|-------|
| Framework | React 19 (scaffolded), vanilla TS (active) |
| Package manager | npm |
| TypeScript build | FAILED (3 errors) |
| Component files | 60+ |
| Context files | 4 |
| Help components | 17 |

### Documentation
| Metric | Value |
|--------|-------|
| docs/architecture | 5 files |
| docs/audit | 12 files |
| docs/design | 15 files |
| docs/integrations | 1 file |
| docs/roadmap | 1+ files |

---

## 3. DEPENDENCY BASELINE

### Rust (Cargo.toml workspace)
| Dependency | Version | Purpose |
|------------|---------|---------|
| serde | 1.0 | Serialization |
| serde_json | 1.0 | JSON |
| thiserror | 1.0 | Error handling |
| anyhow | 1.0 | Error handling |
| automerge | 0.5 | CRDT sync |
| uuid | 1.8 | IDs |
| log | 0.4 | Logging |
| env_logger | 0.11 | Logging |

### Frontend (apps/desktop/package.json)
| Dependency | Version | Purpose |
|------------|---------|---------|
| react | ^19.0.0 | UI framework |
| react-dom | ^19.0.0 | DOM renderer |
| react-router-dom | ^6.22.0 | Routing |
| zustand | ^4.5.0 | State management |
| @tanstack/react-query | ^5.0.0 | Data fetching |
| react-hook-form | ^7.50.0 | Forms |
| @tauri-apps/api | ^2.0.0 | Tauri IPC |
| vite | ^5.0.0 | Bundler |
| typescript | ^5.2.2 | Type checking |

---

## 4. TEST BASELINE

| Suite | Command | Result |
|-------|---------|--------|
| Rust workspace | `cargo test --workspace` | 20/20 PASSED |
| Frontend build | `npm run build` | FAILED (3 TS errors) |
| Frontend tests | None configured | NOT PRESENT |

---

## 5. UI BASELINE

| Screen | Route | Status | Implementation |
|--------|-------|--------|----------------|
| Geometry/AI workspace | / | ACTIVE | inline HTML + main.ts |
| Application Shell | /app | SCAFFOLDED | React component exists, not mounted |
| Help (17 screens) | Various | SCAFFOLDED | Components exist, not routed |
| All other registry screens | Various | PLANNED | No component files |

**Actual reachable UI states:**
1. `/` — landing/workspace (inline HTML)
2. `/app` — application shell (React scaffold, unreachable from index.html)
3. Preview mode banner in browser
4. 17 help components exist but have no routes

---

## 6. SKILL BASELINE

| Location | Count | Type |
|----------|-------|------|
| .cline/skills/ | 15 | ZylForge custom |
| .claude/skills/ | 22 | Microsoft / TestSprite |
| .agents/skills/ | 20 | Microsoft |
| agent/skills/ | 20 | Microsoft |
| .kilocode/skills/ | 43 | Global Kilo |
| .opencode/skills/ | 15 | OpenCode / Stitch |

---

## 7. MCP BASELINE

| MCP | Configuration | Status |
|-----|--------------|--------|
| TestSprite | opencode.json | Configured, not verified connected |
| Filesystem | Built-in | Available |
| Git | Built-in | Available |
| Web | Built-in | Available |
| Figma | None | NOT CONFIGURED |
| Stitch | None | NOT CONFIGURED |
| Playwright | None | NOT CONFIGURED |
| GitHub | None | NOT CONFIGURED |

---

## 8. SECURITY BASELINE

| Check | Status | Evidence |
|-------|--------|----------|
| Secrets in source | CLEAN | No API keys found in repo |
| .gitignore | PRESENT | Standard ignore file |
| API key exposure | NONE | No OPENAI_API_KEY, FIGMA tokens, etc. |
| console.log leakage | 3 instances | SignIn, SignUp, SSOConfiguration |
| MCP secrets | NONE | No MCP config with secrets present |

---

## 9. DESIGN BASELINE

| Artifact | Status |
|----------|--------|
| DESIGN_SYSTEM_SPEC.md | PRESENT (801 lines) |
| Colors defined | YES (#0b0e14, #00b4d8, #ffffff, #94a3b8) |
| Typography defined | YES (Inter, JetBrains Mono) |
| Spacing defined | YES |
| Engineering states defined | YES |
| Semantic tokens enforced | PARTIAL (spec exists, inline HTML hard-codes values) |

---

## 10. EDUCATION / INSTITUTIONAL BASELINE

| Domain | Status |
|--------|--------|
| Education docs | PRESENT (EDUCATION_UX_ARCHITECTURE.md, EDUCATION_BASELINE.md) |
| Education backend | ABSENT |
| Institutional docs | PRESENT (INSTITUTIONAL_UX_ARCHITECTURE.md) |
| Institutional backend | ABSENT |
| Education UI components | NOT PRESENT |
| Institutional UI components | NOT PRESENT |

---

## 11. CONTRADICTIONS vs PREVIOUS BASELINE (2026-08-16)

| Previous Claim | Current Evidence | Delta |
|----------------|------------------|-------|
| `.cline/` absent | `.cline/skills/` has 15 skills | NEW |
| `.clinerules` absent | Still absent | SAME |
| `.vscode/` absent | Still absent | SAME |
| No MCP config | `opencode.json` has TestSprite | NEW |
| components/ empty | 60+ component files | NEW |
| 0 files match "unreal" | Still 0 | CONFIRMED |
| 20/20 tests passing | Still 20/20 | CONFIRMED |
