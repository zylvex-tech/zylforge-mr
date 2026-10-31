# capture-window.ps1 — record ONLY the ZylForge window (gdigrab title capture),
# 30 fps 1080p-class, H.264. The window is foregrounded + maximized first so
# nothing but the app is in frame.
param(
  [Parameter(Mandatory=$true)][string]$Out,
  [int]$Seconds = 20,
  [string]$Title = "ZylForge Engineering OS"
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
powershell -NoProfile -ExecutionPolicy Bypass -File "$here\window.ps1" -Maximize -Title "$Title" | Out-Null
$ff = "C:\ffmpeg2\ffmpeg-2025-11-24-git-c732564d2e-full_build\bin\ffmpeg.exe"
# Pad onto a 1920x1080 graphite canvas: maximized-window captures can have
# odd heights (libx264 needs even dims) and the brand-colored stage looks
# intentional rather than letterboxed.
& $ff -hide_banner -loglevel error -f gdigrab -framerate 30 -i "title=$Title" -t $Seconds `
  -vf "pad=1920:1080:0:0:color=0x0B0F16" `
  -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -y $Out
Write-Host "captured: $Out ($Seconds s)"
