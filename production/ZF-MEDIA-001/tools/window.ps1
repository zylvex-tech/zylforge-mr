# window.ps1 — locate/foreground/maximize the ZylForge window, report its rect.
# Usage: powershell -File window.ps1 [-maximize] [-rect <outfile>]
param(
  [switch]$Maximize,
  [string]$Rect = "",
  [string]$Title = "ZylForge Engineering OS"
)
$ErrorActionPreference = "Stop"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  public struct RECT { public int L, T, R, B; }
}
"@
[W]::SetProcessDPIAware() | Out-Null
$proc = Get-Process zylforge-desktop -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
$h = if ($proc) { $proc.MainWindowHandle } else { [IntPtr]::Zero }
if (-not $h -or $h -eq [IntPtr]::Zero) { Write-Error "window not found: $Title"; exit 1 }
if ($Maximize) { [W]::ShowWindow($h, 3) | Out-Null; Start-Sleep -Milliseconds 600 }
# TOPMOST for the whole recording: nothing can slide over the app mid-take.
[W]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 0x0001 -bor 0x0002 -bor 0x0040) | Out-Null
[W]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 400
$r = New-Object W+RECT
[W]::GetWindowRect($h, [ref]$r) | Out-Null
$line = "$($r.L),$($r.T),$($r.R - $r.L),$($r.B - $r.T)"
if ($Rect -ne "") { Set-Content -Path $Rect -Value $line }
Write-Host "rect=$line"
