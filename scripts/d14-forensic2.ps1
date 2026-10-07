param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class ZylW2 {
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
function Get-Badge {
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Notifications \(") { return $n } }
  return "(no badge)"
}
function Elem-AtPoint([int]$x, [int]$y) {
  $p = New-Object System.Windows.Automation.Point($x, $y)
  return [System.Windows.Automation.AutomationElement]::FromPoint($p)
}
function Describe-El($el) {
  try {
    $c = $el.Current
    $inv = $false
    try { $null = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern); $inv = $true } catch { }
    return ("{0} '{1}' (invoke={2})" -f $c.ControlType.ProgrammaticName, $c.Name, $inv)
  } catch { return "unreachable: $($_.Exception.Message)" }
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylW2]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylW2]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root
Log-Step ("badge before: " + (Get-Badge))

# Build sphere via the PROVEN path so the save gate passes.
Step "sphere build" {
  Expand-DetailSectionD14Scrolled "modelling-panel-section"
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Sphere")
  Start-Sleep -Milliseconds 600
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Plan this feature")
  Start-Sleep -Seconds 2
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameContainsD14 $script:root "Approve")
  Start-Sleep -Seconds 5
  Log-Step ("badge after build: " + (Get-Badge))
}

Step "File menu open (real click)" {
  $file = Find-ByNameD14 $script:root "File"
  $r = $file.Current.BoundingRectangle
  Send-ZylMouseClickD14 ([int]($r.X + $r.Width/2)) ([int]($r.Y + $r.Height/2))
  Start-Sleep -Milliseconds 700
  Refresh-Root
}

Step "Save As: probe point BEFORE click" {
  $item = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $item) { throw "Save As item not visible" }
  $r = $item.Current.BoundingRectangle
  $cx = [int]($r.X + $r.Width/2); $cy = [int]($r.Y + $r.Height/2)
  Log-Step ("item rect center: {0},{1} enabled={2}" -f $cx, $cy, $item.Current.IsEnabled)
  $at = Elem-AtPoint $cx $cy
  Log-Step ("ELEMENT AT POINT: " + (Describe-El $at))
}

Step "REAL click on Save As + immediate polls" {
  $item = Find-ByNameContainsD14 $script:root "Save As"
  $r = $item.Current.BoundingRectangle
  $cx = [int]($r.X + $r.Width/2); $cy = [int]($r.Y + $r.Height/2)
  Send-ZylMouseClickD14 $cx $cy
  Start-Sleep -Milliseconds 600
  $dlg = [ZylW2]::FindWindowW("#32770", "Save ZylForge Project")
  Log-Step ("t+0.6s dialog: {0} | badge: {1}" -f ($dlg -ne [IntPtr]::Zero), (Get-Badge))
  Start-Sleep -Milliseconds 1500
  $dlg = [ZylW2]::FindWindowW("#32770", "Save ZylForge Project")
  Log-Step ("t+2.1s dialog: {0} | badge: {1}" -f ($dlg -ne [IntPtr]::Zero), (Get-Badge))
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Save As unavailable|Save As failed|Build or open") { Log-Step "NOTIF: $n" } }
}

Step "comparison: InvokePattern on the SAME item" {
  $item = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $item) { Log-Step "menu closed; reopening" 
    $file = Find-ByNameD14 $script:root "File"
    $r0 = $file.Current.BoundingRectangle
    Send-ZylMouseClickD14 ([int]($r0.X + $r0.Width/2)) ([int]($r0.Y + $r0.Height/2))
    Start-Sleep -Milliseconds 700
    Refresh-Root
    $item = Find-ByNameContainsD14 $script:root "Save As"
  }
  try {
    ($item.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
    Log-Step "invoked via pattern"
  } catch { Click-ElementD14 $item; Log-Step "invoked via Click-ElementD14 (UIA-center)" }
  Start-Sleep -Seconds 3
  $dlg = [ZylW2]::FindWindowW("#32770", "Save ZylForge Project")
  Log-Step ("after invoke: dialog={0} | badge: {1}" -f ($dlg -ne [IntPtr]::Zero), (Get-Badge))
  if ($dlg -ne [IntPtr]::Zero) {
    Save-ScreenShotD14 "$EvidenceDir\F3-dialog-open.png" $proc
    # Leave the dialog OPEN for inspection; cancel via Escape for cleanliness.
    [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  }
}
Save-ScreenShotD14 "$EvidenceDir\F3-final.png" $proc
Save-JourneyLog "$EvidenceDir\F3-forensic-log.txt"
