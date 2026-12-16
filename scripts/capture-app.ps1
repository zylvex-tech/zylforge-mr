# Launches the REAL production binary (built with --features custom-protocol so
# the frontend is embedded rather than pointed at the dev server) and captures
# runtime evidence: a window screenshot plus the Windows UI Automation tree.
#
#   .\scripts\capture-app.ps1 -Label 01-workspace
#   .\scripts\capture-app.ps1 -Label 03-settings -NavName "Settings" -NavTarget "Settings"
param(
  [string]$Label = 'default',
  [string]$NavName = '',      # accessible name of the shell link to activate
  [string]$NavTarget = '',    # substring used to disambiguate the target element
  [int]$SettleSeconds = 8,
  [string]$Exe = 'C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe'
)

$ErrorActionPreference = 'Stop'
$outDir = 'C:\Projects\zylforge-mr\evidence\app'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Add-Type -AssemblyName System.Windows.Forms, System.Drawing, UIAutomationClient, UIAutomationTypes
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class W32 {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdc, uint flags);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public struct RECT { public int Left, Top, Right, Bottom; }
}
'@

# DPI AWARENESS - do not remove.
# This display runs at 125% scaling. Without an explicit DPI-awareness claim the
# process gets a virtualised view: GetWindowRect reports LOGICAL pixels (e.g.
# 1414) while PrintWindow writes PHYSICAL pixels (1767) into the bitmap sized
# from that logical rectangle. The result is a screenshot cropped to the left
# ~80% (= 1/1.25) of the window, which falsely looks like header controls being
# clipped at the right edge. Claiming awareness makes both the rect and the
# bitmap physical, so the capture is complete.
[void][W32]::SetProcessDPIAware()

function Save-WindowShot([IntPtr]$hnd, [string]$path) {
  $r = New-Object W32+RECT
  [void][W32]::GetWindowRect($hnd, [ref]$r)
  $w = $r.Right - $r.Left
  $h = $r.Bottom - $r.Top
  if ($w -le 0 -or $h -le 0) { return $null }
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $hdc = $g.GetHdc()
  # 2 = PW_RENDERFULLCONTENT, required to capture WebView2-composited content
  [void][W32]::PrintWindow($hnd, $hdc, 2)
  $g.ReleaseHdc($hdc)
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  return "{0}x{1}" -f $w, $h
}

# ── launch ──────────────────────────────────────────────────────────────────
$proc = Start-Process -FilePath $Exe -PassThru
Write-Output ("launched pid={0} at {1}" -f $proc.Id, (Get-Date -Format 'HH:mm:ss'))

$hnd = [IntPtr]::Zero
$deadline = (Get-Date).AddSeconds(30)
while ((Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 500
  $proc.Refresh()
  if ($proc.HasExited) { throw "process exited early with code $($proc.ExitCode)" }
  if ($proc.MainWindowHandle -ne [IntPtr]::Zero -and [W32]::IsWindowVisible($proc.MainWindowHandle)) {
    $hnd = $proc.MainWindowHandle
    break
  }
}
if ($hnd -eq [IntPtr]::Zero) { throw 'no visible main window appeared' }
Write-Output ("window handle={0}" -f $hnd)

Start-Sleep -Seconds $SettleSeconds
[void][W32]::SetForegroundWindow($hnd)
Start-Sleep -Seconds 1

$shot = Join-Path $outDir ("{0}.png" -f $Label)
$size = Save-WindowShot $hnd $shot
Write-Output ("screenshot: {0}  ({1})" -f $shot, $size)

# ── optional navigation through the real shell ──────────────────────────────
if ($NavName) {
  $root = [System.Windows.Automation.AutomationElement]::FromHandle($hnd)
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, $NavName)
  $hits = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
  Write-Output ("nav candidates for '{0}': {1}" -f $NavName, $hits.Count)
  $target = $null
  foreach ($el in $hits) {
    if (-not $NavTarget -or $el.Current.Name -like "*$NavTarget*" -or $el.Current.ClassName -like "*$NavTarget*") {
      if (-not $target) { $target = $el }
    }
  }
  if (-not $target -and $hits.Count -gt 0) { $target = $hits[0] }
  if ($target) {
    $pattern = $target.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $pattern.Invoke()
    Write-Output ("invoked '{0}' (class={1})" -f $target.Current.Name, $target.Current.ClassName)
    Start-Sleep -Seconds 4
    $shot2 = Join-Path $outDir ("{0}.png" -f $Label)
    $size2 = Save-WindowShot $hnd $shot2
    Write-Output ("screenshot after nav: {0}  ({1})" -f $shot2, $size2)
  } else {
    Write-Output "NAV TARGET NOT FOUND"
  }
}

# ── UIA tree dump ───────────────────────────────────────────────────────────
$root = [System.Windows.Automation.AutomationElement]::FromHandle($hnd)
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$sb = New-Object System.Text.StringBuilder
function Walk($el, $d) {
  if ($d -gt 40 -or $sb.Length -gt 120000) { return }
  $c = $el.Current
  [void]$sb.AppendLine(('{0}{1} | {2} | "{3}"' -f ('  ' * $d),
      $c.ControlType.ProgrammaticName, $c.ClassName, $c.Name))
  $child = $walker.GetFirstChild($el)
  while ($child -and $sb.Length -lt 120000) {
    Walk $child ($d + 1)
    $child = $walker.GetNextSibling($child)
  }
}
Walk $root 0
$treePath = Join-Path $outDir ("{0}-uia.txt" -f $Label)
Set-Content -Path $treePath -Value $sb.ToString() -Encoding UTF8
Write-Output ("uia tree: {0}  ({1} chars)" -f $treePath, $sb.Length)

$lines = $sb.ToString().Split("`n")
$named = $lines | Where-Object { $_ -match '"[^"]{2,}"' } | Select-Object -First 40
Write-Output "── first named elements ──"
$named | ForEach-Object { Write-Output ("  " + $_.Trim()) }

# leave the app running only if requested; default is to close it
if (-not $env:ZYLFORGE_KEEP_APP) {
  Start-Sleep -Seconds 1
}
Write-Output ("done. pid={0} running={1}" -f $proc.Id, (-not $proc.HasExited))
