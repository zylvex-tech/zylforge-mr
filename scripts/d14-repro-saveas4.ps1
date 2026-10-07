param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylDlg6 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowExW(IntPtr p, IntPtr a, string cls, string title);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessageW(IntPtr h, int msg, IntPtr w, string l);
  [DllImport("user32.dll")] public static extern IntPtr PostMessageW(IntPtr h, int msg, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
}
"@
$desktop = [Environment]::GetFolderPath("Desktop")
$bareName = "D14_AGENT_RUNTIME_TEST"
$hDlg = [ZylDlg6]::FindWindowW("#32770", "Save ZylForge Project")
if ($hDlg -eq [IntPtr]::Zero) { Log-Step "dialog gone"; exit 1 }
# Dismiss any Rename error child (class #32770, title Rename) by posting OK (ID 1? the OK button) — use UIA Invoke on button OK.
$errDlg = [ZylDlg6]::FindWindowExW($hDlg, [IntPtr]::Zero, "#32770", "Rename")
if ($errDlg -ne [IntPtr]::Zero) {
  $r = [System.Windows.Automation.AutomationElement]::FromHandle($errDlg)
  $btnCond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, "OK")
  $ok = $r.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
  if ($ok) {
    try { ($ok.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke() } catch { Click-ElementD14 $ok }
    Log-Step "dismissed Rename error"
    Start-Sleep -Milliseconds 500
  }
}
[ZylDlg6]::SetForegroundWindow($hDlg) | Out-Null
Start-Sleep -Milliseconds 300
$hComboEx = [ZylDlg6]::FindWindowExW($hDlg, [IntPtr]::Zero, "ComboBoxEx32", $null)
$hEdit = [IntPtr]::Zero
if ($hComboEx -ne [IntPtr]::Zero) {
  $hCombo = [ZylDlg6]::FindWindowExW($hComboEx, [IntPtr]::Zero, "ComboBox", $null)
  if ($hCombo -ne [IntPtr]::Zero) { $hEdit = [ZylDlg6]::FindWindowExW($hCombo, [IntPtr]::Zero, "Edit", $null) }
}
if ($hEdit -eq [IntPtr]::Zero) { $hEdit = [ZylDlg6]::FindWindowExW($hDlg, [IntPtr]::Zero, "Edit", $null) }
if ($hEdit -eq [IntPtr]::Zero) { Log-Step "no filename edit"; exit 1 }
$null = [ZylDlg6]::SendMessageW($hEdit, 0x000C, [IntPtr]::Zero, $bareName)
Start-Sleep -Milliseconds 400
Log-Step "typed BARE name only: $bareName  (dialog already AT Desktop)"
[ZylDlg6]::PostMessageW($hDlg, 0x0111, [IntPtr]1, [IntPtr]::Zero) | Out-Null
Start-Sleep -Seconds 4
Log-Step "Save pressed"
$hits = Get-ChildItem -LiteralPath $desktop -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
if ($hits) { foreach ($h in $hits) { Log-Step ("DISK HIT: '{0}' ({1} bytes, {2})" -f $h.Name, $h.Length, $h.Extension) } }
else { Log-Step "DISK: NOTHING matching $bareName* on the Desktop" }
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
Save-ScreenShotD14 "$EvidenceDir\repro-saveas4-end.png" $proc
Save-JourneyLog "$EvidenceDir\repro-saveas4-log.txt"
