# d14-journey-phase3.ps1 - the D1.4 runtime journey, part 3: the lifecycle
# closure WITHOUT the lost deep-link fix. Sketch -> native feature (enables
# save) -> expand Load-a-model -> typed path -> Save Project -> close ->
# relaunch -> reopen from Projects recent list -> 2D Sketch -> verify
# persistence -> edit after reopen. ASCII only (PowerShell 5.1).
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime",
  [string]$ProjectPath = "C:\Projects\zylforge-mr\evidence\d14-runtime\journey-project.zylforge.json"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! STEP FAILED: $name : $($_.Exception.Message) AT $($_.ScriptStackTrace)" }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  # Force Chromium to re-materialize the a11y tree after navigation, using the
  # PROVEN full-tree walker (a hand-rolled nested walk threw NotSupportedException
  # here reliably; Get-TreeNamesD14's shape does not).
  $null = Get-TreeNamesD14 $script:root
}
function Nav-Sketch {
  $go = Find-ByNameD14 $script:root "Go"
  if (-not $go) { throw "no Go trigger" }
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
  }
  if (-not $nav) { throw "Go menu would not open" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}
function Nav-Workbench {
  $go = Find-ByNameD14 $script:root "Go"
  if (-not $go) { throw "no Go trigger" }
  $wb = $null
  for ($i = 1; $i -le 4 -and -not $wb; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $script:root "Workbench"
  }
  if ($wb) { Invoke-ElementD14 $wb; Start-Sleep -Seconds 2; Refresh-Root }
}

# -- launch clean ----------------------------------------------------------------
$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $script:proc
Refresh-Root
Log-Step "launched clean"

# -- 1. sketch: rectangle + split (constraints incl. dropped-evidence state) -----
Step "draw the sketch (rectangle + split)" {
  Nav-Sketch
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 60 130 220 250
  Start-Sleep -Milliseconds 500
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Split")
  Canvas-ClickD14 140 130
  Start-Sleep -Milliseconds 600
  Log-Step ("sketch drawn: " + (Read-CountersD14 $script:root))
}
$script:SketchCounters = Read-CountersD14 $script:root
Log-Step "SKETCH BASELINE: $script:SketchCounters"
Save-ScreenShotD14 "$EvidenceDir\p3-step01-sketch.png" $script:proc

# -- 2. native feature (unlocks the project save gate) ----------------------------
Step "build a native sphere feature (Plan + Approve)" {
  Nav-Workbench
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  Refresh-Root
  $sphere = Find-ByNameD14 $script:root "Sphere"
  if (-not $sphere) { throw "no Sphere op-choice after expanding" }
  Invoke-ElementD14 $sphere
  Start-Sleep -Milliseconds 600
  Refresh-Root
  # The workbench panel's plan button is named "Plan this feature" (the
  # engineering route's variant carries aid plan-op-btn instead).
  $plan = Find-ByAidD14 "plan-op-btn"
  if (-not $plan) { $plan = Find-ByNameD14 $script:root "Plan this feature" }
  if (-not $plan) { throw "no plan button" }
  Scroll-AndClickD14 $plan
  Start-Sleep -Seconds 2
  Refresh-Root
  $approve = Find-ByAidD14 "approve-op-btn"
  if (-not $approve) { $approve = Find-ByNameContainsD14 $script:root "Approve" }
  if (-not $approve) { throw "no approve button" }
  Scroll-AndClickD14 $approve
  Start-Sleep -Seconds 4
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Built|volume|Sphere") { Log-Step "BUILD: $n" } }
}
Save-ScreenShotD14 "$EvidenceDir\p3-step02-feature.png" $script:proc

