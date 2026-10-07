param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
Log-Step ("window L={0} T={1}" -f $rc.Left, $rc.Top)
$root = Get-ZylRootD14 $proc
$script:root = $root
$null = Get-TreeNamesD14 $root
Log-Step ("before: " + (Read-CountersD14 $root))
# The screenshot is window-relative. Top edge midpoint (888, 621), TL vertex (571, 621).
$midX = $rc.Left + 888; $midY = $rc.Top + 621
Send-ZylMouseClickD14 $midX $midY
Start-Sleep -Milliseconds 500
Log-Step ("after TOP-EDGE click: " + (Read-CountersD14 $root))
$vX = $rc.Left + 571; $vY = $rc.Top + 621
Send-ZylMouseClickD14 $vX $vY
Start-Sleep -Milliseconds 500
Log-Step ("after TL-VERTEX click: " + (Read-CountersD14 $root))
Save-ScreenShotD14 "$EvidenceDir\sel-diag3-after.png" $proc
Save-JourneyLog "$EvidenceDir\sel-diag3-log.txt"
