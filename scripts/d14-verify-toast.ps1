param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylT {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
}
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylT]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylT]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root
Log-Step "launched fresh (bundled sample state - NO native session)"

Step "Save As on sample state -> toast must appear" {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $saveAs) { throw "Save As item not found" }
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
  Refresh-Root
  $toast = $null
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "Save As unavailable|Build or open a model") { $toast = $n; break }
  }
  if ($toast) { Log-Step "TOAST TEXT: $toast" }
  else { Log-Step "!! toast NOT found in tree" }
  Save-ScreenShotD14 "$EvidenceDir\toast-refusal-visible.png" $proc
}

Step "build sphere (valid state)" {
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Sphere")
  Start-Sleep -Milliseconds 600
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Plan this feature")
  Start-Sleep -Seconds 2
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameContainsD14 $script:root "Approve")
  Start-Sleep -Seconds 5
}

Step "Save As on valid state -> dialog must open" {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
  $hDlg = [ZylT]::FindWindowW("#32770", "Save ZylForge Project")
  if ($hDlg -ne [IntPtr]::Zero) { Log-Step "DIALOG OPEN: yes (hwnd $hDlg)" }
  else { Log-Step "!! dialog did NOT open" }
  Save-ScreenShotD14 "$EvidenceDir\dialog-open-valid-state.png" $proc
  # Cancel cleanly.
  $dlgRoot = [System.Windows.Automation.AutomationElement]::FromHandle($hDlg)
  $btnCond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, "Cancel")
  $cancel = $dlgRoot.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
  if ($cancel) { Invoke-ElementD14 $cancel }
  Start-Sleep -Milliseconds 500
}
Save-JourneyLog "$EvidenceDir\toast-verify-log.txt"
