# d14-journey-phase4.ps1 - the save/reopen leg WITHOUT post-navigation
# expansion (the fragile part): build the native feature at BOOT (probe-proven
# tree state), draw the sketch, then Ctrl+S (D0 first-save -> Documents/
# ZylForge/<name>.zylforge.json), verify offline, relaunch, reopen from the
# Projects recent list, verify the sketch survived, edit after reopen.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! STEP FAILED: $name : $($_.Exception.Message)" }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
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
  Start-Sleep -Seconds 1
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $script:proc
Refresh-Root
Log-Step "launched clean (workbench/boot state)"

# -- 1. native feature FIRST, at the proven boot state ----------------------------
Step "build sphere feature (boot state)" {
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  Refresh-Root
  $sphere = Find-ByNameD14 $script:root "Sphere"
  if (-not $sphere) { throw "no Sphere op-choice" }
  Scroll-AndClickD14 $sphere
  Start-Sleep -Milliseconds 600
  Refresh-Root
  $plan = Find-ByNameD14 $script:root "Plan this feature"
  if (-not $plan) { $plan = Find-ByAidD14 "plan-op-btn" }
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
Save-ScreenShotD14 "$EvidenceDir\p4-step01-sphere.png" $script:proc

# -- 2. draw the sketch -------------------------------------------------------------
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
Save-ScreenShotD14 "$EvidenceDir\p4-step02-sketch.png" $script:proc

# -- 3. save via Ctrl+S (D0 first-save to Documents/ZylForge) -----------------------
Step "save via Ctrl+S" {
  # Keyboard focus is inside the app (canvas interactions); Ctrl+S triggers
  # the app save handler. First save with a native session and no path writes
  # Documents/ZylForge/<display-name>.zylforge.json.
  try { $script:root.SetFocus() } catch { }
  Start-Sleep -Milliseconds 200
  [System.Windows.Forms.SendKeys]::SendWait("^s")
  Start-Sleep -Seconds 4
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "[Ss]av") { Log-Step "SAVE: $n" } }
  $docs = Join-Path $env:USERPROFILE "Documents\ZylForge"
  # OneDrive-redirected Documents (known environment quirk).
  if (-not (Test-Path $docs)) {
    $od = Join-Path $env:USERPROFILE "OneDrive\Documents\ZylForge"
    if (Test-Path $od) { $docs = $od }
  }
  Log-Step "documents dir: $docs"
  $script:SavedFile = $null
  if (Test-Path $docs) {
    $newest = Get-ChildItem $docs -Filter *.zylforge.json | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($newest -and $newest.LastWriteTime -gt (Get-Date).AddMinutes(-3)) {
      $script:SavedFile = $newest.FullName
      Log-Step ("SAVED ON DISK: {0} ({1} bytes, {2})" -f $newest.FullName, $newest.Length, $newest.LastWriteTime)
    }
  }
  if (-not $script:SavedFile) { throw "no fresh .zylforge.json found under Documents" }
}
Save-ScreenShotD14 "$EvidenceDir\p4-step03-saved.png" $script:proc

# -- 4. offline verification ----------------------------------------------------------
Step "offline: verify the persisted sketch" {
  $json = Get-Content $script:SavedFile -Raw | ConvertFrom-Json
  $sk = $json.sketch
  if (-not $sk) { throw "saved project has NO sketch field" }
  Log-Step ("persisted sketch: points={0} segments={1} constraints={2}" -f $sk.points.Count, $sk.segments.Count, $sk.constraints.Count)
  $kinds = ($sk.constraints | ForEach-Object { $_.type } | Group-Object | ForEach-Object { "$($_.Name)x$($_.Count)" }) -join ", "
  Log-Step "persisted constraint kinds: $kinds"
}

# -- 5. close + relaunch + reopen -------------------------------------------------------
Step "close + relaunch" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $script:proc
  Refresh-Root
  Log-Step "relaunched"
}

Step "reopen from the Projects recent list" {
  $projects = Find-ByNameD14 $script:root "Projects"
  if (-not $projects) { throw "no Projects nav" }
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  Refresh-Root
  $leaf = Split-Path $script:SavedFile -Leaf
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root $leaf
  }
  if (-not $entry) {
    # Recent entries may show the project NAME not the file leaf.
    for ($i = 1; $i -le 5 -and -not $entry; $i++) {
      Start-Sleep -Seconds 1
      $entry = Find-ByNameContainsD14 $script:root "sphere"
    }
  }
  if (-not $entry) { Dump-TreeD14 $script:root "$EvidenceDir\p4-projects-list.txt" 60000; throw "project not in recent list" }
  Log-Step "recent entry: '$($entry.Current.Name)'"
  Scroll-AndClickD14 $entry
  Start-Sleep -Seconds 5
  Log-Step "project open issued"
}

Step "verify the sketch survived reopen" {
  Nav-Sketch
  $reopened = (Read-CountersD14 $script:root) -replace "Selected:\d+", ""
  $base = $script:SketchCounters -replace "Selected:\d+", ""
  Log-Step "reopened sketch: $reopened (baseline $base)"
  if ($reopened -eq $base) {
    Log-Step "PERSISTENCE VERIFIED: reopened sketch matches the saved document"
  } else {
    Log-Step "!! reopened counters differ from baseline"
  }
}
Save-ScreenShotD14 "$EvidenceDir\p4-step04-reopened.png" $script:proc

Step "edit after reopen" {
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
Save-ScreenShotD14 "$EvidenceDir\p4-step05-post-reopen-edit.png" $script:proc
Save-JourneyLog "$EvidenceDir\phase4-log.txt"
Log-Step "PHASE4 COMPLETE"
