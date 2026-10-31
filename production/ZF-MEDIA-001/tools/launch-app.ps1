# launch-app.ps1 — start the installed ZylForge with the WebView2 remote
# debugging port (CDP) for the film's input automation. The port is local-only
# (127.0.0.1) and the app is closed after each take.
param([int]$Port = 9222)
$ErrorActionPreference = "Stop"
Get-Process zylforge-desktop -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-port=$Port"
Start-Process "C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe"
Write-Host "launched with CDP port $Port"
