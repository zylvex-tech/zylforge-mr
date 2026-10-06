. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Start-ZylForge "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe"
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
Expand-DetailSectionD14Scrolled "modelling-panel-section"
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
$grp = Find-GroupByClassD14 "modelling-panel-section"
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$n = 0; $k = $walker.GetFirstChild($grp); while ($k) { $n++; $k = $walker.GetNextSibling($k) }
Log-Step "modelling children after expand: $n"
$sphere = Find-ByNameD14 $script:root "Sphere"
Log-Step "sphere btn: $($null -ne $sphere)"
# list Buttons inside the modelling group subtree
function WalkBtns($el) {
  try {
    if ($el.Current.ControlType -eq [System.Windows.Automation.ControlType]::Button) {
      Log-Step ("BTN: '" + $el.Current.Name + "' aid=" + $el.Current.AutomationId)
    }
  } catch { }
  $c = $walker.GetFirstChild($el)
  while ($c) { WalkBtns $c; $c = $walker.GetNextSibling($c) }
}
WalkBtns $grp
Save-ScreenShotD14 "C:\Projects\zylforge-mr\evidence\d14-runtime\probe-sphere.png" $proc
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\probe-sphere-log.txt"
