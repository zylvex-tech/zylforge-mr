param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylDlg5 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowExW(IntPtr p, IntPtr a, string cls, string title);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessageW(IntPtr h, int msg, IntPtr w, string l);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern IntPtr PostMessageW(IntPtr h, int msg, IntPtr w, IntPtr l);
}
"@
function Focus-Dialog([IntPtr]$h) {
  [ZylDlg5]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylDlg5]::SetForegroundWindow($h)
  [ZylDlg5]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 250
}
$desktop = [Environment]::GetFolderPath("Desktop")
$bareName = "D14_AGENT_RUNTIME_TEST"

# The dialog may still be open from the previous attempt; use it if present.
$hDlg = [ZylDlg5]::FindWindowW("#32770", "Save ZylForge Project")
if ($hDlg -eq [IntPtr]::Zero) {
  Write-Output "NO DIALOG OPEN - relaunching flow not needed; exiting"
  exit 1
}
Log-Step "dialog present (reused)"
Focus-Dialog $hDlg
Start-Sleep -Milliseconds 300
$hComboEx = [ZylDlg5]::FindWindowExW($hDlg, [IntPtr]::Zero, "ComboBoxEx32", $null)
$hEdit = [IntPtr]::Zero
if ($hComboEx -ne [IntPtr]::Zero) {
  $hCombo = [ZylDlg5]::FindWindowExW($hComboEx, [IntPtr]::Zero, "ComboBox", $null)
  if ($hCombo -ne [IntPtr]::Zero) { $hEdit = [ZylDlg5]::FindWindowExW($hCombo, [IntPtr]::Zero, "Edit", $null) }
}
if ($hEdit -eq [IntPtr]::Zero) {
  # Fallback: any direct Edit child.
  $hEdit = [ZylDlg5]::FindWindowExW($hDlg, [IntPtr]::Zero, "Edit", $null)
}
if ($hEdit -eq [IntPtr]::Zero) { Log-Step "no filename edit found"; exit 1 }
$null = [ZylDlg5]::SendMessageW($hEdit, 0x000C, [IntPtr]::Zero, "$desktop\$bareName")   # WM_SETTEXT
Start-Sleep -Milliseconds 500
Log-Step "typed BARE (WM_SETTEXT): $desktop\$bareName"
[ZylDlg5]::PostMessageW($hDlg, 0x0111, [IntPtr]1, [IntPtr]::Zero) | Out-Null   # IDOK -> Save
Start-Sleep -Seconds 4
Log-Step "Save pressed"
$hits = Get-ChildItem -LiteralPath $desktop -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
if ($hits) { foreach ($h in $hits) { Log-Step ("DISK HIT: {0} ({1} bytes)" -f $h.FullName, $h.Length) } }
else { Log-Step "DISK: NOTHING matching $bareName* on the Desktop" }
foreach ($dir in @("$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents", "$env:USERPROFILE\Documents\ZylForge")) {
  $h2 = Get-ChildItem -LiteralPath $dir -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
  foreach ($h in $h2) { Log-Step ("ALSO: {0} ({1} bytes)" -f $h.FullName, $h.Length) }
}
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
Save-ScreenShotD14 "$EvidenceDir\repro-saveas3-end.png" $proc
Save-JourneyLog "$EvidenceDir\repro-saveas3-log.txt"
