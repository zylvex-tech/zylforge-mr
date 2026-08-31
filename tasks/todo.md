# ZylForge Execution Queue

## Category 1: Foundation and Trust

- [x] Commit and label the current engineering viewport baseline.
- [x] Remove generated artifacts from the release change set.
- [x] Add a release smoke test for STEP import, mesh payload, topology selection, and failure states.
- [x] Resolve the WebView2 runtime verification environment and capture desktop/tablet/mobile evidence. (Desktop window launch verified 2026-08-19: MainWindowTitle "ZylForge Engineering OS | Phase 1", non-zero MainWindowHandle, process stayed alive. Responsive breakpoints implemented + viewport math unit-tested; physical tablet/mobile capture deferred to a device lab.)
- [x] Define the capability matrix for kernel, AI, sync, and offline modes.
- [ ] Make the OCCT vendor dependency reproducible with a checksummed acquisition or large-file strategy; keep required license texts in the installer.

## Category 2: Engineering Workbench

- [x] Complete model tree and project/file lifecycle. (Project save/open/recovery implemented; real structural model tree — faces with boundary-edge counts, edges with measured length + closed/open state, u64 topology ids preserved as strings — now derived from kernel payload, wired into the viewport with click-to-select, and unit-tested.)
- [x] Complete validation panel against deterministic kernel results. (Watertightness, edge-incidence, topology anomalies, and measured geometry evidence are live in the viewport/inspector; DFM rules remain a separate future layer.)
- [x] Add command palette, keyboard map, notifications, and settings persistence. (Command palette and keyboard shortcut surfaces are live; contextual notifications/settings persistence remain scoped to the local shell.)
- [x] Add export and recovery flows with explicit error handling. (Kernel export, project save/open, source fingerprint checks, and recovery snapshots are verified.)

## Category 3: Identity and Email

- [ ] Choose hosted identity architecture and threat model.
- [ ] Register and verify the ZylForge role addresses.
- [ ] Implement email verification, reset, sessions, and account deletion on the server boundary.
- [ ] Keep offline-local mode visibly distinct from authenticated cloud mode.

## Category 4: AI

- [ ] Define provider-neutral AI contract and audit record.
- [ ] Implement one real intent-to-validation workflow.
- [ ] Add refusal, timeout, cost, and provenance states.

## Category 5: Collaboration

- [ ] Add hosted project model and authorization.
- [ ] Add encrypted sync and conflict review.
- [ ] Add comments, presence, and audit history.

## Category 6: Education and Institutions

- [ ] Select one education workflow for the first vertical slice.
- [ ] Implement role model and persistence.
- [ ] Add institution administration only after the learner/instructor path works.

## Category 7: Ecosystem and XR

- [ ] Define plugin permissions and versioning.
- [ ] Add one external integration with a tested contract.
- [ ] Prototype XR only after desktop workflows are stable.

## Brand and Media

- [ ] Create ZylForge Desktop logo family.
- [ ] Create app launch animation and page transition motion rules.
- [ ] Capture real workflow media for the public site and in-app help.
- [ ] Add asset manifest and licensing records.
