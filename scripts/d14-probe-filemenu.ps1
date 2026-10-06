# d14-probe-filemenu.ps1 - open the File menu and dump the tree so the save
# automation is driven from the real item names, not guesses.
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
Log-Step "attached"

$file = Find-ByNameD14 $root "File"
if (-not $file) { throw "no File trigger" }
Click-ElementD14 $file
Start-Sleep -Seconds 2
Dump-TreeD14 $root "$EvidenceDir\filemenu-tree.txt"
Save-ScreenShotD14 "$EvidenceDir\filemenu.png" $proc
Save-JourneyLog "$EvidenceDir\filemenu-log.txt"
Log-Step "PROBE COMPLETE"
