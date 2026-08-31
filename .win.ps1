Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class WM {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
}
"@
function Move-Hwnd([IntPtr]$hwnd, [int]$x, [int]$y, [int]$w, [int]$h) {
  [WM]::SetWindowPos($hwnd, [IntPtr]::Zero, $x, $y, $w, $h, 0x0040) | Out-Null
  $r = New-Object WM+RECT
  [WM]::GetWindowRect($hwnd, [ref]$r) | Out-Null
  "{0} -> x={1} y={2} w={3} h={4}" -f $hwnd, $r.L, $r.T, ($r.R-$r.L), ($r.B-$r.T)
}
