# ZylForge MR — UI/UX Toolchain and Forensic Continuation Audit

**Date:** 2026-08-17  
**Repository:** `C:\Projects\zylforge-mr`  
**Mode:** Phase 0–2 audit only; no product source implementation performed in this pass

## 1. Direct verdict

The current repository remains a mixed milestone state:

- The Rust/OCCT geometry foundation is verified working.
- The React/Tauri application shell builds successfully.
- The Phase 2I institutional-context slice is present and has focused tests.
- Education, institutional, menu, Help, authentication, and XR surfaces are primarily scaffolded.
- Six-theme support is not implemented. Only Core/dark and Light are currently represented.
- Semantic `--zf-*` tokens are not implemented.
- `apps/desktop/src/main.ts` remains a 423-line duplicate vanilla runtime even though `main.tsx` is the active entrypoint.
- Stitch, Figma, Playwright, GitHub, FreeCAD, and Fusion 360 are not verified as connected.

No UI implementation batch was started because the user explicitly required audit first.

## 2. Fresh repository evidence

| Item | Result |
|---|---|
| Root | `C:\Projects\zylforge-mr` |
| Branch | `master` |
| HEAD | `9fdd060` |
| Modified tracked files | 7 |
| Untracked Git entries | 21 status entries/directories |
| Protected repository | Existence checked only; not used or modified |
| Rust workspace | 3 members: kernel, parser, Tauri backend |
| Frontend entrypoint | `index.html → src/main.tsx → App.tsx` |
| Tauri frontendDist | `../dist` |
| Tauri CSP | `null` |

## 3. Fresh verification evidence

### Rust

```text
cargo test --workspace
20 passed, 0 failed
```

### Frontend type/build

```text
npx tsc --noEmit
exit 0

npm run build
✓ 91 modules transformed.
✓ built successfully
```

### Frontend tests

```text
npm test
Test Files  1 passed
Tests       13 passed
```

The 13 tests cover the institutional-context domain and provider update/reload behavior. This is focused evidence, not full application/browser proof.

### TestSprite

```text
testsprite --version
0.6.0

testsprite auth status
passed

testsprite project list --output json
items: []
```

Status: **AUTHENTICATED BUT NO PROJECT CONFIGURED**. No TestSprite test was run.

## 4. Skills

### Current project-local skill files

15 `.cline/skills/*/SKILL.md` files are present:

```text
zylforge-ai
zylforge-audit
zylforge-collaboration
zylforge-core
zylforge-design-system
zylforge-education
zylforge-engineering
zylforge-figma
zylforge-institutional
zylforge-mcp
zylforge-qa
zylforge-security
zylforge-stitch
zylforge-uiux
zylforge-xr
```

### Usability classification

| Group | Status |
|---|---|
| ZylForge skill files | AVAILABLE |
| ZylForge audit/core/design/engineering/education skills | READ and usable as documentation |
| Stitch-dependent OpenCode skills | AVAILABLE but BLOCKED by missing Stitch MCP |
| Figma-dependent skills | AVAILABLE but BLOCKED by missing Figma MCP |
| TestSprite skills | AVAILABLE; CLI authenticated but project absent |
| Playwright-dependent QA skills | AVAILABLE as instructions; runtime NOT VERIFIED |
| Global skill totals | NOT RE-INVENTORIED in this pass |

No duplicate skills were created or modified.

## 5. MCP capability matrix

| MCP/tool | Configuration | Auth | Invocation | Status |
|---|---|---|---|---|
| Filesystem/terminal | Hermes built-in | N/A | Used | CONNECTED |
| Git | Hermes built-in | N/A | Used | CONNECTED |
| Web/browser | Hermes capability | N/A | Browser attach previously blocked by approval | PARTIAL / NOT FULLY VERIFIED |
| TestSprite | `opencode.json` | Authenticated | CLI preflight/list used | NO PROJECT |
| Stitch | None | Unset | None | BLOCKED |
| Figma | None | Unset | None | BLOCKED |
| Playwright | No executable found | N/A | None | NOT INSTALLED / UNVERIFIED |
| GitHub | None | Unset | None | BLOCKED |
| FreeCAD | None | N/A | None | NOT VERIFIED |
| Fusion 360 | None | N/A | None | NOT VERIFIED |
| Unreal | None | N/A | None | FUTURE / NOT PRESENT |

No MCP was connected or configured during this audit because the required configuration/credentials were not already available for those services.

## 6. Current UI architecture

Active runtime:

```text
index.html
  -> src/main.tsx
  -> App.tsx
  -> HashRouter
  -> providers
  -> ApplicationShell
  -> routed screens
  -> Tauri IPC
  -> Rust/OCCT
```

Current counts:

- 49 TSX files, including the new test file.
- 3 TypeScript files.
- 50 `<Route>` declarations.
- 17 Help components.
- 61 education registry definitions.

