# FORENSIC: exact owner journey with REAL MOUSE clicks (no SendKeys, no
# InvokePattern for the menu path), then enumerate ALL process windows for a
# native dialog (visible or hidden, front or behind).
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null
Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class ZylF {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr lp);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr h, StringBuilder sb, int max);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassNameW(IntPtr h, StringBuilder sb, int max);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint cmd);
  public delegate bool EnumProc(IntPtr h, IntPtr lp);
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
function Click-ByNameReal($root, [string]$needle) {
  # REAL mouse click at the element's center - exactly what a user does.
  $el = Find-ByNameContainsD14 $root $needle
  if (-not $el) { throw "no element matching '$needle'" }
  $r = $el.Current.BoundingRectangle
  Send-ZylMouseClickD14 ([int]($r.X + $r.Width/2)) ([int]($r.Y + $r.Height/2))
  Start-Sleep -Milliseconds 500
  return $el
}
function Enum-ProcessWindows {
  $pid2 = $script:proc.Id
  $script:winList = New-Object System.Collections.Generic.List[string]
  $cb = [ZylF+EnumProc] {
    param($h, $lp)
    $wpid = 0
    [ZylF]::GetWindowThreadProcessId($h, [ref]$wpid) | Out-Null
    if ($wpid -eq $pid2) {
      $tx = New-Object System.Text.StringBuilder 256
      $null = [ZylF]::GetWindowTextW($h, $tx, 256)
      $cn = New-Object System.Text.StringBuilder 256
      $null = [ZylF]::GetClassNameW($h, $cn, 256)
      $vis = [ZylF]::IsWindowVisible($h)
      $script:winList.Add(("hwnd={0} class='{1}' title='{2}' visible={3}" -f $h, $cn.ToString(), $tx.ToString(), $vis))
    }
    return $true
  }
  [void][ZylF]::EnumWindows($cb, [IntPtr]::Zero)
  return $script:winList
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
[ZylF]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylF]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 700
Refresh-Root
Log-Step "launched at 1550x830"

Step "box via AI panel (primitive path)" {
  $prompt = Find-ByNameContainsD14 $script:root "REQUEST A PRIMITIVE"
  if ($prompt) {
    $vp = $prompt.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
    $vp.SetValue("box 100 x 50 x 20 mm")
    Start-Sleep -Milliseconds 300
    $go = $null
    $btnCond = New-Object System.Windows.Automation.PropertyCondition(
      [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
      [System.Windows.Automation.ControlType]::Button)
    $btns = $script:root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
    foreach ($b in $btns) { if ($b.Current.Name -match "Create|Build") { $go = $b; break } }
    if ($go) { Invoke-ElementD14 $go; Start-Sleep -Seconds 6; Refresh-Root }
    $names = Get-TreeNamesD14 $script:root
    foreach ($n in $names) { if ($n -match "100,000|volume|VOLUME") { Log-Step "BOX: $n"; break } }
  } else { throw "no primitive prompt" }
}

Step "sketch journey (real clicks)" {
  Click-ByNameReal $script:root "Go" | Out-Null
  Click-ByNameReal $script:root "Go to Sketch" | Out-Null
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 400
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
  Click-ByNameReal $script:root "Rect Rectangle" | Out-Null
  Canvas-DragD14 80 130 240 250
  Log-Step "rect: $(Read-CountersD14 $script:root)"
  Click-ByNameReal $script:root "Solve" | Out-Null
  Start-Sleep -Seconds 2
  Log-Step "solved: $(Get-StatusTextD14 $script:root)"
  Click-ByNameReal $script:root "Select" | Out-Null
  Canvas-ClickD14 160 250
  Start-Sleep -Milliseconds 400
  Log-Step "seg: $(Read-CountersD14 $script:root)"
  Canvas-ClickD14 80 130
  Start-Sleep -Milliseconds 400
  Log-Step "vertex: $(Read-CountersD14 $script:root)"
  Click-ByNameReal $script:root "Offset" | Out-Null
  Start-Sleep -Milliseconds 800
  Log-Step "offset: $(Read-CountersD14 $script:root) | $(Get-StatusTextD14 $script:root)"
}

Step "Go -> Workbench (real clicks)" {
  Click-ByNameReal $script:root "Go" | Out-Null
  Click-ByNameReal $script:root "Workbench" | Out-Null
  Start-Sleep -Seconds 2
  Refresh-Root
}

Step "File menu (REAL CLICK on trigger)" {
  Click-ByNameReal $script:root "File" | Out-Null
  Save-ScreenShotD14 "$EvidenceDir\F2-file-menu-after-real-click.png" $proc
}

Step "Save As item (REAL CLICK)" {
  $item = Find-ByNameContainsD14 $script:root "Save As"
  if (-not $item) { throw "Save As item NOT FOUND in the open menu" }
  $r = $item.Current.BoundingRectangle
  Log-Step ("item rect: {0},{1} {2}x{3} enabled={4}" -f [int]$r.X, [int]$r.Y, [int]$r.Width, [int]$r.Height, $item.Current.IsEnabled)
  Send-ZylMouseClickD14 ([int]($r.X + $r.Width/2)) ([int]($r.Y + $r.Height/2))
  Start-Sleep -Seconds 3
}

Step "window enumeration + disk check" {
  $wins = Enum-ProcessWindows
  foreach ($w in $wins) { Log-Step "WIN: $w" }
  $desktop = [Environment]::GetFolderPath("Desktop")
  $hits = Get-ChildItem -LiteralPath $desktop -Filter "*RUNTIME3*" -Force -ErrorAction SilentlyContinue
  foreach ($h in $hits) { Log-Step "DISK: $($h.FullName)" }
  Log-Step "notifications check:"
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Save As|SAVE_UNAVAILABLE|unavailable|Build or open") { Log-Step "NOTIF: $n" } }
}
Save-ScreenShotD14 "$EvidenceDir\F2-final-state.png" $proc
Save-JourneyLog "$EvidenceDir\F2-forensic-log.txt"
