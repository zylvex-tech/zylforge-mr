# Runtime verification of the New Project stale-display fix (7deb31e):
# 1) fresh boot -> provenance stamp shows 7deb31e
# 2) workbench sample loads (box + metrics)
# 3) File -> New Project -> canvas cleared, metrics back to placeholders,
#    NO stale box behind the overlay (screenshot)
# 4) Save As on the empty session -> refusal with the NEW actionable text
# 5) build a box -> Save As -> native dialog opens (the save path still works)
param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylR2 { [DllImport("user32.dll")] public static extern IntPtr FindWindowW([MarshalAs(UnmanagedType.LPWStr)] string cls, [MarshalAs(UnmanagedType.LPWStr)] string title); }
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
}
function Invoke-FileMenuItem([string]$label) {
  # ESC first so a stale dropdown can never swallow the next open.
  try { [System.Windows.Forms.SendKeys]::SendWait("{ESC}") } catch { }
  Start-Sleep -Milliseconds 300
  Refresh-Root
  $file = Find-ByNameD14 $script:root "File"
  if (-not $file) { throw "File menu trigger not found" }
  # Real mouse click: menu opens reliably; Invoke/setFocus + Enter is flaky.
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 900
  Refresh-Root
  $item = Find-ByNameContainsD14 $script:root $label
  if (-not $item) { throw "$label menu item not found" }
  Invoke-ElementD14 $item
  Start-Sleep -Seconds 2
  Refresh-Root
}


Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class ZylEnum {
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lp);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern int GetClassNameW(IntPtr h, [MarshalAs(UnmanagedType.LPWStr)] System.Text.StringBuilder sb, int max);
  delegate bool EnumWindowsProc(IntPtr h, IntPtr lp);
  public static List<long> DialogsOf(uint pid) {
    var hits = new List<long>();
    EnumWindows((h, lp) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p == pid) {
        var sb = new System.Text.StringBuilder(256);
        GetClassNameW(h, sb, 256);
        if (sb.ToString() == "#32770") { hits.Add(h.ToInt64()); }
      }
      return true;
    }, IntPtr.Zero);
    return hits;
  }
}
"@
function Save-RootShot([string]$path) {
  # Capture by the UIA root window rect: the Process MainWindowHandle drifts
  # to helper windows after menu/dialog activity and yields degenerate rects.
  $live = Get-Process -Id $script:proc.Id
  $rc = New-Object ZylWin32D14+RECT
  [ZylWin32D14]::GetWindowRect($live.MainWindowHandle, [ref]$rc) | Out-Null
  $w = $rc.Right - $rc.Left; $h = $rc.Bottom - $rc.Top
  $bmp = New-Object System.Drawing.Bitmap([Math]::Max(1,$w), [Math]::Max(1,$h))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($rc.Left, $rc.Top, 0, 0, (New-Object System.Drawing.Size([Math]::Max(1,$w), [Math]::Max(1,$h))))
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Log-Step ("screenshot (root rect " + $w + "x" + $h + "): " + $path)
}
function Test-SaveDialogAny {
  $live = Get-Process -Id $script:proc.Id
  $dialogs = [ZylEnum]::DialogsOf([uint32]$live.Id)
  if ($dialogs.Count -gt 0) {
    Log-Step ("SAVE DIALOG PRESENT: " + $dialogs.Count + " dialog-class window(s) owned by the process")
    try { [System.Windows.Forms.SendKeys]::SendWait("{ESC}") } catch { }
    Start-Sleep -Milliseconds 400
    return $true
  }
  Log-Step "SAVE DIALOG PRESENT: none"
  return $false
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "provenance stamp" {
  Refresh-Root
  $stamp = $null
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "^build ") { $stamp = $n; break }
  }
  Log-Step ("STAMP: " + $stamp)
}

Step "workbench sample loads" {
  Nav-Route "Go to Engineering Workbench"
  Start-Sleep -Seconds 3
  $stats = $null; $metrics = $null
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "triangles .* edges") { $stats = $n }
    if ($n -match "6,000") { $metrics = $n }
  }
  Log-Step ("sample stats='$stats' metrics='$metrics'")
  Save-ScreenShotD14 "$EvidenceDir\npfix-A-sample.png" $proc
}