### Duplicate runtime

`apps/desktop/src/main.ts` is still a complete 423-line vanilla workbench. `index.html` loads `main.tsx`, so the React runtime is active, but the old implementation has not been retired.

Status: **ARCHITECTURAL DEBT / DEFERRED PHASE 2J**.

## 7. First interaction and contexts

`IntentDiscovery.tsx` now calls:

- `setExperienceLevel`
- `setCurrentRole`
- `setInstitutionalContext`
- `setWorkspaceRequirement`

The Phase 2I implementation added:

```text
src/domain/institutionalContext.ts
src/contexts/InstitutionalContext.tsx
```

The context is separate from authentication, role, workspace identity, and capability state.

Status: **PARTIAL, FOCUSED-TESTED**.

Remaining limitation: no browser-level click/reload test has exercised the complete `/welcome` flow.

## 8. Theme audit

### Current implementation

`styles.css` contains:

- one dark root theme
- one `[data-theme="light"]` override
- direct variables such as `--bg`, `--panel`, `--text`, and `--accent`

`main.tsx` directly reads `localStorage` key `zf-theme`.

### Missing

- Six-theme provider
- Theme domain type
- Theme selector for six themes
- Semantic `--zf-*` tokens
- Theme persistence tests
- Theme independence tests
- Cross-theme accessibility tests

Status: **PARTIAL CURRENT DARK/LIGHT; SIX-THEME FOUNDATION NOT IMPLEMENTED**.

The six-theme design direction is documented in:

```text
docs/design/ZYLFORGE_UIUX_DIRECTION.md
```

## 9. Menu and Help audit

### Menus

The current application menu contains all nine required top-level menus:

```text
File
Edit
Selection
View
Go
Run
Tools
Window
Help
```

Many commands are intentionally `PLANNED`, `BACKEND_REQUIRED`, or `SCAFFOLDED`.

Status: **SOURCE-PRESENT; RUNTIME INTERACTION NOT BROWSER-VERIFIED**.

### Help

17 Help components are imported/routed in `App.tsx`.

Status: **SOURCE-ROUTED SCAFFOLD**.

The Help surfaces do not yet constitute a complete contextual knowledge system linked to geometry, experiments, and assessments.

## 10. Education audit

Education registry and screen scaffolding exist for:

- Education home
- Students
- Lecturers/instructors
- Courses
- Labs
- Assignments
- Assessments
- Progress/grades
- Departments
- Curriculum
- Institutional administration
- Licensing
- Analytics

Status:

- UI/registry: **SCAFFOLD**
- Education backend: **NOT IMPLEMENTED**
- Interactive engineering learning loop: **PARTIAL**
- XR/immersive learning: **FUTURE**

## 11. Authentication/security audit

Authentication remains local/demo scaffolding.

- Sign-in/sign-up: simulated.
- SSO: scaffolded.
- Password reset/email verification: simulated.
- Roles/capabilities: client/local state.
- LocalStorage: not a security boundary.
- Server-side authorization: not present in this repository.
- Tauri CSP: disabled via `csp: null`.

Status: **NOT PRODUCTION SECURE**.

## 12. Documentation reconciliation

The authoritative current documents are now:

```text
docs/audit/TOOLCHAIN_STATUS.md
docs/audit/AUTHORITATIVE_CONTINUATION_AUDIT.md
docs/design/ZYLFORGE_UIUX_DIRECTION.md
docs/architecture/INSTITUTIONAL_CONTEXT_ARCHITECTURE.md
docs/audit/MCP_CAPABILITY_MATRIX.md
docs/audit/SKILL_INVENTORY.md
docs/audit/SCREEN_REGISTRY_CURRENT_AUDIT.md
```

Older audits remain in the repository but contain historical claims. In particular, documents stating that the vanilla frontend is still active or that the React build fails are superseded by current source/build evidence.

## 13. Phase 0–2 decision

Phase 0–2 is complete for this pass:

- Toolchain discovered.
- Skills inventoried from the filesystem.
- MCPs classified from configuration and invocation evidence.
- Repository and UI architecture audited.
- Theme, first interaction, menu/help, education, auth, and screen state reconciled.
- Required evidence documents written.

No product implementation was started.

## 14. Proposed next implementation batch

The smallest safe next batch is **Theme Foundation**, but only after explicit approval:

1. Add an authoritative theme type/provider.
2. Migrate current Core and Light values into semantic `--zf-*` tokens.
3. Add six theme token sets without redesigning every component.
4. Add persistence/independence tests.
5. Keep current rendering stable.
6. Defer visual polish and full theme selector until the token seam is verified.

The duplicate vanilla runtime retirement remains a separate Phase 2J batch and should not be combined with theme migration without a separate review.
