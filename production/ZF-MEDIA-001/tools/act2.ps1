# act2.ps1 — ACT II choreography, executed LIVE during a window recording:
# close the model-tree overlay, build the Flange via Quick Parts, then run the
# approval-gated primitive flow (plan -> approve). Every click is a real,
# visible cursor move. This script does NOT record; run capture separately.
param([string]$Step = "all")
$ErrorActionPreference = "Continue"
$tools = Split-Path -Parent $MyInvocation.MyCommand.Path
switch ($Step) {
  "build" {
    # Close the model-tree overlay if present, then build the Flange.
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" click "Collapse model tree" 2>$null
    Start-Sleep -Seconds 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wheelup 25
    Start-Sleep -Seconds 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wtclick "Flange" 30
    Start-Sleep -Seconds 9
  }
  "plan" {
    # Approval-gated primitive: type intent, plan, approve.
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wtclick "AI & GEOMETRY" 30
    Start-Sleep -Seconds 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" setvalue "create-prompt" "cylinder radius 10 height 30"
    Start-Sleep -Seconds 2
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wtclick "Plan operation" 30
    Start-Sleep -Seconds 6
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wtclick "approve-op-btn" 30
    Start-Sleep -Seconds 12
  }
  "export" {
    powershell -NoProfile -ExecutionPolicy Bypass -File "$tools\uia.ps1" wtclick "STEP EXPORT PATH" 30
  }
}
