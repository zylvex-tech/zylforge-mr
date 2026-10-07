param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylB {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
}
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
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
  Refresh-Root
  Start-Sleep -Milliseconds 500
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}

# J35-37: terminate + relaunch.
Step "J35-37 close + relaunch" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $script:proc
  [ZylB]::ShowWindow($script:proc.MainWindowHandle, 9) | Out-Null
  [ZylB]::MoveWindow($script:proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
  Start-Sleep -Milliseconds 700
  Refresh-Root
  Log-Step "J37 relaunched"
}

# J38-41: reopen the EXACT saved file from the Projects recent list.
Step "J38-41 reopen from Projects" {
  $projects = Find-ByNameD14 $script:root "Projects"
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  Refresh-Root
  $leaf = "1_agent_runtime2.zylforge.json"
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root $leaf
  }
  if (-not $entry) { Dump-TreeD14 $script:root "$EvidenceDir\B-projects-list.txt" 60000; throw "saved project not listed" }
  Log-Step "J39-40 entry: $($entry.Current.Name)"
  try { ($entry.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke() } catch { Click-ElementD14 $entry }
  Start-Sleep -Seconds 6
  Log-Step "J41 open issued"
}

# J42-43: verify 3D restore + navigate to sketch.
Step "J42-43 verify restore + navigate" {
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Regenerated|watertight|Native model") { Log-Step "J42: $n"; break } }
  Nav-Sketch
  Log-Step "J43-44 reopened sketch: $(Read-CountersD14 $script:root)"
}
Save-ScreenShotD14 "$EvidenceDir\J44-reopened-sketch.png" $proc

# J45-47: the Offset edit + constraints survive (5 segments + 7 constraints).
Step "J45-47 verify edit + constraints survived" {
  $c = Read-CountersD14 $script:root
  if ($c -match "Segments:5" -and $c -match "Constraints:7") {
    Log-Step "J45-47 PERSISTENCE VERIFIED: $c (offset edit + parallel link survived)"
  } else {
    Log-Step "!! J45-47 counters differ: $c (expected Segments:5 Constraints:7)"
  }
  # J47: still selectable - click the bottom edge.
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 260
  Start-Sleep -Milliseconds 400
  Log-Step "J47 select after reopen: $(Read-CountersD14 $script:root)"
}

# J48: another edit after reopen (add a point).
Step "J48 edit after reopen" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Point")
  Canvas-ClickD14 300 180
  Start-Sleep -Milliseconds 500
  Log-Step "J48 after add point: $(Read-CountersD14 $script:root)"
}
Save-ScreenShotD14 "$EvidenceDir\J48-edit-after-reopen.png" $proc

# J49: Save again (current path - the reopened project's path).
Step "J49 save again" {
  Invoke-ElementD14 (Find-ByNameD14 $script:root "File")
  Start-Sleep -Milliseconds 600
  $save = Find-ByNameContainsD14 $script:root "Save"
  Invoke-ElementD14 $save
  Start-Sleep -Seconds 3
  $f = Get-Item "C:\Users\MBARIESERVICESLTD\OneDrive\Desktop\1_agent_runtime2.zylforge.json" -ErrorAction SilentlyContinue
  if ($f) { Log-Step ("J49 re-saved: {0} bytes @ {1}" -f $f.Length, $f.LastWriteTime) } else { Log-Step "!! J49 file missing" }
}

# J50: second restart + reopen.
Step "J50 second restart + reopen" {
  $script:proc | Stop-Process -Force
  Start-Sleep -Seconds 2
  $script:proc = Start-ZylForge $ExePath
  Start-Sleep -Seconds 7
  Activate-ZylD14 $script:proc
  Refresh-Root
  $projects = Find-ByNameD14 $script:root "Projects"
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  Refresh-Root
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root "1_agent_runtime2"
  }
  if (-not $entry) { throw "not in recent list on second reopen" }
  try { ($entry.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke() } catch { Click-ElementD14 $entry }
  Start-Sleep -Seconds 6
  Nav-Sketch
  Log-Step "J50 second reopen sketch: $(Read-CountersD14 $script:root)"
}
Save-ScreenShotD14 "$EvidenceDir\J50-second-reopen.png" $proc
Save-JourneyLog "$EvidenceDir\journey-B-log.txt"
