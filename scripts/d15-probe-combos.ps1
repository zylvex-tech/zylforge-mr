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
$script:root = Get-ZylRootD14 $script:proc
$null = Get-TreeNamesD14 $script:root
$all = $script:root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
foreach ($el in $all) {
  $ct = $el.Current.ControlType.ProgrammaticName
  if ($ct -match "Combo|Edit|List") {
    $aid = $el.Current.AutomationId
    $n = $el.Current.Name
    $r = $el.Current.BoundingRectangle
    Log-Step ("[{0}] name='{1}' aid='{2}' rect=({3},{4})" -f $ct, $n, $aid, [int]$r.X, [int]$r.Y)
  }
}
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery\d15-probe-combos.txt"
