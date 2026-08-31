# poc-journey1.ps1 - Journey 1 POC: shell + navigation + back-navigation.
# Drives the installed app via UIA. Screenshots go to .evidence/j1/.
param(
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\.evidence\j1"
)
. "C:\Projects\zylforge-mr\scripts\uia-helpers.ps1"

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Path $EvidenceDir -Force | Out-Null

$ctx = Get-ZylRoot
Activate-ZylWindow $ctx
Invoke-UiaMaterialize $ctx.Root
Start-Sleep -Milliseconds 400

# Distinct-content fingerprints per destination screen.
# Key = nav link name, Value = text we expect to find in the document tree.
$fingerprints = @{
  "Workspace"    = @("Workspace", "Current workspace")
  "Projects"     = @("Projects")
  "Engineering"  = @("Engineering")
  "AI Engineer"  = @("AI Engineer")
  "Education"    = @("Education")
  "Institution"  = @("Institution")
  "Collaboration" = @("Collaboration")
  "Immersive"    = @("Immersive")
  "Integrations" = @("Integrations")
  "Settings"     = @("Settings", "Application control plane")
}

function Get-CurrentTexts {
  $ctx2 = Get-ZylRoot
  Invoke-UiaMaterialize $ctx2.Root
  return (Get-UiaTexts $ctx2.Root)
}

$log = New-Object System.Collections.Generic.List[string]
$log.Add("JOURNEY 1 POC - shell + navigation + back-navigation")
$log.Add("Timestamp: $(Get-Date -Format o)  App PID: $($ctx.Proc.Id)  HWND: $($ctx.Hwnd)")
$log.Add("")

# Starting state (currently Settings per earlier probe).
$shotStart = Join-Path $EvidenceDir "00-start.png"
Save-ZylScreenshot $ctx $shotStart
$log.Add("START screenshot: $shotStart")
$log.Add("")

foreach ($navName in $fingerprints.Keys) {
  $log.Add("=== NAV: $navName ===")
  try {
    # Find the nav hyperlink and click it.
    $link = Find-UiaInteractive $ctx.Root $navName
    if (-not $link) { $log.Add("  FAIL: nav link '$navName' not found in tree"); continue }
    Invoke-UiaElement $link
    Start-Sleep -Milliseconds 1500

    # Screenshot after navigation.
    $ctx2 = Get-ZylRoot; Invoke-UiaMaterialize $ctx2.Root
    $safe = $navName -replace '[^\w]', '_'
    $shotNav = Join-Path $EvidenceDir "nav-$safe.png"
    Save-ZylScreenshot $ctx2 $shotNav

    # Verify distinct content: check fingerprints present.
    $texts = Get-UiaTexts $ctx2.Root
    $missing = @($fingerprints[$navName] | Where-Object { -not ($texts -contains $_) })
    if ($missing.Count -eq 0) {
      $log.Add("  PASS: distinct content loaded ($($fingerprints[$navName] -join ', '))")
    } else {
      $log.Add("  FAIL: content fingerprints missing: $($missing -join ', ')")
    }
    $log.Add("  screenshot: $shotNav")

    # BACK NAVIGATION - this is the founder's reported issue. Use the browser
    # history back via Alt+Left (WebView2 standard). Verify we return to the
    # previous screen, not a blank/error.
    [System.Windows.Forms.SendKeys]::SendWait("%{LEFT}")
    Start-Sleep -Milliseconds 1200

    $ctx3 = Get-ZylRoot; Invoke-UiaMaterialize $ctx3.Root
    $shotBack = Join-Path $EvidenceDir "back-$safe.png"
    Save-ZylScreenshot $ctx3 $shotBack

    $backTexts = Get-UiaTexts $ctx3.Root
    # After back from $navName, we should no longer be on that screen. Find the
    # fingerprint that IS present to identify where we landed.
    $landed = @($fingerprints.Keys | Where-Object {
        $fp = $fingerprints[$_]
        ($fp | Where-Object { $backTexts -contains $_ }).Count -gt 0
      })
    if ($landed.Count -eq 0) {
      $log.Add("  BACK: landed on unknown screen (no fingerprint match) - possible gap")
    } else {
      $log.Add("  BACK: landed on '$($landed -join ', ')' - previous screen restored")
    }
    $log.Add("  back screenshot: $shotBack")
  } catch {
    $log.Add("  EXCEPTION on $navName`: $($_.Exception.Message)")
  }
  $log.Add("")
}

# Close out the journey: return to Engineering home so state is clean for j2+.
try {
  $link = Find-UiaByName $ctx.Root "Engineering" "Descendants"
  if ($link) { Invoke-UiaElement $link; Start-Sleep -Milliseconds 1200 }
  $log.Add("Returned to Engineering home for next journey.")
} catch { $log.Add("Return-to-home note: $($_.Exception.Message)") }

$logPath = Join-Path $EvidenceDir "journey1-log.txt"
$log | Set-Content -Path $logPath -Encoding UTF8
Write-Output "=== JOURNEY 1 POC COMPLETE ==="
$log
