# Probe: dump workbench element names matching modelling keywords (case-insensitive).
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
  if (Find-ByNameContainsD14 $script:root "Go to Engineering Workbench") { break }
}
$wb = Find-ByNameContainsD14 $script:root "Go to Engineering Workbench"
Invoke-ElementD14 $wb
Start-Sleep -Seconds 2
$script:root = Get-ZylRootD14 $script:proc
$null = Get-TreeNamesD14 $script:root
$all = $script:root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
foreach ($el in $all) {
  $n = $el.Current.Name
  if ($n -and $n -match "(?i)model|operation|extrude|shape|plane|profile|width|height|approv|plan") {
    $r = $el.Current.BoundingRectangle
    Log-Step ("[{0}] '{1}' rect=({2},{3},{4},{5})" -f $el.Current.ControlType.ProgrammaticName, $n, [int]$r.X, [int]$r.Y, [int]$r.Width, [int]$r.Height)
  }
}
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery\d15-probe-modelling.txt"
