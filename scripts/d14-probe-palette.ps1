# d14-probe-palette.ps1 - decisive palette check: screenshot after Ctrl+K,
# after typing, after ENTER; then dump the tree.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1

$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "attached"

# Navigate to the workbench first (same as journey).
$go = Find-ByNameD14 $root "Go"
if ($go) {
  for ($i = 1; $i -le 3; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-ByNameContainsD14 $root "Workbench"
    if ($wb) { Invoke-ElementD14 $wb; break }
  }
  Start-Sleep -Seconds 2
}
Log-Step "on workbench"

try { $root.SetFocus() } catch { }
Start-Sleep -Milliseconds 300
[System.Windows.Forms.SendKeys]::SendWait("^k")
Start-Sleep -Milliseconds 1200
Save-ScreenShotD14 "$EvidenceDir\palette-after-ctrlk.png" $proc
$pal = Find-ByNameContainsD14 $root "command"
Log-Step "after ctrl+k: palette-ish element present=$([bool]$pal)"

[System.Windows.Forms.SendKeys]::SendWait("save")
Start-Sleep -Milliseconds 800
Save-ScreenShotD14 "$EvidenceDir\palette-after-type.png" $proc

[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 2
Save-ScreenShotD14 "$EvidenceDir\palette-after-enter.png" $proc
Dump-TreeD14 $root "$EvidenceDir\palette-after-enter-tree.txt"
Save-JourneyLog "$EvidenceDir\palette-probe-log.txt"
Log-Step "PROBE COMPLETE"
