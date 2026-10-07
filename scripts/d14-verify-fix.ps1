# Verify the toolbar fix at the OWNER'S failing geometry: a 1550x830 window,
# arriving at the sketch route from a scrolled workbench.
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylMove {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool repaint);
}
"@
$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
# Resize to the owner's exact failing geometry (1550x830 outer).
[ZylMove]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Seconds 2
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
Step "scroll the workbench down (recreate the stale offset)" {
  Expand-DetailSectionD14Scrolled "file-load-section"
  Start-Sleep -Milliseconds 500
}
Step "navigate to sketch at 1550x830" {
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
}
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
Log-Step ("window: {0}x{1}" -f ($rc.Right-$rc.Left), ($rc.Bottom-$rc.Top))
foreach ($label in @("Select", "Line", "Rectangle", "Trim", "Stretch", "Solve")) {
  $b = Find-ToolButtonD14 $script:root $label
  if ($b) {
    $r = $b.Current.BoundingRectangle
    $vis = ($r.Y -ge $rc.Top -and $r.Y -le $rc.Bottom -and $r.Height -gt 0)
    Log-Step ("btn '{0}': Y={1} visible-in-window={2}" -f $label, [int]$r.Y, $vis)
  } else { Log-Step "btn '$label': NOT IN TREE" }
}
Save-ScreenShotD14 "$EvidenceDir\fix-verify-toolbar-visible-1550x830.png" $proc
Save-JourneyLog "$EvidenceDir\fix-verify-log.txt"
