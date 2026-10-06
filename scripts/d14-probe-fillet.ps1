param([string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
      [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! FAILED: $name : $($_.Exception.Message)" }
}
Step "nav" {
  $go = Find-ByNameD14 $root "Go"
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 600
    $nav = Find-ByNameContainsD14 $root "Go to Sketch"
  }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
}
Set-CanvasOriginFromButton $root "Rect Rectangle"
Step "rectangle" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Rectangle")
  Canvas-DragD14 60 130 220 250
  Start-Sleep -Milliseconds 400
}
Step "fillet corner" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Fillet")
  Canvas-ClickD14 100 130
  Start-Sleep -Milliseconds 300
  Canvas-ClickD14 60 180
  Start-Sleep -Milliseconds 900
}
Log-Step ("counters: " + (Read-CountersD14 $root))
Log-Step ("status: " + (Get-StatusTextD14 $root))
Step "dump message div" {
  $names = Get-TreeNamesD14 $root
  foreach ($n in $names) {
    if ($n -match "refused|edit|kernel|corner|shared|pinned|oversized") { Log-Step "MSG: $n" }
  }
  Dump-TreeD14 $root "$EvidenceDir\probe-fillet-tree.txt" 60000
}
Save-ScreenShotD14 "$EvidenceDir\probe-fillet.png" $proc
Save-JourneyLog "$EvidenceDir\probe-fillet-log.txt"
