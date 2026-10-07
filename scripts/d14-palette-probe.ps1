param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylP { [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r); }
"@
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if (-not $existing) {
  $script:proc = Start-ZylForge "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe"
  Start-Sleep -Seconds 7
} else {
  $script:proc = $existing | Select-Object -First 1
}
Activate-ZylD14 $proc
[ZylP]::MoveWindow($proc.MainWindowHandle, 0, 0, 1550, 830, $true) | Out-Null
Start-Sleep -Milliseconds 600
Refresh-Root

Step "Ctrl+K palette + type ske" {
  Force-ForegroundD14
  [System.Windows.Forms.SendKeys]::SendWait("^k")
  Start-Sleep -Milliseconds 900
  [System.Windows.Forms.SendKeys]::SendWait("ske")
  Start-Sleep -Milliseconds 800
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  $hits = @()
  foreach ($n in $names) { if ($n -match "Sketch|No commands") { $hits += $n } }
  Log-Step ("palette results: " + ($hits -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\palette-ske-results.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
  Start-Sleep -Milliseconds 300
}

Step "Go menu enumeration at 1550x830" {
  $go = Find-ByNameD14 $script:root "Go"
  try { $go.SetFocus() } catch { }
  Start-Sleep -Milliseconds 200
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 700
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  $goItems = @()
  $inMenu = $false
  foreach ($n in $names) {
    if ($n -match "^Go to |^Go$") { $inMenu = $true; $goItems += $n }
  }
  Log-Step ("Go menu items: " + ($goItems -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\go-menu-1550.png" $proc
  [System.Windows.Forms.SendKeys]::SendWait("{ESC}")
}
Save-JourneyLog "$EvidenceDir\palette-probe-log.txt"
