param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylR2 {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
}
"@
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
[ZylR2]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
Start-Sleep -Milliseconds 800
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
$script:root = $root
$null = Get-TreeNamesD14 $root
Log-Step ("state: " + (Read-CountersD14 $root))
Set-CanvasOriginFromButton $root "Rect Rectangle"
Save-ScreenShotD14 "$EvidenceDir\sel-diag2-before.png" $proc
Save-JourneyLog "$EvidenceDir\sel-diag2-log.txt"
