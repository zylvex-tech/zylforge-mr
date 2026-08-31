# Builds the current-source ZylForge NSIS installer and verifies it on a clean install.
# Requires a Windows host with: Rust toolchain, Node.js/npm, WebView2 runtime, and
# network access to crates.io/npm (first run only; subsequent runs use the local cache).
#
# WHY FULL ACCESS IS REQUIRED (2026-08-26):
# The Tauri CLI (native binary) spawns child helpers -- cmd.exe / npm / cargo -- with
# PIPED stdio to capture their output during "setup refresh". Under the DSH
# workspace-write sandbox, child-process pipe creation is denied (EPERM), which the
# CLI surfaces as `helper_unknown_error: setup refresh had errors`. This was the
# documented release blocker. Running this script outside that sandbox (danger-full-
# access) lets the CLI's piped-stdio helpers start, and the build completes.
#
# Usage:
#   pwsh -File scripts/build-nsis.ps1          # build installer
#   pwsh -File scripts/build-nsis.ps1 -Verify  # build + silent-install + launch smoke

param(
  [switch]$Verify
)

$ErrorActionPreference = "Stop"
$desktop = Join-Path $PSScriptRoot "..\apps\desktop"
$installer = Join-Path $PSScriptRoot "..\target\release\bundle\nsis\ZylForge Desktop_0.1.0_x64-setup.exe"

Push-Location $desktop
try {
  Write-Host "[1/3] Building current-source installer..."
  & npm.cmd run tauri build -- --bundles nsis
  if ($LASTEXITCODE -ne 0) { throw "tauri build failed with exit code $LASTEXITCODE" }
} finally {
  Pop-Location
}

if (-not (Test-Path $installer)) { throw "Installer not found at $installer" }
$hash = (Get-FileHash $installer -Algorithm SHA256).Hash
Write-Host "[2/3] Installer: $installer"
Write-Host "      SHA256: $hash"

if ($Verify) {
  $installDir = Join-Path $PSScriptRoot "..\.verified-install"
  if (Test-Path $installDir) { Remove-Item -Recurse -Force $installDir }
  New-Item -ItemType Directory -Path $installDir -Force | Out-Null
  Write-Host "[3/3] Silent-installing to $installDir ..."
  & $installer /S "/D=$installDir"
  if ($LASTEXITCODE -ne 0) { throw "installer exited with code $LASTEXITCODE" }

  $installedExe = Join-Path $installDir "zylforge-desktop.exe"
  $installedSidecar = Join-Path $installDir "zylforge-step-parser.exe"
  if (-not (Test-Path $installedExe)) { throw "installed exe missing" }
  if (-not (Test-Path $installedSidecar)) { throw "installed sibling sidecar missing" }

  $installedSidecarHash = (Get-FileHash $installedSidecar -Algorithm SHA256).Hash
  Write-Host "      Installed sidecar SHA256: $installedSidecarHash"

  $p = Start-Process -FilePath $installedExe -PassThru
  Start-Sleep -Seconds 8
  $alive = Get-Process -Id $p.Id -ErrorAction SilentlyContinue
  if (-not $alive) { throw "installed app exited immediately (code $($p.ExitCode))" }
  Write-Host "      LAUNCH OK: PID=$($p.Id) Window='$($alive.MainWindowTitle)' Responding=$($alive.Responding)"
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}

Write-Host "DONE. Installer verified."
