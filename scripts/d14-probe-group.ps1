# d14-probe-group.ps1 - walk from the root AFTER navigating to the workbench
# and log every automation id seen (plus counts) to expose why the group
# find fails post-navigation while dumps show the group.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1

$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc

# Navigate: Go -> Workbench (same as the journey).
$go = Find-ByNameD14 $root "Go"
if ($go) {
  for ($i = 1; $i -le 3; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $root "Workbench"
    if ($wb) { Invoke-ElementD14 $wb; break }
  }
  Start-Sleep -Seconds 2
}
$wbCheck = Find-ByNameContainsD14 $root "GEOMETRY"
$sketchCheck = Find-ByNameContainsD14 $root "2D SKETCH"
Log-Step "route check: GEOMETRY panel present=$([bool]$wbCheck); sketch present=$([bool]$sketchCheck)"
Dump-TreeD14 $root "$EvidenceDir\group-probe-tree.txt"
Log-Step "on workbench (assumed)"

$script:visited = 0
$script:aids = New-Object System.Collections.Generic.List[string]
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
function WalkLog($el) {
  $script:visited++
  try {
    $aid = $el.Current.AutomationId
    $cn = $el.Current.ClassName
    if (($aid -and $aid -match "file|load|section|divider|project") -or ($cn -and $cn -match "file|load|section|divider")) {
      $script:aids.Add("aid=$aid cn=$cn")
    }
  } catch { }
  $c = $walker.GetFirstChild($el)
  while ($c) {
    WalkLog $c
    $c = $walker.GetNextSibling($c)
  }
}
WalkLog $root
Log-Step "visited nodes: $($script:visited)"
Log-Step "matching aids: $($script:aids -join '; ')"
Save-JourneyLog "$EvidenceDir\group-probe-log.txt"
Log-Step "PROBE COMPLETE"
