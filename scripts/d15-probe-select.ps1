. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
$script:root = Get-ZylRootD14 $script:proc
$null = Get-TreeNamesD14 $script:root
$go = Find-ByNameD14 $script:root "Go"
for ($i = 1; $i -le 4; $i++) {
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 700
  if (Find-ByNameContainsD14 $script:root "Go to Modelling Workspace") { break }
}
$nav = Find-ByNameContainsD14 $script:root "Go to Modelling Workspace"
Invoke-ElementD14 $nav
Start-Sleep -Seconds 2
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
Refresh-Root
$plane = $null
for ($i = 1; $i -le 3 -and -not $plane; $i++) {
  $plane = Find-ByNameD14 $script:root "PLANE"
  if (-not $plane) { Start-Sleep -Milliseconds 500; Refresh-Root }
}
if (-not $plane) { Log-Step "PLANE combo not found"; exit 1 }
# Report supported patterns
Log-Step ("PLANE supported: " + ($plane.GetSupportedPatterns() | ForEach-Object { $_.ProgrammaticName }) -join ", ")
# Try A: ValuePattern
try {
  ($plane.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("datum-plane-xy")
  Start-Sleep -Milliseconds 500
  $sel = ($plane.GetCurrentPattern([System.Windows.Automation.SelectionPattern]::Pattern)).Current.GetSelection()
  Log-Step ("A ValuePattern -> selection: '" + $sel[0].Current.Name + "'")
} catch { Log-Step ("A ValuePattern FAILED: " + $_.Exception.Message) }
# Try B: ExpandCollapse -> ListItem -> SelectionItem
try {
  $ec = $plane.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern)
  $ec.Expand()
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $opt = Find-ByNameContainsD14 $script:root "XY Plane (datum)"
  if (-not $opt) { Log-Step "B: option not found after expand" }
  else {
    Log-Step ("B: option found, supported: " + ($opt.GetSupportedPatterns() | ForEach-Object { $_.ProgrammaticName }) -join ", ")
    $si = $opt.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern)
    $si.Select()
    Start-Sleep -Milliseconds 500
    $sel2 = ($plane.GetCurrentPattern([System.Windows.Automation.SelectionPattern]::Pattern)).Current.GetSelection()
    Log-Step ("B ExpandCollapse+SelectionItem -> selection: '" + $sel2[0].Current.Name + "'")
  }
  try { $ec.Collapse() } catch { }
} catch { Log-Step ("B FAILED: " + $_.Exception.Message) }
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery\d15-probe-select.txt"
