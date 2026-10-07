# Verify from the OWNER'S LAUNCH PATH (.verified-install): provenance visible,
# palette finds sketch, Go menu shows Sketch, reopen continuity project,
# sketch leg 6/5/7.
param([string]$ExePath = "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylO { [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Find-ByAidO([string]$aid) {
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
[ZylO]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "provenance + palette sketch check (fresh boot)" {
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "^build ") { Log-Step "PROVENANCE: $n" } }
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylFg5 { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra); }
"@
  [ZylFg5]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylFg5]::SetForegroundWindow($proc.MainWindowHandle)
  [ZylFg5]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 350
  [System.Windows.Forms.SendKeys]::SendWait("^k")
  Start-Sleep -Milliseconds 900
  [System.Windows.Forms.SendKeys]::SendWait("sketch")
  Start-Sleep -Milliseconds 900
  Refresh-Root
  $hits = @()
  foreach ($n in (Get-TreeNamesD14 $script:root)) { if ($n -match "Sketch") { $hits += $n } }
  Log-Step ("palette 'sketch' hits: " + ($hits -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\ownerpath-palette-sketch.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 400
}

Step "Go menu shows Go to Sketch" {
  Refresh-Root
  $go = Find-ByNameD14 $script:root "Go"
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $sk = Find-ByNameContainsD14 $script:root "Go to Sketch"
  if ($sk) { Log-Step "GO MENU: Go to Sketch PRESENT" } else { Log-Step "!! Go to Sketch MISSING" }
  Save-ScreenShotD14 "$EvidenceDir\ownerpath-go-menu.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 300
}

Step "reopen continuity project (typed path)" {
  Nav-Route "Workbench"
  Expand-DetailSectionD14Scrolled "file-load-section"
  $pathInput = $null
  for ($i = 1; $i -le 6 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAidO "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { throw "project-path not found" }
  ($pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\D4_OWNER_CONTINUITY.zylforge.json")
  Start-Sleep -Milliseconds 400
  Invoke-ElementD14 (Find-ByAidO "open-project-btn")
  Start-Sleep -Seconds 6
  Log-Step "project reopened"
}

Step "sketch after reopen (owner path exe)" {
  Nav-Route "Go to Sketch"
  $c = Read-CountersD14 $script:root
  Log-Step "reopened sketch: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") { Log-Step "PERSISTENCE VERIFIED VIA OWNER LAUNCH PATH" }
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "selectable: $(Read-CountersD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\ownerpath-reopened-sketch.png" $proc
}
Save-JourneyLog "$EvidenceDir\ownerpath-verify-log.txt"
