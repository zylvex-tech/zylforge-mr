param([string]$ExePath = "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery",
      [string]$ProjectPath = "C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\D15_JOURNEY.zylforge.json")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylJ5 { [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Find-ByAidJ([string]$aid) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $script:aidHit = $null
  function WA($el) {
    if ($script:aidHit) { return }
    try { if ($el.Current.AutomationId -eq $aid) { $script:aidHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:aidHit) { WA $c; $c = $walker.GetNextSibling($c) }
  }
  WA $script:root
  return $script:aidHit
}
function Nav-Route([string]$itemNeedle) {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root $itemNeedle
  }
  if (-not $nav) { throw "route item '$itemNeedle' not found" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 400
  Refresh-Root
}
function Nav-SketchCalibrated {
  Nav-Route "Go to Sketch"
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylJ5]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "1-2 box via AI panel" {
  $prompt = $null
  for ($i = 1; $i -le 6 -and -not $prompt; $i++) {
    Refresh-Root
    $prompt = Find-ByAidJ "create-prompt"
    if (-not $prompt) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $prompt) { throw "create-prompt not found" }
  try {
    ($prompt.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("box 100 x 50 x 20 mm")
  } catch {
    $prompt.SetFocus() | Out-Null
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait("box 100 x 50 x 20 mm")
  }
  Start-Sleep -Milliseconds 400
  Refresh-Root
  Scroll-AndClickD14 (Find-ByAidJ "plan-op-btn")
  Start-Sleep -Seconds 2
  Refresh-Root
  Scroll-AndClickD14 (Find-ByAidJ "approve-op-btn")
  Start-Sleep -Seconds 5
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Built") { Log-Step "BOX: $n"; break } }
}

Step "3-5 sketch: rect + solve + select + offset" {
  Nav-SketchCalibrated
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 80 130 240 250
  Start-Sleep -Milliseconds 400
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Solve")
  Start-Sleep -Seconds 2
  Log-Step "solve: $(Get-StatusTextD14 $script:root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 250
  Start-Sleep -Milliseconds 400
  Log-Step "select: $(Read-CountersD14 $script:root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Offset")
  Start-Sleep -Milliseconds 800
  Log-Step "offset: $(Read-CountersD14 $script:root)"
}

Step "6 PROJECT: projected reference from the source line" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Project")
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 100 130
  Start-Sleep -Milliseconds 600
  Log-Step "after project: $(Read-CountersD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\d15-journey-projected.png" $proc
}

Step "7 SAVE AS via typed path" {
  Nav-Route "Workbench"
  Expand-DetailSectionD14Scrolled "file-load-section"
  $pathInput = $null
  for ($i = 1; $i -le 6 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAidJ "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { throw "project-path not found" }
  ($pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue($ProjectPath)
  Start-Sleep -Milliseconds 400
  Invoke-ElementD14 (Find-ByAidJ "save-project-btn")
  Start-Sleep -Seconds 4
  if (Test-Path $ProjectPath) {
    Log-Step ("SAVED: {0} ({1} bytes)" -f $ProjectPath, (Get-Item $ProjectPath).Length)
  } else { throw "file not written" }
}

Step "8 OFFLINE: persisted projections" {
  $json = Get-Content $ProjectPath -Raw | ConvertFrom-Json
  $sk = $json.sketch
  Log-Step ("persisted sketch: pts={0} segs={1} cons={2} projections={3}" -f $sk.points.Count, $sk.segments.Count, $sk.constraints.Count, (@($sk.projections) | Measure-Object).Count)
}

Step "9-11 close + relaunch + reopen" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $proc
  [ZylJ5]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
  Start-Sleep -Milliseconds 600
  Refresh-Root
  Nav-Route "Workbench"
  Expand-DetailSectionD14Scrolled "file-load-section"
  $pathInput = Find-ByAidJ "project-path"
  if (-not $pathInput) { throw "project-path not found after relaunch" }
  ($pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue($ProjectPath)
  Start-Sleep -Milliseconds 400
  Invoke-ElementD14 (Find-ByAidJ "open-project-btn")
  Start-Sleep -Seconds 6
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Regenerated|primitive:box") { Log-Step "REOPEN: $n"; break } }
}

Step "12 sketch after reopen: datums + projection" {
  Nav-SketchCalibrated
  $c = Read-CountersD14 $script:root
  Log-Step "REOPENED SKETCH: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") {
    Log-Step "PERSISTENCE VERIFIED: geometry + offset + projections intact after restart"
  } else { Log-Step "!! counters unexpected: $c" }
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "selectable after reopen: $(Read-CountersD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\d15-journey-reopened.png" $proc
}
Save-JourneyLog "$EvidenceDir\d15-journey-log.txt"
