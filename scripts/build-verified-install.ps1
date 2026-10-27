# Provenance-stamped release build + silent install to .verified-install.
$ErrorActionPreference = "Stop"
Set-Location C:\Projects\zylforge-mr
$sha = (git rev-parse --short HEAD)
$dirty = git status --porcelain
if ($dirty) { $sha = "$sha-dirty" }
$env:ZLF_GIT_SHA = $sha
$env:ZLF_BUILD_TIME = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
Write-Host "provenance: build $sha at $($env:ZLF_BUILD_TIME)"
& C:\Projects\zylforge-mr\scripts\build-nsis.ps1
$installer = 'C:\Projects\zylforge-mr\target\release\bundle\nsis\ZylForge Desktop_0.1.0_x64-setup.exe'
if (-not (Test-Path $installer)) { throw "installer missing" }
$installDir = 'C:\Projects\zylforge-mr\.verified-install'
# Stop a running app before deleting the dir; a missing process is fine.
# (taskkill writes to native stderr even on success, which PS 7.3+ turns into
# a NativeCommandError under ErrorActionPreference=Stop — use Stop-Process.)
Get-Process zylforge-desktop -ErrorAction SilentlyContinue | Stop-Process -Force
# A running daemon (auto-started by the app) locks its own exe and makes
# staging fail with PermissionDenied - stop it before removing the dir.
# (W-2: the app also stops its daemon on exit; this covers a crashed app
# or a daemon left from an older build.)
Get-Process zylforge-daemon -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 500
if (Test-Path $installDir) { Remove-Item -Recurse -Force $installDir }
New-Item -ItemType Directory -Path $installDir -Force | Out-Null
Start-Process -FilePath $installer -ArgumentList "/S", "/D=$installDir" -Wait
Start-Sleep -Seconds 3
$exe = Join-Path $installDir 'zylforge-desktop.exe'
if (-not (Test-Path $exe)) { throw "installed exe missing" }
Write-Host ("INSTALLED: " + (Get-Item $exe).LastWriteTime)
Write-Host ("SIDECAR:   " + (Test-Path (Join-Path $installDir 'zylforge-step-parser.exe')))
