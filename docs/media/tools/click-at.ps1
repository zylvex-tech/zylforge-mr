# click-at.ps1 — drive the running ZylForge window with a synthetic click.
# Coordinates are WINDOW coordinates (the same space the PrintWindow captures use).
# Usage: powershell -File click-at.ps1 -X 1247 -Y 408 [-DoubleClick]
param(
    [Parameter(Mandatory=$true)][int]$X,
    [Parameter(Mandatory=$true)][int]$Y,
    [Parameter()][switch]$DoubleClick
)
Add-Type @"
using System; using System.Runtime.InteropServices;
public class WinClick {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[WinClick]::SetProcessDPIAware() | Out-Null
$proc = Get-Process -Name zylforge-desktop -ErrorAction Stop | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
$rect = New-Object WinClick+RECT
[WinClick]::GetWindowRect($proc.MainWindowHandle, [ref]$rect) | Out-Null
$sx = $rect.Left + $X
$sy = $rect.Top + $Y
[WinClick]::SetCursorPos($sx, $sy) | Out-Null
Start-Sleep -Milliseconds 150
[WinClick]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)  # LEFTDOWN
[WinClick]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)  # LEFTUP
if ($DoubleClick) {
    Start-Sleep -Milliseconds 80
    [WinClick]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
    [WinClick]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
}
Write-Output "CLICKED window($X,$Y) screen($sx,$sy)"