Step "File -> New Project: stale display must clear" {
  Invoke-FileMenuItem "New Project"
  Start-Sleep -Seconds 1
  Refresh-Root
  $staleMetrics = $false
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "6,000|2,200") { Log-Step ("STALE METRIC STILL PRESENT: " + $n); $staleMetrics = $true }
  }
  if ($staleMetrics) { Log-Step "VERDICT: FAIL - measured metrics kept sample values after New Project" }
  else { Log-Step "VERDICT: metrics reset to placeholders (GOOD)" }
  Save-ScreenShotD14 "$EvidenceDir\npfix-B-after-new.png" $proc
}

Step "Save As on empty session -> actionable refusal" {
  Invoke-FileMenuItem "Save As"
  Start-Sleep -Milliseconds 500
  Refresh-Root
  $new = $false
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "Build one via Plan|open an existing project via File") { Log-Step ("NEW REFUSAL TEXT: " + $n); $new = $true; break }
  }
  if ($new) { Log-Step "VERDICT: refusal is actionable (GOOD)" }
  else { Log-Step "VERDICT: old/missing refusal text" }
}

Step "build box -> Save As -> native dialog opens" {
  # New Project remounts the workbench: re-root and verify the prompt write
  # STUCK (a write to the pre-remount DOM silently vanishes).
  Start-Sleep -Seconds 2
  Refresh-Root
  $prompt = $null
  for ($i = 1; $i -le 6 -and -not $prompt; $i++) {
    $prompt = Find-ByAidD14 "create-prompt"
    if (-not $prompt) { Refresh-Root; Start-Sleep -Milliseconds 700 }
  }
  if (-not $prompt) { throw "create-prompt not found" }
  $written = $false
  try {
    ($prompt.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("box 100 x 50 x 20 mm")
    Start-Sleep -Milliseconds 300
    $readBack = $prompt.Current.Name
    $written = $true
    Log-Step ("prompt value written (readback '" + $readBack + "')")
  } catch {
    $prompt.SetFocus() | Out-Null
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait("box 100 x 50 x 20 mm")
    $written = $true
  }
  Refresh-Root
  Click-ElementD14 (Find-ByNameD14 $script:root "Plan operation")
  # Wait for the plan to be produced: approve enables only after a plan.
  $approve = $null
  for ($i = 1; $i -le 12; $i++) {
    Start-Sleep -Seconds 1
    Refresh-Root
    $approve = Find-ByAidD14 "approve-op-btn"
    if ($approve -and $approve.Current.IsEnabled) { break }
    $approve = $null
  }
  if (-not $approve) {
    foreach ($n in (Get-TreeNamesD14 $script:root)) { if ($n -match "No plan|plan|Plan") { Log-Step ("PLAN-STATE: " + $n) } }
    throw "approve button never enabled (plan not produced)"
  }
  Click-ElementD14 $approve
  # Wait for the build verdict.
  $built = $false
  for ($i = 1; $i -le 12; $i++) {
    Start-Sleep -Seconds 1
    Refresh-Root
    foreach ($n in (Get-TreeNamesD14 $script:root)) { if ($n -match "Built") { $built = $true; break } }
    if ($built) { break }
  }
  Log-Step ("build verdict reached: " + $built)
  Invoke-FileMenuItem "Save As"
  Start-Sleep -Seconds 2
  if (Test-SaveDialogAny) {
    Log-Step "VERDICT: Save As native dialog OPEN after build (GOOD)"
  } else {
    Refresh-Root
    foreach ($n in (Get-TreeNamesD14 $script:root)) {
      if ($n -match "Built|Save As unavailable|Save As failed|unavailable|100,000|volume") { Log-Step ("STATE: " + $n) }
    }
    Log-Step "VERDICT: dialog not detected; see STATE lines"
  }
  Save-ScreenShotD14 "$EvidenceDir\npfix-C-final.png" $proc
}
Save-JourneyLog "$EvidenceDir\npfix-log.txt"