# -- 3. save: expand Load-a-model, typed path, Save Project ------------------------
Step "save the project (typed path)" {
  Expand-DetailSectionD14Scrolled "file-load-section"
  Refresh-Root
  $pathInput = Find-ByAidD14 "project-path"
  if (-not $pathInput) { throw "project-path input not visible after expanding" }
  $vp = $pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue($ProjectPath)
  Start-Sleep -Milliseconds 400
  $saveBtn = Find-ByAidD14 "save-project-btn"
  if (-not $saveBtn) { throw "save-project-btn not found" }
  if (-not $saveBtn.Current.IsEnabled) { throw "save-project-btn still DISABLED (no native session?)" }
  Invoke-ElementD14 $saveBtn
  Start-Sleep -Seconds 3
  if (Test-Path $ProjectPath) {
    Log-Step ("SAVED ON DISK: {0} ({1} bytes)" -f $ProjectPath, (Get-Item $ProjectPath).Length)
  } else {
    throw "project file not written"
  }
}
Save-ScreenShotD14 "$EvidenceDir\p3-step03-saved.png" $script:proc

# -- 4. offline verification: the sketch is inside the envelope ---------------------
Step "offline: verify the persisted sketch" {
  $json = Get-Content $ProjectPath -Raw | ConvertFrom-Json
  $sk = $json.sketch
  if ($sk) {
    Log-Step ("persisted sketch: points={0} segments={1} constraints={2}" -f $sk.points.Count, $sk.segments.Count, $sk.constraints.Count)
    $kinds = ($sk.constraints | ForEach-Object { $_.type } | Group-Object | ForEach-Object { "$($_.Name)x$($_.Count)" }) -join ", "
    Log-Step "persisted constraint kinds: $kinds"
  } else {
    throw "saved project has NO sketch field"
  }
}

# -- 5. close + relaunch -------------------------------------------------------------
Step "close + relaunch" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  $script:ZylProc = $script:proc
  Start-Sleep -Seconds 7
  Activate-ZylD14 $script:proc
  Refresh-Root
  Log-Step "relaunched"
}

# -- 6. reopen from the Projects recent list ------------------------------------------
Step "reopen the saved project" {
  $projects = Find-ByNameD14 $script:root "Projects"
  if (-not $projects) { throw "no Projects nav" }
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  Refresh-Root
  $leaf = Split-Path $ProjectPath -Leaf
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root $leaf
  }
  if (-not $entry) { Dump-TreeD14 $script:root "$EvidenceDir\p3-projects-list.txt" 60000; throw "project not in recent list" }
  Log-Step "recent entry: '$($entry.Current.Name)'"
  try {
    $inv = $entry.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $inv.Invoke()
  } catch { Click-ElementD14 $entry }
  Start-Sleep -Seconds 5
  Log-Step "project open issued"
}

# -- 7. verify the sketch survived ------------------------------------------------------
Step "navigate to 2D Sketch and verify persistence" {
  Nav-Sketch
  $reopened = (Read-CountersD14 $script:root) -replace "Selected:\d+", ""
  $base = $script:SketchCounters -replace "Selected:\d+", ""
  Log-Step "reopened sketch: $reopened (baseline was $base)"
  if ($reopened -eq $base) {
    Log-Step "PERSISTENCE VERIFIED: reopened sketch matches the saved document"
  } else {
    Log-Step "!! reopened counters differ from baseline"
  }
}
Save-ScreenShotD14 "$EvidenceDir\p3-step04-reopened.png" $script:proc
Dump-TreeD14 $script:root "$EvidenceDir\p3-reopened-tree.txt" 80000

# -- 8. edit AFTER reopen -----------------------------------------------------------------
Step "edit after reopen (kernel-verified delete)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Point")
  Canvas-ClickD14 300 160
  Start-Sleep -Milliseconds 500
  Log-Step ("after add point: " + (Read-CountersD14 $script:root))
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 300 160
  Start-Sleep -Milliseconds 400
  $del = Find-ToolButtonD14 $script:root "Del"
  if ($del) { Invoke-ElementD14 $del }
  Start-Sleep -Milliseconds 800
  Log-Step ("after delete: " + (Read-CountersD14 $script:root) + " | " + (Get-StatusTextD14 $script:root))
}
Save-ScreenShotD14 "$EvidenceDir\p3-step05-post-reopen-edit.png" $script:proc
Save-JourneyLog "$EvidenceDir\phase3-log.txt"
Log-Step "PHASE3 COMPLETE"
