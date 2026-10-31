# splash-watch.ps1 — cold-boot the app and start recording the instant the
# window appears (polling its rect every 100 ms), cropped to the window so
# the recording contains ONLY ZylForge. Catches the splash + kernel status.
param(
  [Parameter(Mandatory=$true)][string]$Out,
  [string]$Exe = "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe",
  [int]$Seconds = 20
)
$ErrorActionPreference = "Stop"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class SW {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  public struct RECT { public int L, T, R, B; }
}
"@
[SW]::SetProcessDPIAware() | Out-Null
Start-Process -FilePath $Exe | Out-Null
$deadline = (Get-Date).AddSeconds(30)
$rect = $null
while ((Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 100
  $proc = Get-Process zylforge-desktop -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
  $h = if ($proc) { $proc.MainWindowHandle } else { [IntPtr]::Zero }
  if ($h -ne [IntPtr]::Zero -and $h -ne 0) {
    $r = New-Object SW+RECT
    [SW]::GetWindowRect($h, [ref]$r) | Out-Null
    $w = $r.R - $r.L; $hh = $r.B - $r.T
    if ($w -gt 100 -and $hh -gt 100) {
      # Force the window TOPMOST + foreground IMMEDIATELY: a freshly launched
      # window can lose the foreground race to the current focused app, and a
      # rect crop of the desktop would then record THAT app instead (found the
      # hard way — take 1 captured a private messaging window).
      [SW]::SetWindowPos($h, -1, 0, 0, 0, 0, 0x0001 -bor 0x0002 -bor 0x0040) | Out-Null
      [SW]::SetForegroundWindow($h) | Out-Null
      [SW]::GetWindowRect($h, [ref]$r) | Out-Null
      $rect = "L=$($r.L) T=$($r.T) size=$($r.R - $r.L)x$($r.B - $r.T)"
      break
    }
  }
}
if (-not $rect) { Write-Error "window never appeared"; exit 1 }
Write-Host "window found: $rect"
$L = [int]($rect -replace 'L=(\d+).*','$1'); $T = [int]($rect -replace '.*T=(\d+).*','$1')
$SZ = [int]($rect -replace '.*size=(\d+)x.*','$1'); $SZH = [int]($rect -replace '.*x(\d+)$','$1')
# Clamp to the primary monitor (physical 1920x1080): restored windows can
# overshoot the bottom edge by border/shadow pixels.
if ($T -lt 0) { $T = 0 }
if ($L -lt 0) { $L = 0 }
if ($L + $SZ -gt 1920) { $SZ = 1920 - $L }
if ($T + $SZH -gt 1080) { $SZH = 1080 - $T }
Write-Host "clamped rect: L=$L T=$T size=${SZ}x${SZH}"
$ff = "C:\ffmpeg2\ffmpeg-2025-11-24-git-c732564d2e-full_build\bin\ffmpeg.exe"
& $ff -hide_banner -loglevel error -f gdigrab -framerate 30 -offset_x $L -offset_y $T -video_size "$SZ`x$SZH" -i desktop -t $Seconds `
  -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -y $Out
Write-Host "captured: $Out ($Seconds s)"
