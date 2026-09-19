# capture-window.ps1 — reproducible REAL_PRODUCT screenshot capture for ZylForge.
# Enumerates ALL top-level windows of the target process, picks the largest
# visible one, and captures ITS OWN CONTENT via PrintWindow (PW_RENDERFULLCONTENT),
# so overlapping windows and the rest of the desktop are never included.
# Usage: powershell -File capture-window.ps1 -ProcessName zylforge-desktop -OutPath C:\path\out.png
param(
    [Parameter(Mandatory=$true)][string]$ProcessName,
    [Parameter(Mandatory=$true)][string]$OutPath,
    [Parameter()][uint32]$ProcessId = 0
)

Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class Win32Enum {
    public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr lParam);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder sb, int max);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
    public struct RECT { public int Left, Top, Right, Bottom; }
    public static List<IntPtr> Found = new List<IntPtr>();
    public static uint TargetPid;
    public static bool Cb(IntPtr h, IntPtr l) {
        uint pid; GetWindowThreadProcessId(h, out pid);
        if (pid == TargetPid && IsWindowVisible(h)) { Found.Add(h); }
        return true;
    }
}
"@

$proc = if ($ProcessId -ne 0) {
    Get-Process -Id $ProcessId -ErrorAction Stop
} else {
    Get-Process -Name $ProcessName -ErrorAction Stop | Select-Object -First 1
}
if (-not $proc) { throw "No process named '$ProcessName' found." }
[Win32Enum]::TargetPid = [uint32]$proc.Id
[Win32Enum]::Found.Clear()
[Win32Enum]::EnumWindows([Win32Enum+EnumProc]{ param($h,$l) [Win32Enum]::Cb($h,$l) }, [IntPtr]::Zero) | Out-Null

$best = $null; $bestArea = 0
foreach ($h in [Win32Enum]::Found) {
    $r = New-Object Win32Enum+RECT
    [Win32Enum]::GetWindowRect($h, [ref]$r) | Out-Null
    $area = ($r.Right - $r.Left) * ($r.Bottom - $r.Top)
    $len = [Win32Enum]::GetWindowTextLength($h)
    if ($area -gt $bestArea -and $len -gt 0) { $bestArea = $area; $best = $h }
}
if (-not $best) { throw "No visible titled window found for PID $($proc.Id)." }

$sb = New-Object System.Text.StringBuilder 256
[Win32Enum]::GetWindowText($best, $sb, 256) | Out-Null
Write-Output "TARGET WINDOW: '$($sb.ToString())' area=$bestArea"

$rect = New-Object Win32Enum+RECT
[Win32Enum]::GetWindowRect($best, [ref]$rect) | Out-Null
$w = $rect.Right - $rect.Left
$h = $rect.Bottom - $rect.Top
if ($w -le 0 -or $h -le 0) { throw "Window rect invalid ($w x $h)." }

$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
$ok = [Win32Enum]::PrintWindow($best, $hdc, 2)   # 2 = PW_RENDERFULLCONTENT (WebView2)
$g.ReleaseHdc($hdc)
if (-not $ok) { $g.Dispose(); $bmp.Dispose(); throw "PrintWindow failed." }

$dir = Split-Path $OutPath
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
$bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "SAVED $OutPath ($w x $h)"
