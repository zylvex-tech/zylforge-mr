# d14-journey-phase1.ps1 - the D1.4 runtime journey, part 1 (v2):
# create -> constrain -> solve -> trim -> extend -> split -> offset -> mirror
# -> transform (rotate + stretch) -> fillet -> pattern -> inspect.
# Every step logs counters + the solve-status line + any edit refusal message.
# NOTE: ASCII only - Windows PowerShell 5.1 misparses UTF-8 punctuation.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "attached; window rect: $($root.Current.BoundingRectangle)"

function Evidence($root) {
  return ("{0} | status: {1} | msg: {2}" -f (Read-CountersD14 $root), (Get-StatusTextD14 $root), (Get-EditMessageD14 $root))
}

function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! STEP FAILED: $name : $($_.Exception.Message)" }
}

# -- Navigate to the 2D Sketch route ------------------------------------------
Step "navigate to 2D Sketch" {
  $go = Find-ByNameD14 $root "Go"
  if (-not $go) { throw "no Go menu trigger" }
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 600
    $nav = Find-ByNameContainsD14 $root "Go to Sketch"
    if ($nav) { Log-Step "keyboard attempt $i : menu open" }
  }
  if (-not $nav) { throw "could not open the Go menu" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
}

Dump-TreeD14 $root "$EvidenceDir\phase1-sketch-route-tree.txt"
Set-CanvasOriginFromButton $root "Rect Rectangle"
Log-Step "start: $(Evidence $root)"
Save-ScreenShotD14 "$EvidenceDir\step01-sketch-route.png" $proc

# -- Create --------------------------------------------------------------------
Step "create: base line (drag)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Line")
  Canvas-DragD14 60 80 250 80
  Log-Step "after line: $(Evidence $root)"
}

Step "create: rectangle (inference)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Rectangle")
  Canvas-DragD14 60 130 220 250
  Log-Step "after rectangle: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step02-created.png" $proc

# -- Constrain + observe solver/DOF state --------------------------------------
Step "solve + observe DOF/status" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Solve")
  Start-Sleep -Seconds 2
  Log-Step "after solve: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step03-solved.png" $proc

# -- Trim ------------------------------------------------------------------------
Step "SKETCH-014 trim (crossing line trimmed at the bottom edge)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Line")
  Canvas-DragD14 80 140 210 245
  Log-Step "crossing line: $(Evidence $root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Trim")
  Canvas-ClickD14 208 238
  Start-Sleep -Milliseconds 600
  Log-Step "after trim: $(Evidence $root)"
}

# -- Extend ----------------------------------------------------------------------
Step "SKETCH-015 extend (stub reaches the left edge)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Line")
  Canvas-DragD14 25 180 48 180
  Log-Step "stub: $(Evidence $root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Extend")
  Canvas-ClickD14 46 180
  Start-Sleep -Milliseconds 600
  Log-Step "after extend: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step04-trim-extend.png" $proc

# -- Split -----------------------------------------------------------------------
Step "SKETCH-016 split (top edge midpoint)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Split")
  Canvas-ClickD14 140 130
  Start-Sleep -Milliseconds 600
  Log-Step "after split: $(Evidence $root)"
}

# -- Offset ----------------------------------------------------------------------
Step "SKETCH-017 offset (bottom edge, dist 5)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
  Canvas-ClickD14 140 250
  Start-Sleep -Milliseconds 300
  Log-Step "selected bottom edge: $(Evidence $root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Offset")
  Start-Sleep -Milliseconds 800
  Log-Step "after offset: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step05-split-offset.png" $proc

# -- Mirror ----------------------------------------------------------------------
Step "SKETCH-018 mirror (offset line about the left edge)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Mirror")
  Canvas-ClickD14 140 255
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 60 190
  Start-Sleep -Milliseconds 800
  Log-Step "after mirror: $(Evidence $root)"
}

# -- Transform: rotate -------------------------------------------------------------
Step "SKETCH-019 transform: rotate selection 15 deg" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
  # The MIRROR COPY (unconstrained copy geometry) - rotating a constrained
  # edge fights its Parallel link and the solve honestly reports
  # non-convergence; the copy is the clean transform target.
  Canvas-ClickD14 30 255
  Start-Sleep -Milliseconds 300
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Rotate")
  Start-Sleep -Milliseconds 800
  Log-Step "after rotate: $(Evidence $root)"
}

# -- Transform: stretch ------------------------------------------------------------
Step "SKETCH-019 transform: stretch window over the base line right end" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Stretch")
  Canvas-DragD14 240 70 260 90
  Start-Sleep -Milliseconds 300
  Canvas-DragD14 250 80 280 100
  Start-Sleep -Milliseconds 800
  Log-Step "after stretch: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step06-mirror-rotate-stretch.png" $proc

# -- Fillet ------------------------------------------------------------------------
Step "SKETCH-020 fillet (top-left corner, R 5)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Fillet")
  Canvas-ClickD14 100 130
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 60 180
  Start-Sleep -Milliseconds 900
  Log-Step "after fillet: $(Evidence $root)"
}

# -- Pattern -----------------------------------------------------------------------
Step "SKETCH-021 linear pattern x3 on the bottom edge" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
  # The earlier transforms moved other geometry; the rectangle's bottom edge
  # is untouched (the trim hit the crossing line, the split hit the top
  # edge). Click its MIDDLE so the selection is deterministic, and REQUIRE
  # the selection to register before patterning - a pattern on an empty
  # selection is a refusal, not a demonstration.
  $selected = $false
  for ($i = 1; $i -le 4 -and -not $selected; $i++) {
    Canvas-ClickD14 140 250
    Start-Sleep -Milliseconds 400
    if ((Read-CountersD14 $root) -match "Selected:1") { $selected = $true }
  }
  if (-not $selected) { throw "could not select the bottom edge for the pattern" }
  Log-Step "selection for pattern: $(Evidence $root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Lin Pattern")
  Start-Sleep -Milliseconds 1200
  Log-Step "after pattern: $(Evidence $root)"
}

# -- Inspect: final solve + evidence ------------------------------------------------
Step "final solve + DOF/status" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Solve")
  Start-Sleep -Seconds 2
  Log-Step "final: $(Evidence $root)"
}
Dump-TreeD14 $root "$EvidenceDir\phase1-final-tree.txt"
Save-ScreenShotD14 "$EvidenceDir\step07-fillet-pattern-final.png" $proc
Save-JourneyLog "$EvidenceDir\phase1-log.txt"
