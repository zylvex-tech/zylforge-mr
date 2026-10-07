# OWNER RETEST #4 pre-verification: the EXACT continuity journey.
# box (AI panel) -> sketch (rect/solve/select/offset) -> Workbench:
# MUST show the SAME native model (NOT the sample) -> Save As dialog opens.
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylC {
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
function Nav-Route([string]$itemNeedle) {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root $itemNeedle
  }
  if (-not $nav) { throw "route item '$itemNeedle' not found" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 400
  Refresh-Root
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylC]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylC]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root

function Find-ByAidJ([string]$aid) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $script:aidHit = $null
  function WA($el) {
    if ($script:aidHit) { return }
    try { if ($el.Current.AutomationId -eq $aid) { $script:aidHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:aidHit) { WA $c; $c = $walker.GetNextSibling($c) }
  }
  WA $script:root
  return $script:aidHit
}
Step "box via AI panel (Plan + Approve & build)" {
  $prompt = $null
  for ($i = 1; $i -le 6 -and -not $prompt; $i++) {
    Refresh-Root
    $prompt = Find-ByAidJ "create-prompt"
    if (-not $prompt) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $prompt) { Dump-TreeD14 $script:root "$EvidenceDir\C-no-prompt.txt" 60000; throw "create-prompt not found after 6 refreshes" }
  Log-Step ("prompt element: " + $prompt.Current.ControlType.ProgrammaticName)
  try {
    $vp = $prompt.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
    $vp.SetValue("box 100 x 50 x 20 mm")
  } catch {
    $prompt.SetFocus() | Out-Null
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait("box 100 x 50 x 20 mm")
  }
  Start-Sleep -Milliseconds 400
  Refresh-Root
  $plan = Find-ByAidJ "plan-op-btn"
  if (-not $plan) { throw "plan-op-btn not found" }
  Scroll-AndClickD14 $plan
  Start-Sleep -Seconds 2
  Refresh-Root
  $approve = Find-ByAidJ "approve-op-btn"
  if (-not $approve) { throw "approve-op-btn not found" }
  Scroll-AndClickD14 $approve
  Start-Sleep -Seconds 5
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Built") { Log-Step "BUILD: $n"; break } }
}

Step "sketch: rect + solve + select + offset" {
  Nav-Route "Go to Sketch"
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 80 130 240 250
  Start-Sleep -Milliseconds 400
  Log-Step "rect: $(Read-CountersD14 $script:root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Solve")
  Start-Sleep -Seconds 2
  Log-Step "solve: $(Get-StatusTextD14 $script:root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 250
  Start-Sleep -Milliseconds 400
  Log-Step "select: $(Read-CountersD14 $script:root)"
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Offset")
  Start-Sleep -Milliseconds 800
  Log-Step "offset: $(Read-CountersD14 $script:root) | $(Get-StatusTextD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\C-journey-sketch-edited.png" $proc
}

Step "THE CRITICAL CHECK: Workbench shows the SAME model" {
  Nav-Route "Workbench"
  $names = Get-TreeNamesD14 $script:root
  $sampleShown = $false
  $primitiveShown = $false
  foreach ($n in $names) {
    if ($n -match "Bundled sample") { $sampleShown = $true }
    if ($n -match "primitive:box") { $primitiveShown = $true }
  }
  Log-Step "sample label present: $sampleShown | primitive:box present: $primitiveShown"
  if ($primitiveShown -and -not $sampleShown) {
    Log-Step "CONTINUITY VERIFIED: Workbench shows the built 100x50x20, NOT the sample"
  } else {
    Log-Step "!! CONTINUITY FAILED: sample=$sampleShown primitive=$primitiveShown"
  }
  Save-ScreenShotD14 "$EvidenceDir\C-workbench-continuity.png" $proc
}

Step "Save As -> native dialog opens" {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
  $hDlg = [ZylC]::FindWindowW("#32770", "Save ZylForge Project")
  if ($hDlg -ne [IntPtr]::Zero) {
    Log-Step "SAVE AS DIALOG OPEN: yes"
    # Save to the controlled path via keyboard (dialog opens on the last dir).
    $desktop = [Environment]::GetFolderPath("Desktop")
    try { [ZylC]::MoveWindow($hDlg, 100, 100, 900, 600, $true) | Out-Null } catch { }
    Start-Sleep -Milliseconds 300
    $proc2 = $script:proc
    $focused = $false
    try {
      Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylFg2 { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); }
"@
      [ZylFg2]::SetForegroundWindow($hDlg) | Out-Null
      $focused = $true
    } catch { }
    Start-Sleep -Milliseconds 300
    [System.Windows.Forms.SendKeys]::SendWait("D14_OWNER_CONTINUITY")
    Start-Sleep -Milliseconds 400
    Log-Step "typed: D14_OWNER_CONTINUITY (bare; dialog at last-used folder)"
    Save-ScreenShotD14 "$EvidenceDir\C-save-dialog.png" $proc
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 4
    foreach ($dir in @($desktop, "$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents\ZylForge", "$env:USERPROFILE\Documents")) {
      $hits = Get-ChildItem -LiteralPath $dir -Filter "D14_OWNER_CONTINUITY*" -Force -ErrorAction SilentlyContinue
      foreach ($h in $hits) { Log-Step ("SAVED ON DISK: {0} ({1} bytes)" -f $h.FullName, $h.Length) }
    }
  } else {
    Log-Step "!! SAVE AS DIALOG DID NOT OPEN"
  }
}
Save-JourneyLog "$EvidenceDir\continuity-journey-log.txt"
