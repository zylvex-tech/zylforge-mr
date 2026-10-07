param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylV { [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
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
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Find-ByAidV([string]$aid) {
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

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylV]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root

Step "Go menu FULL PAINT check (fresh boot, no project)" {
  $go = Find-ByNameD14 $script:root "Go"
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  $goItems = $names | Where-Object { $_ -match "^Go to " }
  Log-Step ("Go items: " + (($goItems | Select-Object -First 8) -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\V-go-menu-full.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 300
}

Step "palette: Command Palette item -> ske" {
  $go = Find-ByNameD14 $script:root "Go"
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 700
  Refresh-Root
  $cp = Find-ByNameContainsD14 $script:root "Command Palette"
  if (-not $cp) { throw "Command Palette item not in Go menu" }
  Invoke-ElementD14 $cp
  Start-Sleep -Milliseconds 900
  Refresh-Root
  [System.Windows.Forms.SendKeys]::SendWait("ske")
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $hits = @()
  foreach ($n in (Get-TreeNamesD14 $script:root)) { if ($n -match "Sketch") { $hits += $n } }
  Log-Step ("palette ske hits: " + ($hits -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\V-palette-ske-match.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 300
}

Step "reopen continuity project + sketch leg" {
  Nav-Route "Workbench"
  Expand-DetailSectionD14Scrolled "file-load-section"
  $pathInput = $null
  for ($i = 1; $i -le 6 -and -not $pathInput; $i++) {
    Refresh-Root
    $pathInput = Find-ByAidV "project-path"
    if (-not $pathInput) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $pathInput) { throw "project-path not found" }
  ($pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\D4_OWNER_CONTINUITY.zylforge.json")
  Start-Sleep -Milliseconds 400
  $openBtn = Find-ByAidV "open-project-btn"
  Invoke-ElementD14 $openBtn
  Start-Sleep -Seconds 6
  Nav-Route "Go to Sketch"
  $c = Read-CountersD14 $script:root
  Log-Step "reopened sketch: $c"
  if ($c -match "Segments:5" -and $c -match "Constraints:7") { Log-Step "PERSISTENCE LEG VERIFIED post-nav-fix" }
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "select after reopen: $(Read-CountersD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\V-reopened-sketch.png" $proc
}
Save-JourneyLog "$EvidenceDir\nav-fix-verify-log.txt"

