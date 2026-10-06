# d14-journey-phase6.ps1 - save/reopen leg, correct ORDER: the 3D viewport
# renders over the sketch canvas once a feature is built (screenshot
# p5-step02), so DRAW FIRST at boot, THEN build the feature, THEN Ctrl+S.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylFg {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
}
"@
function Force-ForegroundD14 {
  # The synthetic ALT tap makes this process eligible for SetForegroundWindow.
  [ZylFg]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylFg]::SetForegroundWindow($script:proc.MainWindowHandle)
  [ZylFg]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 250
}

function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! STEP FAILED: $name : $($_.Exception.Message)" }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function On-SketchRoute {
  # A sketch-route-only marker: the Trim tool button.
  if (-not (Find-ToolButtonD14 $script:root "Trim")) { return $false }
  return $true
}
function Nav-Sketch-Verified {
  for ($try = 1; $try -le 4; $try++) {
    $go = Find-ByNameD14 $script:root "Go"
    if (-not $go) { Refresh-Root; continue }
    $nav = $null
    for ($i = 1; $i -le 3 -and -not $nav; $i++) {
      try { $go.SetFocus() } catch { }
      Start-Sleep -Milliseconds 250
      [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
      Start-Sleep -Milliseconds 700
      $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
    }
    if ($nav) {
      Invoke-ElementD14 $nav
      Start-Sleep -Seconds 2
      Refresh-Root
      Start-Sleep -Milliseconds 800
      Refresh-Root
      if (On-SketchRoute) {
        Log-Step "sketch route VERIFIED (attempt $try)"
        Set-CanvasOriginFromButton $script:root "Rect Rectangle"
        return
      }
      Log-Step "nav attempt $try : sketch route marker absent - retrying"
    } else {
      Log-Step "nav attempt $try : menu item not found"
    }
  }
  throw "sketch route never verifiably appeared"
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $script:proc
Refresh-Root
Log-Step "launched clean"

Step "navigate + draw (verified)" {
  Nav-Sketch-Verified
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 60 130 220 250
  Start-Sleep -Milliseconds 500
  Log-Step ("after rectangle: " + (Read-CountersD14 $script:root))
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Split")
  Canvas-ClickD14 140 130
  Start-Sleep -Milliseconds 600
  Log-Step ("after split: " + (Read-CountersD14 $script:root))
}
$script:SketchCounters = Read-CountersD14 $script:root
Log-Step "SKETCH BASELINE: $script:SketchCounters"
Save-ScreenShotD14 "$EvidenceDir\p5-step02-sketch.png" $script:proc
if ($script:SketchCounters -match "Points:0") { Log-Step "!! baseline is EMPTY - drawing failed" }

Step "build sphere feature (navigate to workbench first)" {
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
  if (-not $wb) { throw "workbench menu item not found" }
  Invoke-ElementD14 $wb
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 500
  Refresh-Root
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
}
Save-ScreenShotD14 "$EvidenceDir\p5-step01-sphere.png" $script:proc

Step "save via Ctrl+S (forced foreground)" {
  Force-ForegroundD14
  [System.Windows.Forms.SendKeys]::SendWait("^s")
  Start-Sleep -Seconds 4
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "[Ss]aved|[Ss]aving|error") { Log-Step "SAVE: $n" } }
  $docs = Join-Path $env:USERPROFILE "Documents\ZylForge"
  if (-not (Test-Path $docs)) {
    $od = Join-Path $env:USERPROFILE "OneDrive\Documents\ZylForge"
    if (Test-Path $od) { $docs = $od }
  }
  Log-Step "documents dir: $docs (exists: $(Test-Path $docs))"
  $script:SavedFile = $null
  if (Test-Path $docs) {
    $newest = Get-ChildItem $docs -Filter *.zylforge.json -ErrorAction SilentlyContinue |
      Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($newest -and $newest.LastWriteTime -gt (Get-Date).AddMinutes(-4)) {
      $script:SavedFile = $newest.FullName
      Log-Step ("SAVED ON DISK: {0} ({1} bytes)" -f $newest.FullName, $newest.Length)
    }
  }
  if (-not $script:SavedFile) { throw "no fresh .zylforge.json found" }
}
Save-ScreenShotD14 "$EvidenceDir\p5-step03-saved.png" $script:proc

Step "offline: verify the persisted sketch" {
  $json = Get-Content $script:SavedFile -Raw | ConvertFrom-Json
  $sk = $json.sketch
  if (-not $sk) { throw "saved project has NO sketch field" }
  Log-Step ("persisted sketch: points={0} segments={1} constraints={2}" -f $sk.points.Count, $sk.segments.Count, $sk.constraints.Count)
  $kinds = ($sk.constraints | ForEach-Object { $_.type } | Group-Object | ForEach-Object { "$($_.Name)x$($_.Count)" }) -join ", "
  Log-Step "persisted constraint kinds: $kinds"
}

Step "close + relaunch" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $script:proc
  Refresh-Root
}

Step "reopen from the Projects recent list" {
  $projects = Find-ByNameD14 $script:root "Projects"
  if (-not $projects) { throw "no Projects nav" }
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  Refresh-Root
  $leaf = Split-Path $script:SavedFile -Leaf
  $pname = [System.IO.Path]::GetFileNameWithoutExtension($leaf)
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root $leaf
    if (-not $entry) { $entry = Find-ByNameContainsD14 $script:root $pname }
  }
  if (-not $entry) { Dump-TreeD14 $script:root "$EvidenceDir\p5-projects-list.txt" 60000; throw "project not in recent list" }
  Log-Step "recent entry: '$($entry.Current.Name)'"
  Scroll-AndClickD14 $entry
  Start-Sleep -Seconds 6
  Log-Step "project open issued"
}

Step "verify the sketch survived reopen" {
  Nav-Sketch-Verified
  $reopened = (Read-CountersD14 $script:root) -replace "Selected:\d+", ""
  $base = $script:SketchCounters -replace "Selected:\d+", ""
  Log-Step "reopened sketch: $reopened (baseline $base)"
  if ($reopened -eq $base -and $base -notmatch "Points:0") {
    Log-Step "PERSISTENCE VERIFIED: reopened sketch matches the saved document"
  } else {
    Log-Step "!! reopened counters differ from baseline (or baseline was empty)"
  }
}
Save-ScreenShotD14 "$EvidenceDir\p5-step04-reopened.png" $script:proc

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
Save-ScreenShotD14 "$EvidenceDir\p5-step05-post-reopen-edit.png" $script:proc
Save-JourneyLog "$EvidenceDir\phase5-log.txt"
Log-Step "PHASE5 COMPLETE"
