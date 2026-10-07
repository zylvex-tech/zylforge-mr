. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class ZylEnum {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr lp);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassNameW(IntPtr h, StringBuilder sb, int max);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr h, StringBuilder sb, int max);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  public delegate bool EnumProc(IntPtr h, IntPtr lp);
}
"@
$hDlg = [ZylEnum]::FindWindowW("#32770", "Save ZylForge Project")
if ($hDlg -eq [IntPtr]::Zero) { Write-Output "dialog gone"; exit 1 }
$cb = [ZylEnum+EnumProc] {
  param($h, $lp)
  $cn = New-Object System.Text.StringBuilder 256
  $null = [ZylEnum]::GetClassNameW($h, $cn, 256)
  $tx = New-Object System.Text.StringBuilder 256
  $null = [ZylEnum]::GetWindowTextW($h, $tx, 256)
  $vis = [ZylEnum]::IsWindowVisible($h)
  if ($vis) { Write-Output ("child: class='{0}' text='{1}'" -f $cn.ToString(), $tx.ToString()) }
  return $true
}
[void][ZylEnum]::EnumChildWindows($hDlg, $cb, [IntPtr]::Zero)
