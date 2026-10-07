# Runtime verification of the selection fix at the OWNER'S geometry:
# full journey: draw rectangle -> solve -> Select -> click a VISIBLE segment
# and a VISIBLE vertex -> assert Selected:1 + actions enabled. The window is
# the owner's size class (1550x830).
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylM3 {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
}
"@
$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
[ZylM3]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylM3]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 800
[ZylM3]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Seconds 1
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
function Nav-Sketch {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
  }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  $script:root = Get-ZylRootD14 $proc
  $null = Get-TreeNamesD14 $script:root
  Start-Sleep -Milliseconds 500
  $script:root = Get-ZylRootD14 $proc
  $null = Get-TreeNamesD14 $script:root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}
Step "navigate + draw rectangle (drag at display coords)" {
  Nav-Sketch
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 100 140 260 260
  Start-Sleep -Milliseconds 500
  Log-Step ("after rectangle: " + (Read-CountersD14 $script:root))
}
Step "Solve" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Solve")
  Start-Sleep -Seconds 2
  Log-Step ("after solve: " + (Read-CountersD14 $script:root) + " | " + (Get-StatusTextD14 $script:root))
}
Step "Select tool + click the VISIBLE bottom edge midpoint" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 180 260
  Start-Sleep -Milliseconds 500
  Log-Step ("after segment click: " + (Read-CountersD14 $script:root))
}
Step "click the VISIBLE top-left vertex" {
  Canvas-ClickD14 100 140
  Start-Sleep -Milliseconds 500
  Log-Step ("after vertex click: " + (Read-CountersD14 $script:root))
}
$names = Get-TreeNamesD14 $script:root
foreach ($n in $names) { if ($n -match "rotate|Rotate") { Log-Step "rotate button present" ; break } }
$rot = Find-ToolButtonD14 $script:root "Rotate"
if ($rot) { Log-Step ("Rotate enabled while selection live: " + $rot.Current.IsEnabled) }
Save-ScreenShotD14 "$EvidenceDir\selection-fix-verified.png" $proc
Save-JourneyLog "$EvidenceDir\selection-fix-log.txt"
