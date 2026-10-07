param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { throw 'not running' }
$script:ZylProc = $proc
Log-Step ("pid={0}" -f $proc.Id)
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
Log-Step ("window: L={0} T={1} {2}x{3}" -f $rc.Left, $rc.Top, ($rc.Right-$rc.Left), ($rc.Bottom-$rc.Top))
$root = Get-ZylRootD14 $proc
$script:root = $root
$null = Get-TreeNamesD14 $root
Log-Step ("state before: " + (Read-CountersD14 $root))
# Calibrate the canvas origin from the toolbar (display space).
Set-CanvasOriginFromButton $root "Rect Rectangle"
Save-ScreenShotD14 "$EvidenceDir\sel-diag-before.png" $proc
# Click where the VISIBLE rectangle's edges are. The owner drew it; find it on screen:
# from the calibration origin, the previous rectangle drag was ~ (60,130)-(220,250) CSS.
# Click the TOP edge midpoint and the TOP-LEFT vertex.
Canvas-ClickD14 140 130
Start-Sleep -Milliseconds 500
Log-Step ("after segment-ish click: " + (Read-CountD14 $root))
Canvas-ClickD14 60 130
Start-Sleep -Milliseconds 500
Log-Step ("after vertex-ish click: " + (Read-CountersD14 $root))
Save-ScreenShotD14 "$EvidenceDir\sel-diag-after.png" $proc
Save-JourneyLog "$EvidenceDir\sel-diag-log.txt"
