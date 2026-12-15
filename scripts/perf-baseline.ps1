# Performance baseline (Phase 0). Measures REAL kernel operations through the
# shipped step-parser CLI - no synthetic numbers. Writes a JSON record that is
# committed so later phases can be compared against it.
#
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/perf-baseline.ps1
$ErrorActionPreference = "Stop"
$runs = 5
$exe = "target\release\zylforge-step-parser.exe"

Write-Host "building release binary (cached if unchanged)..."
$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
cargo build --release -p zylforge-step-parser 2>&1 | Out-Null
$ErrorActionPreference = $prev
if ($LASTEXITCODE -ne 0) { throw "cargo build failed" }
if (-not (Test-Path $exe)) { throw "missing $exe" }

function Measure-Run([string[]]$argv, [string]$label) {
  $times = @()
  $peak = 0
  for ($i = 0; $i -lt $runs; $i++) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = (Resolve-Path $exe).Path
    $psi.Arguments = ($argv | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join " "
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $proc = [System.Diagnostics.Process]::Start($psi)
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $proc.WaitForExit()
    $sw.Stop()
    if ($proc.ExitCode -ne 0) {
      $err = $proc.StandardError.ReadToEnd()
      throw "$label failed (exit $($proc.ExitCode)): $err"
    }
    if ($proc.PeakWorkingSet64 -gt $peak) { $peak = $proc.PeakWorkingSet64 }
    $times += $sw.ElapsedMilliseconds
    $proc.Dispose()
  }
  $sorted = $times | Sort-Object
  [pscustomobject]@{
    label      = $label
    runs       = $runs
    min_ms     = $sorted[0]
    median_ms  = $sorted[[int][Math]::Floor($sorted.Count / 2)]
    max_ms     = $sorted[-1]
    all_ms     = $times
    peak_ws_mb = [Math]::Round($peak / 1MB, 1)
  }
}

$box = Measure-Run @("--create-box", "100", "50", "20") "create_box_100x50x20 (OCCT build + measure)"
$parse = Measure-Run @("--step-parser", "assets\models\box_10x20x30.step") "step_parse_box_10x20x30"
$out = "$env:TEMP\opencode\perf-export.step"
$export = Measure-Run @("--export-box", "100", "50", "20", $out) "export_box_100x50x20_to_step"

Write-Host "frontend production build..."
$sw = [System.Diagnostics.Stopwatch]::StartNew()
Push-Location apps\desktop
$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
npx vite build 2>&1 | Out-Null
$ErrorActionPreference = $prev
Pop-Location
$sw.Stop()

$media = (Get-ChildItem apps\desktop\public\media -Recurse -File | Measure-Object Length -Sum).Sum
$installer = Get-ChildItem target\release\bundle\nsis -Filter *.exe -ErrorAction SilentlyContinue | Select-Object -First 1

$record = [ordered]@{
  date        = (Get-Date -Format "yyyy-MM-dd")
  commit      = (git rev-parse --short HEAD)
  machine     = [ordered]@{
    os   = [System.Runtime.InteropServices.RuntimeInformation]::OSDescription
    arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
    cpus = [Environment]::ProcessorCount
  }
  kernel_ops  = @($box, $parse, $export)
  frontend_build_ms = $sw.ElapsedMilliseconds
  static = [ordered]@{
    media_pack_kb   = [Math]::Round($media / 1KB, 0)
    nsis_installer_mb = if ($installer) { [Math]::Round($installer.Length / 1MB, 2) } else { $null }
  }
}
$path = "docs\evidence\perf-baseline-$(Get-Date -Format yyyy-MM-dd).json"
New-Item -ItemType Directory -Force -Path docs\evidence | Out-Null
$record | ConvertTo-Json -Depth 6 | Set-Content -Path $path -Encoding UTF8
Write-Host "written: $path"
Get-Content $path
