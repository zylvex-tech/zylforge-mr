param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if (-not $existing) { throw 'app not running' }
$script:proc = $existing | Select-Object -First 1
$script:ZylProc = $script:proc
Activate-ZylD14 $script:proc
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step (\"!! FAILED: {0} : {1}\" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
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

Step "Ctrl+O deep-link open" {
  Force-ForegroundD14
  [System.Windows.Forms.SendKeys]::SendWait("^o")
  Start-Sleep -Seconds 3
  Refresh-Root
}
Step "set path + Open Project" {
  $pathInput = $null
  for ($i = 1; $i -le 6 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAid "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { Dump-TreeD14 $script:root "$EvidenceDir\B3-panel.txt" 60000; throw "project-path not found" }
  $vp = $pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue("C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\1_agent_runtime2.zylforge.json")
  Start-Sleep -Milliseconds 500
  Log-Step "path set"
  $openBtn = Find-ByAid "open-project-btn"
  if (-not $openBtn) { throw "open button not found" }
  Invoke-ElementD14 $openBtn
  Start-Sleep -Seconds 6
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  $found = $false
  foreach ($n in $names) { if ($n -match "Regenerated|Native model|watertight") { Log-Step "OPEN EVIDENCE: $n"; $found = $true; break } }
  if (-not $found) { Log-Step "(no regeneration text found in tree)" }
}
Step "sketch after reopen" {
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
  Start-Sleep -Milliseconds 500
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
  $c = Read-CountersD14 $script:root
  Log-Step "J43-47 reopened sketch: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") {
    Log-Step "J45-47 PERSISTENCE VERIFIED (geometry + offset edit + parallel link survived restart)"
  } else { Log-Step "!! counters unexpected: $c" }
  # J47: select the bottom edge after reopen.
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "J47 selection after reopen: $(Read-CountersD14 $script:root)"
}
Save-ScreenShotD14 "$EvidenceDir\B3-reopened-sketch.png" $proc
Save-JourneyLog "$EvidenceDir\journey-B3-log.txt"
