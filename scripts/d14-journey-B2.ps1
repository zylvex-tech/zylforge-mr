param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if (-not $existing) { throw 'app not running' }
$script:proc = $existing | Select-Object -First 1
$script:ZylProc = $script:proc
Activate-ZylD14 $script:proc
Start-Sleep -Milliseconds 500
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1} AT {2}" -f $name, $_.Exception.Message, $_.ScriptStackTrace) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Nav-Workbench {
  $go = Find-ByNameD14 $script:root "Go"
  $wb = $null
  for ($i = 1; $i -le 6 -and -not $wb; $i++) {
    Refresh-Root
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $script:root "Workbench"
  }
  Invoke-ElementD14 $wb
  Start-Sleep -Seconds 2
  Refresh-Root
}
function Find-ByAid([string]$aid) {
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

Refresh-Root
$projPath = "C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\1_agent_runtime2.zylforge.json"

Step "workbench + expand + typed-path open" {
  Nav-Workbench
  Expand-DetailSectionD14Scrolled "file-load-section"
  Refresh-Root
  $pathInput = $null
  for ($i = 1; $i -le 5 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAid "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { Dump-TreeD14 $script:root "$EvidenceDir\B2-panel.txt" 60000; throw "project-path input not found after 5 refreshes" }
  $vp = $pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue($projPath)
  Start-Sleep -Milliseconds 500
  Log-Step "path set"
  $openBtn = Find-ByAid "open-project-btn"
  if (-not $openBtn) { throw "open-project-btn not found" }
  if (-not $openBtn.Current.IsEnabled) { throw "open-project-btn DISABLED" }
  Invoke-ElementD14 $openBtn
  Start-Sleep -Seconds 6
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Regenerated|Native model|1_agent_runtime2|Untitled") { Log-Step "OPEN: $n" } }
}

Step "navigate to sketch + verify restoration" {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
  }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 500
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
  $c = Read-CountersD14 $script:root
  Log-Step "J43-44 reopened sketch: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") {
    Log-Step "J45-47 PERSISTENCE VERIFIED (geometry + offset edit + parallel link survived restart)"
  } else {
    Log-Step "!! J45-47 counters unexpected: $c"
  }
}
Save-ScreenShotD14 "$EvidenceDir\B2-reopened-sketch.png" $proc
Save-JourneyLog "$EvidenceDir\journey-B2-log.txt"
