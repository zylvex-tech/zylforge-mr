# uia.ps1 — UIA interaction toolkit for capturing genuine ZylForge workflows.
# All actions target the ZylForge window. Matching: AutomationId exact, then
# Name exact, then Name contains (in that priority).
# Usage: powershell -File uia.ps1 <action> [args...]
#   dump <outfile> [depth]        walk the app tree (bounded)
#   find <pattern>                print matches: type | name | id | rect
#   click <pattern>               smooth-cursor mouse click at match center
#   invoke <pattern>              InvokePattern.Invoke (no cursor motion)
#   setvalue <pattern> <text>     ValuePattern.SetValue
#   setrange <pattern> <value>    RangeValuePattern.SetValue (spinners)
#   select <pattern>              SelectionItemPattern.Select
#   expand <pattern>              ExpandCollapsePattern.Expand
#   scroll <pattern>              ScrollItemPattern.ScrollIntoView
#   key <text>                    SendKeys
param(
  [Parameter(Mandatory=$true)][string]$Action,
  [string]$Pattern = "",
  [string]$Value = "",
  [string]$Out = "",
  [int]$Depth = 14
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Smooth, visible cursor motion (film requirement), then a real click.
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class M {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
[M]::SetProcessDPIAware() | Out-Null

$proc = Get-Process zylforge-desktop -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $proc) { Write-Error "ZylForge window not running"; exit 1 }
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)

function Find-Match([string]$pattern) {
  $cond = [System.Windows.Automation.Condition]::TrueCondition
  $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
  $hits = @()
  foreach ($e in $all) {
    if ($e.Current.AutomationId -eq $pattern -or $e.Current.Name -eq $pattern) { $hits += ,@($e, 0) }
  }
  if ($hits.Count -eq 0) {
    foreach ($e in $all) {
      if ($pattern -ne "" -and $e.Current.Name -like "*$pattern*") { $hits += ,@($e, 1) }
    }
  }
  return $hits
}

function Get-Rect($e) {
  try {
    $r = $e.Current.BoundingRectangle
    if (-not $r.IsEmpty) {
      foreach ($v in @($r.X, $r.Y, $r.Width, $r.Height)) {
        if ([double]::IsNaN($v) -or [double]::IsInfinity($v) -or [math]::Abs($v) -gt 100000) { return "offscreen" }
      }
      return "{0},{1},{2},{3}" -f [math]::Floor($r.X), [math]::Floor($r.Y), [math]::Floor($r.Width), [math]::Floor($r.Height)
    }
  } catch { }
  return "offscreen"
}

function Click-Center2([int]$tx, [int]$ty) {
  $sx = [System.Windows.Forms.Cursor]::Position.X; $sy = [System.Windows.Forms.Cursor]::Position.Y
  for ($i = 1; $i -le 10; $i++) {
    [M]::SetCursorPos([int]($sx + ($tx - $sx) * $i / 10), [int]($sy + ($ty - $sy) * $i / 10)) | Out-Null
    Start-Sleep -Milliseconds 22
  }
  Start-Sleep -Milliseconds 150
  [M]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 90
  [M]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
}
function Click-Center($e) {
  $r = $e.Current.BoundingRectangle
  $tx = [int]($r.X + $r.Width / 2); $ty = [int]($r.Y + $r.Height / 2)
  # Smooth 12-step cursor glide for genuine on-camera movement.
  $sx = [System.Windows.Forms.Cursor]::Position.X; $sy = [System.Windows.Forms.Cursor]::Position.Y
  for ($i = 1; $i -le 12; $i++) {
    $nx = $sx + ($tx - $sx) * $i / 12; $ny = $sy + ($ty - $sy) * $i / 12
    [M]::SetCursorPos([int]$nx, [int]$ny) | Out-Null
    Start-Sleep -Milliseconds 22
  }
  Start-Sleep -Milliseconds 150
  [M]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)   # down
  Start-Sleep -Milliseconds 90
  [M]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)   # up
}

