# Reproduce the owner flow on the current .verified-install binary:
# 1) fresh boot -> Save As immediately (the screenshot state) -> expect visible refusal
# 2) build box 100x50x20 via workbench create-geometry -> history must record it
# 3) Save As again -> the native dialog must open (regression test)
param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylR1 { [DllImport("user32.dll")] public static extern IntPtr FindWindowW([MarshalAs(UnmanagedType.LPWStr)] string cls, [MarshalAs(UnmanagedType.LPWStr)] string title); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Set-InputValue($el, [string]$value) {
  try {
    ($el.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue($value)
  } catch {
    try { $el.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait($value)
  }
  Start-Sleep -Milliseconds 300
}
function Invoke-SaveAsViaMenu {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $saveAs) { Log-Step "Save As menu item NOT FOUND"; return }
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
}
function Test-SaveDialog {
  $hDlg = [ZylR1]::FindWindowW("#32770", "Save ZylForge Project")
  if ($hDlg -ne [IntPtr]::Zero) {
    Log-Step "SAVE AS DIALOG OPEN: yes (native dialog appeared)"
    try { [System.Windows.Forms.SendKeys]::SendWait("{ESC}") } catch { }
    Start-Sleep -Milliseconds 500
    return $true
  }
  Log-Step "SAVE AS DIALOG OPEN: no"
  return $false
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "route to workbench" {
  $go = Find-ByNameD14 $script:root "Go"
  $wb = $null
  for ($i = 1; $i -le 4 -and -not $wb; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $script:root "Go to Engineering Workbench"
  }
  if (-not $wb) { throw "workbench route item not found" }
  Invoke-ElementD14 $wb
  Start-Sleep -Seconds 2
  Refresh-Root
}

Step "A: Save As on fresh boot (owner screenshot state)" {
  Invoke-SaveAsViaMenu
  Refresh-Root
  $refused = $false
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "Save As unavailable|bundled sample is not a project") { Log-Step ("REFUSAL SHOWN: " + $n); $refused = $true; break }
  }
  $opened = Test-SaveDialog
  if ($refused -and -not $opened) { Log-Step "VERDICT-A: refusal gate fired on fresh boot (by design, visible)" }
  elseif ($opened) { Log-Step "VERDICT-A: dialog opened even on fresh boot (gate missing?)" }
  else { Log-Step "VERDICT-A: no refusal text found and no dialog (inconclusive)" }
}

Step "B: build box 100x50x20 via create-geometry" {
  Refresh-Root
  $prompt = $null
  for ($i = 1; $i -le 6 -and -not $prompt; $i++) {
    Refresh-Root
    $prompt = Find-ByAidD14 "create-prompt"
    if (-not $prompt) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $prompt) { throw "create-prompt not found" }
  Set-InputValue $prompt "box 100 x 50 x 20 mm"
  Refresh-Root
  $plan = Find-ByNameD14 $script:root "Plan operation"
  if (-not $plan) { throw "Plan operation button not found" }
  Scroll-AndClickD14 $plan
  Start-Sleep -Seconds 2
  Refresh-Root
  $approve = Find-ByAidD14 "approve-op-btn"
  if (-not $approve) { $approve = Find-ByNameD14 $script:root "Approve & build" }
  if (-not $approve) { throw "approve button not found" }
  Scroll-AndClickD14 $approve
  Start-Sleep -Seconds 6
  Refresh-Root
  $built = $false; $hist = $false
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "Built") { Log-Step ("BUILT: " + $n); $built = $true }
    if ($n -match "box|box_primitive|100") { if ($n -match "feature|history|listitem|box_prim") { Log-Step ("HISTORY: " + $n); $hist = $true } }
  }
  Log-Step ("built-mark: " + $built + " | history-mark: " + $hist)
}

Step "C: Save As after a real build (regression test)" {
  Refresh-Root
  Invoke-SaveAsViaMenu
  $opened = Test-SaveDialog
  if ($opened) { Log-Step "VERDICT-C: PASS - Save As opens the native dialog after a build" }
  else {
    Refresh-Root
    foreach ($n in (Get-TreeNamesD14 $script:root)) {
      if ($n -match "Save As unavailable|bundled sample is not a project|Save As failed") { Log-Step ("VERDICT-C: FAIL - still refused: " + $n) }
    }
  }
}
Save-ScreenShotD14 "$EvidenceDir\repro-saveas-flow.png" $proc
Save-JourneyLog "$EvidenceDir\repro-saveas-log.txt"
