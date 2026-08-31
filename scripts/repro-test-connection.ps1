# repro-test-connection.ps1 — reproduce the "Test connection does nothing" defect
# in the currently installed app via UIA.
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZW {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
}
"@

function Click($el) {
  try {
    $inv = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $inv.Invoke(); return "invoke"
  } catch {
    $r = $el.Current.BoundingRectangle
    [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point([int]($r.X + $r.Width/2), [int]($r.Y + $r.Height/2))
    [ZW]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero)
    [ZW]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)
    return "mouse"
  }
}

function Materialize($root) {
  $null = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  Start-Sleep -Milliseconds 300
}

$proc = Get-Process -Name "zylforge-desktop" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { Write-Output "NOT RUNNING"; exit 1 }
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
[ZW]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZW]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
Materialize $root

# Navigate to Settings via nav hyperlink.
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "Settings")
$matches = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
foreach ($m in $matches) {
  if ($m.Current.ControlType -eq [System.Windows.Automation.ControlType]::Hyperlink) { Write-Output "Clicking Settings nav..."; Click $m; break }
}
Start-Sleep -Milliseconds 1500
Materialize $root

# Find the Test connection button.
$tc = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "Test connection")
$btns = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $tc)
Write-Output "Test connection buttons found: $($btns.Count)"
foreach ($b in $btns) { Write-Output "  enabled=$($b.Current.IsEnabled) offscreen=$($b.Current.IsOffscreen) type=$($b.Current.ControlType.ProgrammaticName)" }
if ($btns.Count -gt 0) {
  Write-Output "Clicking Test connection...  ($(Click $btns[0]))"
}
Start-Sleep -Milliseconds 2500
Materialize $root

# Collect all status-related text to see if anything changed/rendered.
$textCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
$texts = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $textCond)
Write-Output "--- status-relevant texts after click ---"
foreach ($t in $texts) {
  if ($t.Current.Name -match "onnect|esting|redential|status|READY|ERROR|FAIL|succeeded|failed|Testing") {
    Write-Output "  [$($t.Current.ClassName)] $($t.Current.Name)"
  }
}
