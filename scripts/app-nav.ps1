# Drives the RUNNING production app through its real shell navigation by
# sending genuine mouse input into the native window, capturing one screenshot
# per page. Coordinates are window-relative (same frame as the captured
# bitmap), converted to screen space via GetWindowRect.
param(
  [string]$Exe = 'C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe'
)

$ErrorActionPreference = 'Stop'
$outDir = 'C:\Projects\zylforge-mr\evidence\app'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class W32c {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdc, uint flags);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public struct RECT { public int Left, Top, Right, Bottom; }
}
'@

# DPI AWARENESS - do not remove. This display runs at 125% scaling; without
# this the process sees LOGICAL rects while PrintWindow writes PHYSICAL pixels,
# so screenshots come out cropped to the left ~80% (1/1.25) of the window.
# Claiming awareness keeps rect, bitmap and cursor coordinates all physical.
[void][W32c]::SetProcessDPIAware()

function Shot([IntPtr]$h, [string]$path) {
  $r = New-Object W32c+RECT
  [void][W32c]::GetWindowRect($h, [ref]$r)
  $w = $r.Right - $r.Left; $ht = $r.Bottom - $r.Top
  if ($w -le 0 -or $ht -le 0) { return }
  $bmp = New-Object System.Drawing.Bitmap($w, $ht)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $hdc = $g.GetHdc()
  [void][W32c]::PrintWindow($h, $hdc, 2)
  $g.ReleaseHdc($hdc); $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# Row-1 y is the vertical centre of the 34px top row (physical y=38..79 -> 58).
# x values are physical pixel offsets read off the DPI-aware 01-workspace.png
# capture of this same window at its default size (CSS 1400 @ 125% scaling).
$pages = @(
  @{ label = '02-projects';      x = 480;  y = 58 },
  @{ label = '03-ai-engineer';   x = 700;  y = 58 },
  @{ label = '04-education';     x = 810;  y = 58 },
  @{ label = '05-collaboration'; x = 1030; y = 58 }
)

$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) {
  $proc = Start-Process -FilePath $Exe -PassThru
  Start-Sleep -Seconds 10
}
$h = [IntPtr]$proc.MainWindowHandle
if ($h -eq [IntPtr]::Zero) { throw 'no window handle' }
$r = New-Object W32c+RECT
[void][W32c]::GetWindowRect($h, [ref]$r)
Write-Output ("window rect L={0} T={1} R={2} B={3}" -f $r.Left, $r.Top, $r.Right, $r.Bottom)

foreach ($p in $pages) {
  [void][W32c]::SetForegroundWindow($h)
  Start-Sleep -Milliseconds 400
  $sx = $r.Left + $p.x
  $sy = $r.Top + $p.y
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point($sx, $sy)
  Start-Sleep -Milliseconds 350
  [W32c]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)   # LEFTDOWN
  Start-Sleep -Milliseconds 60
  [W32c]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)   # LEFTUP
  Start-Sleep -Seconds 3

  $path = Join-Path $outDir ($p.label + '.png')
  Shot $h $path
  $fi = Get-Item $path
  Write-Output ("captured {0}  ({1} B)  click=({2},{3})" -f $fi.Name, $fi.Length, $sx, $sy)
}

Write-Output 'done'
