# d14-probe-walker.ps1 - isolate whether Find-ByAidWalkD14 works at all:
# Go to the workbench, then walker-find create-prompt (visible there).
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1

function Find-ByAidWalkD14($root, [string]$aid) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function Walk2($el) {
    if ($script:hit) { return }
    try { if ($el.Current.AutomationId -eq $aid) { $script:hit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:hit) {
      Walk2 $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:hit = $null
  Walk2 $root
  return $script:hit
}

$proc = Start-ZylForge $ExePath
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "attached"

$el = Find-ByAidWalkD14 $root "create-prompt"
if ($el) { Log-Step "WALKER OK: create-prompt found" } else { Log-Step "WALKER BROKEN: create-prompt NOT found" }

# Also try the raw FindAll for comparison.
$all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
$found2 = $false
foreach ($e in $all) { if ($e.Current.AutomationId -eq "create-prompt") { $found2 = $true; break } }
Log-Step "FINDALL found create-prompt: $found2 (total elements: $($all.Count))"
Save-JourneyLog "$EvidenceDir\walker-probe-log.txt"
Log-Step "PROBE COMPLETE"
