# FAILURE 3 reproduction: File -> Save As -> native dialog -> Desktop ->
# BARE filename (no extension, exactly the owner's input) -> inspect disk.
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylDlg3 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
}
"@
function Focus-Dialog([IntPtr]$h) {
  [ZylDlg3]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylDlg3]::SetForegroundWindow($h)
  [ZylDlg3]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 250
}
$desktop = [Environment]::GetFolderPath("Desktop")
Log-Step "desktop path: $desktop"
$bareName = "D14_AGENT_RUNTIME_TEST"

$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root

# 1. Build a sphere at the proven boot state (enables the save gate).
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
Step "build sphere (save gate)" {
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  $sphere = Find-ByNameD14 $script:root "Sphere"
  Scroll-AndClickD14 $sphere
  Start-Sleep -Milliseconds 500
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  $plan = Find-ByNameD14 $script:root "Plan this feature"
  Scroll-AndClickD14 $plan
  Start-Sleep -Seconds 2
  $script:root = Get-ZylRootD14 $proc; $null = Get-TreeNamesD14 $script:root
  $approve = Find-ByNameContainsD14 $script:root "Approve"
  Scroll-AndClickD14 $approve
  Start-Sleep -Seconds 4
}

# 2. File -> Save As...
Step "open File -> Save As (native dialog)" {
  $file = Find-ByNameD14 $script:root "File"
  Invoke-ElementD14 $file
  Start-Sleep -Milliseconds 700
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $saveAs) { Dump-TreeD14 $script:root "$EvidenceDir\repro-file-menu.txt" 30000; throw "no Save As menu item" }
  Log-Step "menu item: '$($saveAs.Current.Name)'"
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
}

# 3. Drive the native dialog: type the BARE name into the filename edit.
Step "drive native dialog (bare filename)" {
  $hDlg = [IntPtr]::Zero
  for ($i = 1; $i -le 10 -and $hDlg -eq [IntPtr]::Zero; $i++) {
    $hDlg = [ZylDlg3]::FindWindowW("#32770", "Save ZylForge Project")
    if ($hDlg -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 400 }
  }
  if ($hDlg -eq [IntPtr]::Zero) { Dump-TreeD14 $script:root "$EvidenceDir\repro-no-dialog.txt" 30000; throw "native Save dialog not found" }
  Log-Step "dialog found"
  Focus-Dialog $hDlg
  $dlgRoot = [System.Windows.Automation.AutomationElement]::FromHandle($hDlg)
  $nameEdit = $null
  for ($i = 1; $i -le 8 -and -not $nameEdit; $i++) {
    $cond = New-Object System.Windows.Automation.PropertyCondition(
      [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
      [System.Windows.Automation.ControlType]::Edit)
    $edits = $dlgRoot.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
    foreach ($e in $edits) {
      $n = $e.Current.Name
      if ($n -match "file name|filename") { $nameEdit = $e; break }
    }
    if (-not $nameEdit -and $edits.Count -ge 1) { $nameEdit = $edits[0] }
    if (-not $nameEdit) { Start-Sleep -Milliseconds 300 }
  }
  if (-not $nameEdit) { throw "filename edit not found in dialog" }
  Log-Step ("filename edit: '" + $nameEdit.Current.Name + "'")
  $vp = $nameEdit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue("$desktop\$bareName")
  Start-Sleep -Milliseconds 400
  Log-Step "typed: $desktop\$bareName  (no extension, as the owner did)"
  $saveBtn = $null
  $btnCond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Button)
  $btns = $dlgRoot.FindAll([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
  foreach ($b in $btns) { if ($b.Current.Name -eq "Save") { $saveBtn = $b; break } }
  if (-not $saveBtn) { throw "Save button not found" }
  Invoke-ElementD14 $saveBtn
  Start-Sleep -Seconds 3
  Log-Step "Save clicked"
}

# 4. Inspect the disk: what ACTUALLY appeared on the Desktop?
Step "inspect Desktop" {
  $hits = Get-ChildItem -LiteralPath $desktop -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
  if ($hits) {
    foreach ($h in $hits) { Log-Step ("DISK: {0} ({1} bytes, {2})" -f $h.FullName, $h.Length, $h.LastWriteTime) }
  } else {
    Log-Step "DISK: NOTHING matching $bareName* on the Desktop"
  }
}
Save-JourneyLog "$EvidenceDir\repro-saveas-log.txt"
