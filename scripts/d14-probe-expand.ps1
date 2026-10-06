. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Start-ZylForge "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe"
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
$grp = Find-GroupByClassD14 "file-load-section"
Log-Step "grp found: $($null -ne $grp)"
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$child = $walker.GetFirstChild($grp)
Log-Step ("first child: " + $child.Current.ControlType.ProgrammaticName + " class=" + $child.Current.ClassName + " rect=" + $child.Current.BoundingRectangle)
$r = $child.Current.BoundingRectangle
Log-Step ("rect: L={0} T={1} W={2} H={3}" -f $r.X, $r.Y, $r.Width, $r.Height)
# children count BEFORE
$n = 0; $k = $walker.GetFirstChild($grp); while ($k) { $n++; $k = $walker.GetNextSibling($k) }
Log-Step "children before: $n"
Click-ElementD14 $child
Start-Sleep -Milliseconds 900
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
$grp2 = Find-GroupByClassD14 "file-load-section"
$n2 = 0; $k = $walker.GetFirstChild($grp2); while ($k) { $n2++; $k = $walker.GetNextSibling($k) }
Log-Step "children after click: $n2"
$names = Get-TreeNamesD14 $script:root
foreach ($x in $names) { if ($x -match "project|Load") { Log-Step "NAME: $x" } }
$pp = Find-ByAidD14 "project-path"
Log-Step "project-path input: $($null -ne $pp)"
Save-ScreenShotD14 "C:\Projects\zylforge-mr\evidence\d14-runtime\probe-expand.png" $proc
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\probe-expand-log.txt"
