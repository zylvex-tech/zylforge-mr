# Desktop Runtime Commissioning Matrix — September 2026

> **Purpose.** This matrix tracks ACTUAL runtime observations when launching and exercising the ZylForge desktop app. It does NOT record source code inspection — every journey must be tested by running the real built application against a real kernel. Fill the Observed / Evidence / Status columns only after hands-on execution.

## Methodology

1. **Build** the desktop app from the current branch (`pnpm build && pnpm tauri build`).
2. **Launch** the resulting binary on the target platform.
3. Execute each journey **in order** (D01 → D16) and record the result.
4. **Evidence** must be one of: screenshot filename, file hash, or verbatim terminal output.
5. **Status** values: `NOT TESTED` · `PASS` · `FAIL` · `BLOCKED` (with reason).

## Commissioning Matrix

| ID | Journey | Build | Launch | Action | Expected Result | Observed | Evidence | Status |
|----|---------|-------|--------|--------|-----------------|----------|----------|--------|
| D01 | Launch application | | | Open desktop app | App window appears with UI | | | NOT TESTED |
| D02 | Create project | | | File > New Project | New project created | | | NOT TESTED |
| D03 | Open project | | | File > Open Project | Project loads with geometry | | | NOT TESTED |
| D04 | Save | | | Ctrl+S | Project saved to disk | | | NOT TESTED |
| D05 | Reopen | | | Close and reopen project | State restored | | | NOT TESTED |
| D06 | Import STEP | | | Import .step file | Geometry appears in viewport | | | NOT TESTED |
| D07 | Inspect geometry | | | Click entity in viewport | Entity highlighted, properties shown | | | NOT TESTED |
| D08 | Modelling operation | | | Create/modify geometry | Operation completes, result visible | | | NOT TESTED |
| D09 | Materials catalogue | | | Open materials panel | Material list loads | | | NOT TESTED |
| D10 | Export STEP | | | Export as .step | Valid STEP file created | | | NOT TESTED |
| D11 | Export IGES | | | Export as .iges | Valid IGES file created | | | NOT TESTED |
| D12 | Undo/Redo | | | Ctrl+Z / Ctrl+Y | State correctly reverted/reapplied | | | NOT TESTED |
| D13 | Simulation entry | | | Open simulation panel | Simulation UI loads | | | NOT TESTED |
| D14 | Manufacture entry | | | Open manufacturing panel | Manufacturing UI loads | | | NOT TESTED |
| D15 | ZylMind | | | Open AI assistant | ZylMind panel loads, accepts input | | | NOT TESTED |
| D16 | Evidence surface | | | Check audit trail | Tool executions recorded | | | NOT TESTED |

## Test Environment

| Field | Value |
|-------|-------|
| Platform | |
| App version | 0.1.0 |
| Build commit | |
| Test date | |
| Tester | |
