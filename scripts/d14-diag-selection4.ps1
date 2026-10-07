param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
$root = Get-ZylRootD14 $proc
$script:root = $root
$null = Get-TreeNamesD14 $root
Log-Step ("before: " + (Read-CountersD14 $root))

# 1. Draw a probe line in EMPTY canvas space (right of the rectangle, below mid).
$b = Find-ToolButtonD14 $root "Line"
Invoke-ElementD14 $b
Start-Sleep -Milliseconds 300
Send-ZylDragD14 ($rc.Left+1300) ($rc.Top+450) ($rc.Left+1550) ($rc.Top+450)
Start-Sleep -Milliseconds 500
Log-Step ("after probe line draw: " + (Read-CountersD14 $root))

# 2. Select tool, click the probe line's visible midpoint.
Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
Start-Sleep -Milliseconds 300
Send-ZylMouseClickD14 ($rc.Left+1425) ($rc.Top+450)
Start-Sleep -Milliseconds 500
Log-Step ("after probe-line click: " + (Read-CountersD14 $root))
Save-ScreenShotD14 "$EvidenceDir\sel-diag4-probe.png" $proc
Save-JourneyLog "$EvidenceDir\sel-diag4-log.txt"
