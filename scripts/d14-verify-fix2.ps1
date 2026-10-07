param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylMove2 {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool repaint);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
}
"@
$proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
$script:ZylProc = $proc
# Force NORMAL (restored) state then the owner's exact outer size.
[ZylMove2]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
Start-Sleep -Milliseconds 400
[ZylMove2]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 800
[ZylMove2]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Seconds 1
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
Log-Step ("window now: {0}x{1}" -f ($rc.Right-$rc.Left), ($rc.Bottom-$rc.Top))
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
# Scroll the sketch page HARD (End key) — the sticky toolbar must remain visible.
try { $script:root.SetFocus() } catch { }
Start-Sleep -Milliseconds 200
[System.Windows.Forms.SendKeys]::SendWait("{END}")
Start-Sleep -Milliseconds 600
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
foreach ($label in @("Select", "Rectangle", "Split", "Stretch")) {
  $b = Find-ToolButtonD14 $script:root $label
  if ($b) {
    $r = $b.Current.BoundingRectangle
    $vis = ($r.Y -ge $rc.Top -and $r.Y -le $rc.Bottom -and $r.Height -gt 0)
    Log-Step ("after END-scroll: btn '{0}' Y={1} visible={2}" -f $label, [int]$r.Y, $vis)
  } else { Log-Step "btn '$label' NOT IN TREE" }
}
Save-ScreenShotD14 "$EvidenceDir\fix-verify-sticky-830.png" $proc
Save-JourneyLog "$EvidenceDir\fix-verify2-log.txt"
