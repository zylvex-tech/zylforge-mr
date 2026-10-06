param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Start-ZylForge "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe"
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$script:root = Get-ZylRootD14 $proc
$null = Get-TreeNamesD14 $script:root
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
Step "nav to sketch (verified)" {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Sketch"
  }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  $script:root = Get-ZylRootD14 $proc
  $null = Get-TreeNamesD14 $script:root
  Start-Sleep -Milliseconds 600
  $script:root = Get-ZylRootD14 $proc
  $null = Get-TreeNamesD14 $script:root
  if (-not (Find-ToolButtonD14 $script:root "Trim")) { throw "not on the sketch route" }
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}
Step "rectangle" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Rectangle")
  Canvas-DragD14 60 130 220 250
  Start-Sleep -Milliseconds 500
  Log-Step ("after rect: " + (Read-CountersD14 $script:root))
}
Step "select the TOP edge + linear pattern x3" {
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Select")
  Canvas-ClickD14 140 130
  Start-Sleep -Milliseconds 400
  Log-Step ("selected: " + (Read-CountersD14 $script:root))
  Invoke-ElementD14 (Find-ToolButtonD14 $script:root "Lin Pattern")
  Start-Sleep -Milliseconds 900
  Log-Step ("after pattern: " + (Read-CountersD14 $script:root))
  Log-Step ("status: " + (Get-StatusTextD14 $script:root))
}
Save-ScreenShotD14 "$EvidenceDir\step08-pattern-live.png" $proc
Save-JourneyLog "$EvidenceDir\probe-pattern2-log.txt"
