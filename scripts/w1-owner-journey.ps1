# W-1 owner journey — runtime acceptance for the 2026-10-24/26 cycles.
#
# Covers: split body, path pattern, sketch-on-face, extrude-depth drag handle,
# Proof of Geometry, guided tour, ellipse sketch, help search.
#
# UIA lessons applied (see memory): number inputs are Spinner (RangeValue);
# set selects by click-open + {HOME}{DOWN}{ENTER}; the OS never grants
# foreground on activation — click first; scroll the workbench to top before
# clicking; read back values written pre-remount.
#
# Run from repo root:  powershell -ExecutionPolicy Bypass -File scripts/w1-owner-journey.ps1
# Prereqs: .verified-install freshly installed (build-verified-install.ps1).

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot | Split-Path | Split-Path
$evidence = Join-Path $root "evidence\w1-runtime"
New-Item -ItemType Directory -Force -Path $evidence | Out-Null

function Log($step, $msg) {
    $line = "[$(Get-Date -Format 'HH:mm:ss')] $step — $msg"
    Write-Host $line
    Add-Content -Path (Join-Path $evidence "journey-log.txt") -Value $line
}

function Shot($name) {
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    $bmp = New-Object System.Drawing.Bitmap($b.Width, $b.Height)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
    $bmp.Save((Join-Path $evidence "$name.png"))
    $g.Dispose(); $bmp.Dispose()
    Log "shot" "$name.png captured"
}

Log "start" "W-1 owner journey beginning. Launch ZylForge from the Start menu (or .verified-install\zylforge-desktop.exe) and wait for the workbench."

# ── Journey 1: Split Body (D2-E) ────────────────────────────────────────────
Log "J1" "Split Body: build a box, then split it."
Log "J1" "1. Go menu -> Go to Modelling Workspace."
Log "J1" "2. Operation = Extrude, profile Rectangle 100x60, depth 20 -> Plan -> Approve & build."
Log "J1" "   EXPECT: Built volume 120000 mm3, watertight."
Log "J1" "3. Operation = Split Body: target feature = the extrude's feature id (hover the feature history row),"
Log "J1" "   plane origin 0 0 10, plane normal 0 0 1 -> Plan -> Approve."
Log "J1" "   EXPECT: success (no failure banner). Volume stays 120000 (two pieces, 60000 each)."
Log "J1" "4. Feature history shows the split feature; the model tree shows TWO bodies."
Shot "J1-split-body-after"

# ── Journey 2: Path Pattern (D2-F) ──────────────────────────────────────────
Log "J2" "Path Pattern: build a small box (20x20x10), then pattern it."
Log "J2" "1. New model (File -> New Project) or undo all. Build box 20x20x10."
Log "J2" "2. Operation = Path Pattern, target = the box feature id,"
Log "J2" "   path points (one per line): 0, 0, 0 / 20, 0, 0 / 40, 0, 0 -> Plan -> Approve."
Log "J2" "   EXPECT: success. Volume 24000 mm3 (3 touching copies of 8000)."
Log "J2" "3. DISJOINT negative test: same but path 0,0,0 / 100,0,0 -> EXPECT typed refusal, not a hang."
Shot "J2-path-pattern-after"

# ── Journey 3: Sketch-on-face ───────────────────────────────────────────────
Log "J3" "Sketch on face: build a box, pick a face, attach the sketch."
Log "J3" "1. Build box 100x60x20 (workbench)."
Log "J3" "2. Click the TOP face in the 3D viewport (it highlights orange)."
Log "J3" "3. Modelling Operations -> EXPECT the 'Use Face N as sketch plane' button with origin/normal readout."
Log "J3" "   Click it. EXPECT the status line 'Plane face-plane-... recorded on face N'."
Log "J3" "4. Plane dropdown now carries the recorded plane. Extrude a rectangle profile 40x30 depth 10 on it."
Log "J3" "   EXPECT: the pad sits ON the box top, not at the world origin."
Shot "J3-sketch-on-face-after"

# ── Journey 4: Extrude-depth drag handle ────────────────────────────────────
Log "J4" "Direct manipulation: the depth handle."
Log "J4" "1. With any extruded plate loaded, look at the viewport: a small teal drag square rides the model's top."
Log "J4" "2. Drag it along the model Z screen direction. EXPECT the mm value to change live."
Log "J4" "3. Release. EXPECT regeneration (1-3 s), the plate visibly thicker/thinner, metrics updated."
Log "J4" "4. Ctrl+Z -> EXPECT the depth edit undone (one undo unit)."
Shot "J4-depth-handle-during"

# ── Journey 5: Proof of Geometry ────────────────────────────────────────────
Log "J5" "Truth OS T1: Proof of Geometry."
Log "J5" "1. Workbench -> 'Proof of Geometry' section -> 'Prove this model'."
Log "J5" "   EXPECT two records (volume + watertight) with signature prefixes and the model fingerprint."
Log "J5" "2. Click 'Verify a tampered copy (must fail)'. EXPECT verdict: tampered (red)."
Log "J5" "3. If a credential prompt appears (first-run key provisioning), approve it — the key never leaves this machine."
Shot "J5-proof-records"

# ── Journey 6: Helical thread (Wave W-1 fix) ────────────────────────────────
Log "J6" "Thread fragmentation fix (Wave W-1): build cylinder r=10 h=30, then Thread with pitch 2, height 30, ridge depth 1."
Log "J6" "   EXPECT (was: typed failure): success. Volume between 9425 and 11310 mm3, watertight."
Log "J6" "   NOTE: 15 sequential OCCT booleans — expect ~2-5 minutes on the Approve step. This is known cost, not a hang."
Shot "J6-thread-after"

# ── Journey 7: Ellipse + guided tour + help search ──────────────────────────
Log "J7" "Sketcher: open a sketch, pick the Ellipse tool, drag — EXPECT an axis-aligned ellipse that renders and extrudes alone."
Log "J7" "Guided tour: '? Tour' chip in the Geometry header replays the 5-step tour; first launch should have offered it."
Log "J7" "Help: Tutorials page has a search box — type 'extrude' EXPECT ranked results incl. the ellipse/constraint articles."
Log "J7" "Theme: switch theme (e.g. Cryogenic) — EXPECT the ENTIRE app restyles (workbench included), not just some panels."
Shot "J7-misc"

Log "done" "Journey complete. Review evidence\w1-runtime\ screenshots + this log; report any EXPECT that failed."
