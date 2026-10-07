param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylFg4 { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra); }
"@
function Force-Fg {
  [ZylFg4]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $null = [ZylFg4]::SetForegroundWindow($script:proc.MainWindowHandle)
  [ZylFg4]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 350
}
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
$script:proc = Get-Process -Name 'zylforge-desktop' | Select-Object -First 1
Activate-ZylD14 $proc
Force-Fg
Step "palette ske" {
  [System.Windows.Forms.SendKeys]::SendWait("^k")
  Start-Sleep -Milliseconds 1000
  [System.Windows.Forms.SendKeys]::SendWait("ske")
  Start-Sleep -Milliseconds 900
  Refresh-Root
  $hits = @()
  foreach ($n in (Get-TreeNamesD14 $script:root)) { if ($n -match "Sketch|No commands") { $hits += $n } }
  Log-Step ("palette: " + ($hits -join " | "))
  Save-ScreenShotD14 "$EvidenceDir\palette-ske2.png" $proc
}
