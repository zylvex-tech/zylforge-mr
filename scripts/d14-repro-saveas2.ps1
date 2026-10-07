param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylDlg4 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern IntPtr PostMessageW(IntPtr h, int msg, IntPtr w, IntPtr l);
}
"@
function Focus-Dialog([IntPtr]$h) {
  [ZylDlg4]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylDlg4]::SetForegroundWindow($h)
  [ZylDlg4]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 250
}
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
$desktop = [Environment]::GetFolderPath("Desktop")
$bareName = "D14_AGENT_RUNTIME_TEST"
$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$proc = Start-ZylForge $ExePath
$script:ZylProc = $proc
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root

Step "build sphere" {
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Sphere")
  Start-Sleep -Milliseconds 600
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Plan this feature")
  Start-Sleep -Seconds 2
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  Scroll-AndClickD14 (Find-ByNameContainsD14 $script:root "Approve")
  Start-Sleep -Seconds 5
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Built|Expected volume") { Log-Step "BUILD: $n"; break } }
}
Step "File -> Save As" {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $saveAs) { $saveAs = Find-ByNameContainsD14 $script:root "Save As" }
  if (-not $saveAs) { Dump-TreeD14 $script:root "$EvidenceDir\repro2-filemenu.txt" 30000; throw "Save As item not found" }
  Log-Step "item: '$($saveAs.Current.Name)'"
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
}
Step "drive dialog with BARE filename" {
  $hDlg = [IntPtr]::Zero
  for ($i = 1; $i -le 12 -and $hDlg -eq [IntPtr]::Zero; $i++) {
    $hDlg = [ZylDlg4]::FindWindowW("#32770", "Save ZylForge Project")
    if ($hDlg -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 400 }
  }
  if ($hDlg -eq [IntPtr]::Zero) { throw "native dialog never appeared" }
  Log-Step "dialog present"
  Focus-Dialog $hDlg
  $dlgRoot = [System.Windows.Automation.AutomationElement]::FromHandle($hDlg)
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Edit)
  $edits = $dlgRoot.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
  if ($edits.Count -lt 1) { throw "no edit in dialog" }
  $nameEdit = $edits[0]
  $vp = $nameEdit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue("$desktop\$bareName")
  Start-Sleep -Milliseconds 400
  Log-Step "typed BARE: $desktop\$bareName"
  [ZylDlg4]::PostMessageW($hDlg, 0x0111, [IntPtr]1, [IntPtr]::Zero) | Out-Null   # IDOK
  Start-Sleep -Seconds 4
  Log-Step "Save pressed"
}
Step "inspect Desktop" {
  Start-Sleep -Seconds 1
  $hits = Get-ChildItem -LiteralPath $desktop -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
  if ($hits) { foreach ($h in $hits) { Log-Step ("DISK HIT: {0} ({1} bytes)" -f $h.FullName, $h.Length) } }
  else { Log-Step "DISK: NOTHING matching $bareName* on the Desktop" }
  # Also check everywhere plausible (OneDrive desktop, Documents, Documents\ZylForge)
  foreach ($dir in @("$env:USERPROFILE\Desktop", "$env:USERPROFILE\OneDrive\Desktop", "$env:USERPROFILE\Documents", "$env:USERPROFILE\Documents\ZylForge")) {
    $h2 = Get-ChildItem -LiteralPath $dir -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
    foreach ($h in $h2) { Log-Step ("ALSO: {0} ({1} bytes)" -f $h.FullName, $h.Length) }
  }
}
Save-ScreenShotD14 "$EvidenceDir\repro-saveas2-end.png" $proc
Save-JourneyLog "$EvidenceDir\repro-saveas2-log.txt"