switch ($Action) {
  "dump" {
    if ($Out -eq "" -and $Pattern -ne "") { $Out = $Pattern }
    $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    $lines = New-Object System.Collections.Generic.List[string]
    foreach ($e in $all) {
      $c = $e.Current
      $lines.Add("[$($c.ControlType.ProgrammaticName)] name='$($c.Name)' id='$($c.AutomationId)' rect=$(Get-Rect $e)")
    }
    if ($Out -ne "") { $lines | Set-Content -Path $Out -Encoding UTF8; Write-Host "dumped: $Out" } else { $lines }
  }
  "find" {
    foreach ($h in (Find-Match $Pattern)) {
      $e = $h[0]
      Write-Output "[$($e.Current.ControlType.ProgrammaticName)] name='$($e.Current.Name)' id='$($e.Current.AutomationId)' rect=$(Get-Rect $e)"
    }
  }
  "click" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    try { ($e.GetCurrentPattern([System.Windows.Automation.ScrollItemPattern])).ScrollIntoView() } catch {}
    Start-Sleep -Milliseconds 250
    Click-Center $e
    Write-Output "clicked '$($e.Current.Name)' at $(Get-Rect $e)"
  }
  "invoke" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    ($e.GetCurrentPattern([System.Windows.Automation.InvokePattern])).Invoke()
    Write-Output "invoked '$($e.Current.Name)'"
  }
  "setvalue" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    ($e.GetCurrentPattern([System.Windows.Automation.ValuePattern])).SetValue($Value)
    Write-Output "setvalue '$($e.Current.Name)' = $Value"
  }
  "setrange" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    ($e.GetCurrentPattern([System.Windows.Automation.RangeValuePattern])).SetValue([double]$Value)
    Write-Output "setrange '$($e.Current.Name)' = $Value"
  }
  "select" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    ($e.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern])).Select()
    Write-Output "selected '$($e.Current.Name)'"
  }
  "expand" {
    $hits = Find-Match $Pattern
    if ($hits.Count -eq 0) { Write-Error "no match: $Pattern"; exit 2 }
    $e = $hits[0][0]
    ($e.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern])).Expand()
    Write-Output "expanded '$($e.Current.Name)'"
  }
  "wtclick" {
    # Wheel-scroll the PAGE until the element's rect is inside the app window,
    # then glide+click. Web panels ignore ScrollIntoView; real wheel events do
    # not. Optional second arg: max wheel notches (default 30).
    $max = if ($Value -ne "") { [int]$Value } else { 30 }
    $hits = $null
    for ($try = 0; $try -lt 10; $try++) {
      $hits = Find-Match $Pattern
      if ($hits.Count -gt 0) { break }
      Start-Sleep -Seconds 2
    }
    $wr = New-Object M+RECT
    [M]::GetWindowRect($proc.MainWindowHandle, [ref]$wr) | Out-Null
    if ($hits.Count -eq 0) { Write-Error "no match after retries: $Pattern"; exit 2 }
    $e = $hits[0][0]
    # Park the cursor over the left panel column for wheel focus.
    [M]::SetCursorPos($wr.L + 380, $wr.T + 290) | Out-Null
    Start-Sleep -Milliseconds 250
    for ($i = 0; $i -lt $max; $i++) {
      $r = $e.Current.BoundingRectangle
      $inView = (-not $r.IsEmpty) -and ($r.Y -ge $wr.T + 100) -and (($r.Y + $r.Height) -le $wr.B - 80)
      if ($inView) { break }
      [M]::mouse_event(0x0800, 0, 0, [uint32]::MaxValue - 119, [UIntPtr]::Zero)  # wheel down (negative delta)
      Start-Sleep -Milliseconds 320
    }
    $r = $e.Current.BoundingRectangle
    if ($r.IsEmpty) { Write-Error "element never scrolled into view: $Pattern"; exit 3 }
    Click-Center $e
    Write-Output "wtclicked '$($e.Current.Name)' at $(Get-Rect $e)"
  }
  "wheelup" {
    $n = if ($Pattern -ne "") { [int]$Pattern } else { 20 }
    $wr = New-Object M+RECT
    [M]::GetWindowRect($proc.MainWindowHandle, [ref]$wr) | Out-Null
    [M]::SetCursorPos($wr.L + 380, $wr.T + 290) | Out-Null
    Start-Sleep -Milliseconds 250
    for ($i = 0; $i -lt $n; $i++) {
      [M]::mouse_event(0x0800, 0, 0, 120, [UIntPtr]::Zero)
      Start-Sleep -Milliseconds 120
    }
    Write-Output "wheeled up $n"
  }
  "clickat" {
    # Direct coordinate click: "x,y" in $Pattern (screen physical px).
    $parts = $Pattern.Split(",")
    Click-Center2 ([int]$parts[0]) ([int]$parts[1])
    Write-Output "clicked at $Pattern"
  }
  "key" {
    # Positional callers put the text in $Pattern; accept either.
    $text = if ($Value -ne "") { $Value } else { $Pattern }
    Start-Sleep -Milliseconds 300
    [System.Windows.Forms.SendKeys]::SendWait($text)
    Write-Output "sent keys: $text"
  }
  default { Write-Error "unknown action: $Action" }
}
