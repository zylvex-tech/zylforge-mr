. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylS9 { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); }
"@
$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { Write-Output "app not running"; exit 1 }
$script:ZylProc = $proc
[ZylS9]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
Start-Sleep -Milliseconds 500
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
$names = Get-TreeNamesD14 $root
foreach ($n in $names) { if ($n -match "Save|Saved|failed|D14_AGENT") { Write-Output "UI: $n" } }
Save-ScreenShotD14 "C:\Projects\zylforge-mr\evidence\d14-runtime\state-now.png" $proc
