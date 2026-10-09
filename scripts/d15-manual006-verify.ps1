# D1.5-MANUAL-006 verification: ModellingPanel extrude on the XY datum plane
# (fix ff658f3: authoring/regeneration resolved plane refs datum-blind).
# Journey: Go to Modelling Workspace -> Extrude -> rectangle profile on
# "XY Plane (datum)" -> Plan this feature -> Approve and build -> the panel
# must report "Built. Measured volume ..." (no REFERENCE_INVALIDATED).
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
function Set-InputValue($el, [string]$value) {
  try {
    ($el.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue($value)
  } catch {
    try { $el.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("^a")
    [System.Windows.Forms.SendKeys]::SendWait($value)
  }
  Start-Sleep -Milliseconds 300
}

$existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
if ($existing) { $existing | Stop-Process -Force; Start-Sleep -Seconds 2 }
$script:proc = Start-ZylForge "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Start-Sleep -Seconds 7
Activate-ZylD14 $proc
Refresh-Root
Log-Step ("EXE: " + $proc.Path)

Step "route: Modelling Workspace" {
  $go = Find-ByNameD14 $script:root "Go"
  $nav = $null
  for ($i = 1; $i -le 4 -and -not $nav; $i++) {
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $nav = Find-ByNameContainsD14 $script:root "Go to Modelling Workspace"
  }
  if (-not $nav) { throw "Go to Modelling Workspace not found" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
  Refresh-Root
  Log-Step "routed to Modelling Workspace"
}

Step "pick Extrude" {
  $kind = $null
  for ($i = 1; $i -le 4 -and -not $kind; $i++) {
    Refresh-Root
    $kind = Find-ByNameD14 $script:root "Extrude"
    if (-not $kind) { Start-Sleep -Milliseconds 700 }
  }
  if (-not $kind) { throw "Extrude op-choice not found" }
  Invoke-ElementD14 $kind
  Start-Sleep -Milliseconds 500
  Refresh-Root
  Log-Step "extrude op selected"
}

Step "profile: rectangle on XY datum plane" {
  # PLANE select: the combobox exposes only Text/ScrollItem UIA patterns (no
  # Value/ExpandCollapse), and SendKeys needs a real foreground window - which
  # the OS never grants on activation, but DOES grant to a clicked window. So:
  # click the select open, then Home/Down/Enter commits "XY Plane (datum)"
  # (options: "Model space (no plane)", then the three datum planes).
  $plane = Find-ByNameD14 $script:root "PLANE"
  if (-not $plane) { throw "PLANE select not found" }
  Scroll-AndClickD14 $plane
  Start-Sleep -Milliseconds 700
  [System.Windows.Forms.SendKeys]::SendWait("{HOME}")
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{DOWN}")
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 600
  Refresh-Root
  $onPlane = $false
  foreach ($n in (Get-TreeNamesD14 $script:root)) {
    if ($n -match "profile is read on that plane") { $onPlane = $true; break }
  }
  if (-not $onPlane) { throw "plane governance note did not switch - datum selection failed" }
  Log-Step "plane set to XY datum (governance note confirms attachment)"
  # Shape already defaults to Rectangle; set dimensions via ValuePattern
  # (works without focus).
  $w = Find-ByNameD14 $script:root "WIDTH (MM)"
  if ($w) { Set-InputValue $w "100" } else { Log-Step "note: WIDTH input not found by name" }
  $h = Find-ByNameD14 $script:root "HEIGHT (MM)"
  if ($h) { Set-InputValue $h "60" } else { Log-Step "note: HEIGHT input not found by name" }
  Log-Step "profile + plane set"
}

Step "plan + approve and build" {
  Refresh-Root
  $plan = Find-ByNameD14 $script:root "Plan this feature"
  if (-not $plan) { throw "no 'Plan this feature' button" }
  Scroll-AndClickD14 $plan
  Start-Sleep -Seconds 2
  Refresh-Root
  $approve = Find-ByNameD14 $script:root "Approve and build"
  if (-not $approve) { throw "no 'Approve and build' button (plan failed?)" }
  Scroll-AndClickD14 $approve
  Start-Sleep -Seconds 6
  Refresh-Root
}

Step "verdict" {
  Refresh-Root
  $names = Get-TreeNamesD14 $script:root
  $built = $false
  $bad = $false
  foreach ($n in $names) {
    if ($n -match "Built\. Measured volume") { Log-Step ("BUILD-OK: " + $n); $built = $true }
    if ($n -match "REFERENCE_INVALIDATED|REFERENCE_MISSING|failed to|Build failed") { Log-Step ("BUILD-BAD: " + $n); $bad = $true }
  }
  if ($built -and -not $bad) { Log-Step "VERDICT: extrude on XY datum plane BUILT (GOOD)" }
  elseif ($bad) { Log-Step "VERDICT: build failed (BAD)" }
  else { Log-Step "VERDICT: no built/failed marker found (inconclusive)" }
}
Save-ScreenShotD14 "$EvidenceDir\manual006-verify.png" $proc
Save-JourneyLog "$EvidenceDir\manual006-log.txt"
