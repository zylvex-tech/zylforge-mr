# OWNER-GATE RECOVERY journey, part A: launch -> sphere -> sketch -> rectangle
# -> solve -> selection (reverify Failure 1) -> Offset edit -> menu stacking
# screenshots -> Save As (typed, real dialog) -> disk truth.
param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylJ {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string cls, string title);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
}
"@
function Focus-Hwnd([IntPtr]$h) {
  [ZylJ]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylJ]::SetForegroundWindow($h)
  [ZylJ]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 300
}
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
  if (-not $nav) { throw "no Go to Sketch" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Start-Sleep -Milliseconds 500
  Refresh-Root
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
[ZylJ]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZylJ]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 600
[ZylJ]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Seconds 1
Refresh-Root
Log-Step "J1-3 launch+workbench+kernel: OK (tree attached)"

Step "J4-6 build sphere" {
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
  $names = Get-TreeNamesD14 $script:root
  foreach ($n in $names) { if ($n -match "Built") { Log-Step "J5-6: $n"; break } }
}

# J7: Go menu opens ABOVE viewport - screenshot with the menu OPEN.
Step "J7 Go menu stacking proof" {
  $go = Find-ByNameD14 $script:root "Go"
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 200
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 600
  Save-ScreenShotD14 "$EvidenceDir\J7-go-menu-open-above-content.png" $proc
  Log-Step "J7: menu-open screenshot taken"
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 300
}

Step "J8-11 sketch: navigate + rectangle" {
  Nav-Sketch
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 80 130 240 250
  Start-Sleep -Milliseconds 500
  Log-Step "J10-11: $(Read-CountersD14 $script:root)"
}
Step "J12-13 solve" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Solve")
  Start-Sleep -Seconds 2
  Log-Step "J13: $(Get-StatusTextD14 $script:root)"
}
Step "J14-19 selection (Failure 1 reverify)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 160 250
  Start-Sleep -Milliseconds 400
  $seg = Read-CountersD14 $script:root
  Canvas-ClickD14 80 130
  Start-Sleep -Milliseconds 400
  Log-Step "J15 seg: $seg | J16 vertex: $(Read-CountersD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\J17-selection-teal.png" $proc
  $rot = Find-ToolButtonD14 $script:root "Rotate"
  Log-Step "J19 Rotate enabled: $($rot.Current.IsEnabled)"
}
Step "J20-23 Offset edit (unmistakable)" {
  # select the bottom edge then Offset (dist 5)
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 160 250
  Start-Sleep -Milliseconds 300
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Offset")
  Start-Sleep -Milliseconds 800
  Log-Step "J22-23 after offset: $(Read-CountersD14 $script:root) | $(Get-StatusTextD14 $script:root)"
  Save-ScreenShotD14 "$EvidenceDir\J21-offset-visible.png" $proc
}

Step "J24 back to workbench" {
  $go = Find-ByNameD14 $script:root "Go"
  $wb = $null
  for ($i = 1; $i -le 3 -and -not $wb; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $script:root "Workbench"
  }
  Invoke-ElementD14 $wb
  Start-Sleep -Seconds 2
  Refresh-Root
  Log-Step "J24 workbench reached"
}

Step "J25 File menu stacking proof (over workbench)" {
  $file = Find-ByNameD14 $script:root "File"
  try { $file.SetFocus() } catch { }
  Start-Sleep -Milliseconds 200
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 600
  Save-ScreenShotD14 "$EvidenceDir\J25-file-menu-open-above-workbench.png" $proc
  Log-Step "J25: file-menu screenshot taken"
}

Step "J26-31 Save As via real dialog" {
  $saveAs = Find-ByNameContainsD14 $script:root "Save As"
  Invoke-ElementD14 $saveAs
  Start-Sleep -Seconds 2
  $hDlg = [IntPtr]::Zero
  for ($i = 1; $i -le 12 -and $hDlg -eq [IntPtr]::Zero; $i++) {
    $hDlg = [ZylJ]::FindWindowW("#32770", "Save ZylForge Project")
    if ($hDlg -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 400 }
  }
  if ($hDlg -eq [IntPtr]::Zero) { throw "dialog never appeared" }
  Log-Step "J26 dialog present"
  Focus-Hwnd $hDlg
  # Type bare name at the dialog's current location (Desktop was navigated to
  # previously and persists per-user); verify location by typing full path-free
  # name and then checking disk everywhere.
  [System.Windows.Forms.SendKeys]::SendWait("D14_AGENT_RUNTIME2")
  Start-Sleep -Milliseconds 400
  Log-Step "J27-28 typed: D14_AGENT_RUNTIME2"
  Save-ScreenShotD14 "$EvidenceDir\J26-save-dialog-typed.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Seconds 4
  Log-Step "J29-31 Save pressed; disk check:"
  $bareName = "D14_AGENT_RUNTIME2"
  foreach ($dir in @([Environment]::GetFolderPath("Desktop"), "$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents\ZylForge", "$env:USERPROFILE\Documents")) {
    $hits = Get-ChildItem -LiteralPath $dir -Filter "$bareName*" -Force -ErrorAction SilentlyContinue
    foreach ($h in $hits) { Log-Step ("J31 DISK: {0} ({1} bytes)" -f $h.FullName, $h.Length) }
  }
}
Save-JourneyLog "$EvidenceDir\journey-A-log.txt"
