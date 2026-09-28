# Forensic Baseline — 2026-09-26

## Scope and method

This record freezes the repository state observed before any current-wave CAD implementation. It is based on commands run on the working tree, not on prior audit assertions. No production source, configuration, claim matrix, registry, or existing audit document was modified while gathering this baseline.

## Repository identity

| Field | Observed value |
|---|---|
| Repository | `C:\Projects\zylforge-mr` |
| Branch | `main` |
| HEAD | `49c5abe` — `feat(learn): ZylForge Learn architecture + Mechanical Design Foundations` |
| Upstream relation | `main...origin/main [ahead 2]` |
| Stash | `stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands` |
| Staged files | 0 |
| Modified tracked files | 185 |
| Untracked files | 109 |
| Total porcelain entries | 278 |

The tree is materially dirty. Existing edits span desktop Rust/TypeScript, kernel Rust, documentation, and `apps/web`. They are pre-existing for this baseline and must be preserved. In particular, do not modify the listed existing dirty areas merely to pursue CAD-003, CAD-009, or CAD-013.

## Execution environment

| Probe | Result |
|---|---|
| `cmd /c exit 0` | exit 0; no output |
| `powershell -NoProfile -Command '$PSVersionTable.PSVersion'` | PowerShell 5.1.26100.9444 |
| `cmd /c cd` | `C:\Projects\zylforge-mr` |
| `.git/config` credential-marker scan | no marker found; values were not printed |

The first double-quoted PowerShell version probe was altered by the outer command-host interpolation and failed before the child command was evaluated. The literal-argument repeat above succeeded.

## Observed project structure and test configuration

The Rust workspace has five member crates: `kernel`, `step-parser`, `release-verifier`, `daemon`, and the Tauri desktop crate. The root workspace version is `0.1.0`; `cadrum` is patched to the vendored `vendor/cadrum-0.8.16` path.

`apps/desktop` configures:

- `npm run lint` → `tsc --noEmit`
- `npm test` → `vitest run --pool=threads --maxWorkers=1 --fileParallelism=false`
- `npm run build` → `tsc && vite build`

The Tauri configuration uses `apps/desktop/src-tauri`, WebView dev URL `http://127.0.0.1:1420`, and the `zylforge-step-parser` sidecar.

## Fresh validation results

| Command | Tree | Result | Evidence / limitations |
|---|---|---|---|
| `cargo check --workspace --locked` | current dirty tree | PASS, exit 0 | Run with `CARGO_TARGET_DIR` outside the repository. Duration: 14m01s. Warnings: unused `CsrMatrix::new`; unused `FeaAnalysisRequest.loads`/`constraints`; unused `CamGcodeRequest.coolant`. This is compilation evidence only. |
| `npm run lint` | current dirty tree | PASS, exit 0 | `tsc --noEmit`; no emitted output. |
| `npm test` | current dirty tree | BLOCKED, exit 1 before collection | Vitest could not load `vitest.config.ts`: Node/Vite reported `spawn EPERM` during dependency resolution. No test files ran; no test total is available. |
| Desktop production build | not run | UNVERIFIED | `npm run build` would emit repository build output. It was not run during the no-repository-mutation baseline. |
| Cargo workspace tests | not run | UNVERIFIED | Historical audit totals are not current-tree evidence. |
| Installed desktop journey | not run | UNVERIFIED | No installed-app evidence was gathered in this baseline. |

## Reconciliation: source and existing evidence

The following existing documents were inspected: `G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md`, `G1_CLOSURE_AND_G2_HANDOVER_2026-09-23.md`, `G2_CAPABILITY_MATRIX.md`, `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`, runtime/AI commissioning reports, UI defects, and the Public Claim Matrix. Their historical captures and totals are not promoted to current-tree status by this record.

Source observations relevant to the proposed CAD wave:

| Area | Observed source/evidence | Baseline state |
|---|---|---|
| CAD-003 rectangle sketch tool | `SketchTool` was documented as lacking a rectangle variant. The UI rectangle found in `ModellingPanel.tsx` is a parameterised extrude profile, not a sketch-canvas operation. Kernel rectangle constraints/tests and profile extrusion support exist, but do not establish a UI rectangle tool. | NOT IMPLEMENTED as a verified sketch tool; no current runtime evidence. |
| CAD-009 cut-extrude | `chatStore.ts` exposes `extrude_profile` and a separate `boolean_active` subtraction proposal. Existing audit evidence records no `CutExtrude` operation variant. | NOT IMPLEMENTED as a dedicated operation; boolean subtraction is a separate path and is not equivalent evidence. |
| CAD-013 workplanes | Existing G2 evidence describes `CreateWorkPlane` as metadata-only and not an OCCT modelling surface. | PARTIAL at most; real sketch/feature use is UNVERIFIED. |
| AI proposal/approval chain | Source contains proposal, approval, isolated-worker, volume, and provenance surfaces. | Source present; end-to-end runtime status UNVERIFIED in this baseline. |
| AI image understanding | Attachment/provenance source surfaces exist. | UNVERIFIED; no provider/image runtime test was performed. |
| Telemetry | Telemetry/provenance/audit-related source references exist. | UNVERIFIED as a complete structured SYS-001 event model and runtime chain. |

## Known blockers and unverified claims

1. Frontend unit testing is blocked by host/process permission failure (`spawn EPERM`), before collection.
2. Current workspace test totals are unknown; historical counts in audit documents do not certify this dirty tree.
3. No installed-app journey was run. No capability may be labelled runtime verified, commissioned, or publicly claimable from this baseline.
4. The feature/authorship persistence gap described in the existing G2 material remains a claim requiring fresh source and test analysis before any persistence change.
5. The canonical 110-operation registry does not exist at the repository root as of this baseline; its creation is proposed work, not evidence of operation implementation.

## Proposed next scope, not yet authorized or implemented

1. Design and implement only the smallest real CAD-003 rectangle sketch path after reconciling the dirty sketch-related edits.
2. Design and implement a distinct CAD-009 kernel-backed cut-extrude path, rather than re-labelling generic boolean subtraction.
3. Determine the smallest genuine CAD-013 workplane subset usable by sketches/features; preserve metadata-only behavior until replaced with tested geometry support.
4. Define the 110-row canonical registry from verified source and documented product decisions, using PROPOSED for unresolved names and no public-claim promotion.

## Deliberately untouched

- All pre-existing modified and untracked files.
- `docs/website/PUBLIC_CLAIM_MATRIX.md`.
- Existing capability matrices, commissioning reports, and evidence ledgers.
- `apps/web`, deployment, DNS, hosting, and public site configuration.
- Git history, stashes, branches, remote state, and tracked build artifacts.

