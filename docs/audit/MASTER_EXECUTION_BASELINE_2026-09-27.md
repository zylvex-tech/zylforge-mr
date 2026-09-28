# Master execution baseline — 2026-09-27

## Identity and protection

- Repository: `C:\projects\zylforge-mr`; branch: `main`; HEAD: `49c5abe`.
- Protected pre-existing work: 191 tracked modified files, untracked files, `stash@{0}`, and all `apps/web` changes. No destructive Git operation, commit, push, merge, deployment, signing, or publishing was performed.
- This record supersedes historic totals unless a command below reproduces them on this dirty worktree.

## Current capability truth

| Capability | State | Current evidence |
|---|---|---|
| CAD-003 Corner Rectangle | TESTED | Focused desktop tests create four line entities, horizontal/vertical and dimensional constraints, reject degenerate/reversed drags, and exercise sketch-context persistence. Installed journey remains UNVERIFIED. |
| CAD-009 Cut Extrude | TESTED | Kernel persistence/reopen pocket regression and capability gate pass; desktop contract test passes. Installed measurement journey remains UNVERIFIED. |
| CAD-013 Geometric Workplanes | NOT_IMPLEMENTED | Existing workplane support is metadata/reference state, not a persisted geometric plane with sketch attachment. |
| SYS-001 engineering telemetry | NOT_IMPLEMENTED | No complete stable-ID event schema and emission chain was found. |
| AI Engineer foundation | UNVERIFIED | Dirty-tree attachment/session/provider work exists but has no current end-to-end evidence. Vision is UNVERIFIED. |
| Desktop frontend production bundle | TESTED | `npm run build` completed 2026-09-27. |
| Installable candidate | UNVERIFIED | Tauri build began but no current completion record or new installer artifact was observed. |

## Reproduced verification

- `npm test -- --reporter=verbose src/domain/modelling.test.ts`: 1 file, 52 tests passed.
- `node .\\node_modules\\vitest\\vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false --reporter=verbose src/components/engineering/SketchCanvas.test.tsx src/components/engineering/SketchScreen.test.tsx`: 2 files, 10 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported existing dynamic-import and chunk-size warnings.

No workspace-wide Rust total, installed desktop journey, or runtime measurement is recorded as passed by this baseline.
