param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { throw 'not running' }
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
$eng = Find-ByNameD14 $root 'Engineering'
Click-ElementD14 $eng
Start-Sleep -Seconds 2
Dump-TreeD14 $root "$EvidenceDir\probe-eng-tree.txt"
Save-JourneyLog "$EvidenceDir\probe-eng-log.txt"
