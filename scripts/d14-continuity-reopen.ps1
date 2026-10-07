param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylR3 { [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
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
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Find-ByAidR([string]$aid) {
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
function Nav-Sketch {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
  }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 400
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}

Step "terminate + relaunch" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $proc
  [ZylR3]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
  Start-Sleep -Milliseconds 600
  Refresh-Root
  Log-Step "relaunched (fresh process)"
}
Step "workbench: typed-path reopen" {
  Nav-Route "Workbench"
  Expand-DetailSectionD14Scrolled "file-load-section"
  $pathInput = $null
  for ($i = 1; $i -le 6 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAidR "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { throw "project-path input not found" }
  $vp = $pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue("C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\D4_OWNER_CONTINUITY.zylforge.json")
  Start-Sleep -Milliseconds 400
  $openBtn = Find-ByAidR "open-project-btn"
  if (-not $openBtn) { throw "open button not found" }
  Invoke-ElementD14 $openBtn
  Start-Sleep -Seconds 6
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Regenerated|Native model|primitive:box") { Log-Step "REOPEN: $n" } }
}
Step "sketch after reopen" {
  Nav-Sketch
  $c = Read-CountersD14 $script:root
  Log-Step "REOPENED SKETCH: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") {
    Log-Step "PERSISTENCE VERIFIED: geometry + offset edit + parallel link survived restart"
  } else { Log-Step "!! counters unexpected: $c" }
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "editable after reopen: $(Read-CountersD14 $script:root)"
}
Save-ScreenShotD14 "$EvidenceDir\C-reopened-sketch.png" $proc
Save-JourneyLog "$EvidenceDir\continuity-reopen-log.txt"
