# d14-journey-phase0.ps1 — launch the release app, dump the UI tree so the
# navigation and toolbar names for the 2D Sketch route are driven from
# evidence, not guesses.
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "attached to $($proc.Id) window rect: $($root.Current.BoundingRectangle)"
Dump-TreeD14 $root "$EvidenceDir\phase0-boot-tree.txt"
Save-ScreenShotD14 "$EvidenceDir\phase0-boot.png"
Save-JourneyLog "$EvidenceDir\phase0-log.txt"
