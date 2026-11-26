# Run the repository's static gates locally, the same ones CI enforces.
#
# Windows equivalent of scripts/gates.sh. `python3` is not a valid command on
# a standard Windows install, so this resolves the launcher explicitly.
#
# Usage: powershell -ExecutionPolicy Bypass -File scripts/gates.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

$python = $null
foreach ($candidate in @("python", "py", "python3")) {
    if (Get-Command $candidate -ErrorAction SilentlyContinue) { $python = $candidate; break }
}
if (-not $python) {
    Write-Error "FAIL: no python interpreter found (need python, py, or python3)"
    exit 1
}

$status = 0
$gates = @(
    "registry_check.py",
    "capability_drift_check.py",
    "capability_status_check.py",
    "module_coverage_check.py",
    "crlf_check.py"
)
foreach ($gate in $gates) {
    Write-Host ""
    Write-Host "=== $gate ==="
    & $python "scripts/$gate"
    if ($LASTEXITCODE -ne 0) { $status = 1 }
}

if ($status -ne 0) { Write-Host "`nGATES FAILED" -ForegroundColor Red }
exit $status
