param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { throw 'not running' }
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Set-CanvasOriginFromButton $root "Rect Rectangle"
Log-Step ("before: " + (Read-CountersD14 $root))
Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
Canvas-ClickD14 150 88
Start-Sleep -Milliseconds 400
Log-Step ("selected: " + (Read-CountersD14 $root))
Invoke-ElementD14 (Find-ToolButtonD14 $root "Lin Pattern")
Start-Sleep -Milliseconds 900
Log-Step ("after pattern: " + (Read-CountersD14 $root))
Log-Step ("status: " + (Get-StatusTextD14 $root))
$names = Get-TreeNamesD14 $root
foreach ($n in $names) { if ($n -match "select the seed|pattern") { Log-Step "MSG: $n" } }
Save-ScreenShotD14 "$EvidenceDir\step08-pattern.png" $proc
Save-JourneyLog "$EvidenceDir\probe-pattern-log.txt"
