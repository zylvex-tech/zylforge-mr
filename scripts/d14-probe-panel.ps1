# d14-probe-panel.ps1 - diagnostic: find the file-load divider, log its rect,
# scroll, click, and dump the result. Answers WHY the details will not expand.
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

function Find-InGroupByAidD14($root, [string]$groupAid, [string]$childAid) {
  $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  foreach ($el in $all) {
    if ($el.Current.AutomationId -ne $groupAid) { continue }
    $kids = $el.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    foreach ($k in $kids) {
      if ($k.Current.AutomationId -eq $childAid) { return $k }
    }
  }
  return $null
}

$winR = $root.Current.BoundingRectangle
Log-Step "window rect: $([int]$winR.X),$([int]$winR.Y) $([int]$winR.Width)x$([int]$winR.Height)"

$divider = $null
for ($i = 1; $i -le 10 -and -not $divider; $i++) {
  Start-Sleep -Seconds 2
  $divider = Find-InGroupByAidD14 $root "file-load-section" "load-divider"
}
if (-not $divider) {
  Dump-TreeD14 $root "$EvidenceDir\panel-probe-notree.txt"
  throw "divider not found after 20s"
}
$r = $divider.Current.BoundingRectangle
Log-Step "divider rect: $([int]$r.X),$([int]$r.Y) $([int]$r.Width)x$([int]$r.Height)"
Log-Step "divider class: $($divider.Current.ClassName) / name: '$($divider.Current.Name)' / patterns: $($divider.GetSupportedPatterns() | ForEach-Object { $_.ProgrammaticName })"

# Scroll down a few pages first.
try { $divider.SetFocus() } catch { Log-Step "SetFocus failed" }
for ($i = 1; $i -le 4; $i++) {
  [System.Windows.Forms.SendKeys]::SendWait("{PGDN}")
  Start-Sleep -Milliseconds 400
}
# RE-FIND after scroll (the element reference may be stale).
$divider = Find-InGroupByAidD14 $root "file-load-section" "load-divider"
if (-not $divider) { throw "divider lost after scroll" }
$r2 = $divider.Current.BoundingRectangle
Log-Step "divider rect after scroll: $([int]$r2.X),$([int]$r2.Y)"

Click-ElementD14 $divider
Start-Sleep -Seconds 2

# Did the input appear?
$all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
$found = $false
foreach ($el in $all) {
  if ($el.Current.AutomationId -eq "project-path") { $found = $true; break }
}
Log-Step "project-path present after click: $found"
Dump-TreeD14 $root "$EvidenceDir\panel-probe-tree.txt"
Save-ScreenShotD14 "$EvidenceDir\panel-probe.png" $proc
Save-JourneyLog "$EvidenceDir\panel-probe-log.txt"
Log-Step "PROBE COMPLETE"
