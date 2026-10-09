# Reproduce the owner's inconsistent viewport state: rendered box + "No model"
# tag + "Viewport ready" overlay simultaneously. Drive: boot -> workbench
# (sample renders) -> navigate away -> navigate back; then build a box and
# repeat the navigation (session continuity leg). Screenshots at each stage.
param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime\recovery")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step ("!! FAILED: {0} : {1}" -f $name, $_.Exception.Message) }
}
function Refresh-Root {
  $script:root = Get-ZylRootD14 $script:proc
  $null = Get-TreeNamesD14 $script:root
}
function Nav-Route([string]$itemNeedle) {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root $itemNeedle
  }
  if (-not $nav) { throw "route item '$itemNeedle' not found" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
}
function Log-ViewportState([string]$tag) {
  Refresh-Root
  $stats = $null; $overlay = $false; $metrics = $null
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "triangles .* edges") { $stats = $n }
    if ($n -match "Viewport ready") { $overlay = $true }
    if ($n -match "^6\.000|^6000|6,000") { $metrics = $n }
  }
  Log-Step ("[{0}] stats='{1}' overlayReady={2} sampleMetrics={3}" -f $tag, $stats, $overlay, $metrics)
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "boot -> workbench (sample loads)" {
  Nav-Route "Go to Engineering Workbench"
  Start-Sleep -Seconds 3
  Log-ViewportState "workbench-first"
  Save-ScreenShotD14 "$EvidenceDir\stale-A-workbench-first.png" $proc
}

Step "navigate away to Workspace and back" {
  Nav-Route "Go to Workspace"
  Start-Sleep -Seconds 1
  Log-ViewportState "workspace"
  Nav-Route "Go to Engineering Workbench"
  Start-Sleep -Seconds 3
  Log-ViewportState "workbench-return"
  Save-ScreenShotD14 "$EvidenceDir\stale-B-workbench-return.png" $proc
}

Step "build box then navigate away and back (continuity leg)" {
  $prompt = Find-ByAidD14 "create-prompt"
  if (-not $prompt) { throw "create-prompt not found" }
  try {
    ($prompt.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("box 100 x 50 x 20 mm")
  } catch {
    $prompt.SetFocus() | Out-Null
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait("box 100 x 50 x 20 mm")
  }
  Start-Sleep -Milliseconds 400
  Refresh-Root
  Scroll-AndClickD14 (Find-ByNameD14 $script:root "Plan operation")
  Start-Sleep -Seconds 2
  Refresh-Root
  Scroll-AndClickD14 (Find-ByAidD14 "approve-op-btn")
  Start-Sleep -Seconds 6
  Log-ViewportState "after-build"
  Save-ScreenShotD14 "$EvidenceDir\stale-C-after-build.png" $proc
  Nav-Route "Go to Workspace"
  Start-Sleep -Seconds 1
  Nav-Route "Go to Engineering Workbench"
  Start-Sleep -Seconds 3
  Log-ViewportState "workbench-return-after-build"
  Save-ScreenShotD14 "$EvidenceDir\stale-D-return-after-build.png" $proc
}
Save-JourneyLog "$EvidenceDir\stale-viewport-log.txt"
