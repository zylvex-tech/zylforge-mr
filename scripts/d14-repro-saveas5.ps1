param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylD7 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
}
"@
function Focus-Hwnd([IntPtr]$h) {
  [ZylD7]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylD7]::SetForegroundWindow($h)
  [ZylD7]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 300
}
$desktop = [Environment]::GetFolderPath("Desktop")
$bareName = "D14_AGENT_RUNTIME_TEST"
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root

# File -> Save As via keyboard-opened menu (the reliable pattern).
$file = Find-ByNameD14 $script:root "File"
try { $file.SetFocus() } catch { }
Start-Sleep -Milliseconds 250
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Milliseconds 800
$saveAs = Find-ByNameContainsD14 $script:root "Save As"
if (-not $saveAs) { throw "Save As item not found" }
Invoke-ElementD14 $saveAs
Start-Sleep -Seconds 2

# Focus the dialog and TYPE the bare name (human path).
$hDlg = [IntPtr]::Zero
for ($i = 1; $i -le 12 -and $hDlg -eq [IntPtr]::Zero; $i++) {
  $hDlg = [ZylD7]::FindWindowW("#32770", "Save ZylForge Project")
  if ($hDlg -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 400 }
}
if ($hDlg -eq [IntPtr]::Zero) { throw "native dialog never appeared" }
Log-Step "dialog present"
Focus-Hwnd $hDlg
[System.Windows.Forms.SendKeys]::SendWait($bareName)
Start-Sleep -Milliseconds 400
Log-Step "typed BARE name via keyboard: $bareName"
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 4
Log-Step "Enter pressed (Save)"

# Disk truth.
$hits = Get-ChildItem -LiteralPath $desktop -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
if ($hits) { foreach ($h in $hits) { Log-Step ("DISK HIT: '{0}' ({1} bytes)" -f $h.FullName, $h.Length) } }
else { Log-Step "DISK: NOTHING matching $bareName* on the Desktop" }
foreach ($dir in @("$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents\ZylForge")) {
  $h2 = Get-ChildItem -LiteralPath $dir -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
  foreach ($h in $h2) { Log-Step ("ALSO: {0} ({1} bytes)" -f $h.FullName, $h.Length) }
}
Save-ScreenShotD14 "$EvidenceDir\repro-saveas5-end.png" $proc
Save-JourneyLog "$EvidenceDir\repro-saveas5-log.txt"
