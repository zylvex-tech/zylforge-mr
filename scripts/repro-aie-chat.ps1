# repro-aie-chat.ps1 - Drive the AI Engineer screen (/app/ai) in the installed
# app: select the OpenAI-compatible provider, send a real prompt, wait, and
# dump the assistant reply that actually comes back (streamed or not).
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZW4 {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
}
"@

function Click($el) {
  try { $inv = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern); $inv.Invoke(); return "invoke" }
  catch {
    $r = $el.Current.BoundingRectangle
    [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point([int]($r.X + $r.Width/2), [int]($r.Y + $r.Height/2))
    [ZW4]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero); [ZW4]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)
    return "mouse"
  }
}
function SetValue($el, [string]$value) {
  $vp = $el.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue($value)
}
function Materialize($root) {
  $null = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  Start-Sleep -Milliseconds 300
}
function FindByNameAndType($root, [string]$name, $type) {
  $cond = New-Object System.Windows.Automation.AndCondition(
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $name)),
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, $type)))
  return $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
}
function Dump($label, $root) {
  Write-Output "=== $label ==="
  $tc = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
  foreach ($t in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $tc)) {
    $n = $t.Current.Name
    if ($n -and $n.Trim()) { Write-Output "  [text] $n" }
  }
}

$proc = Get-Process -Name "zylforge-desktop" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { Write-Output "NOT RUNNING"; exit 1 }
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
[ZW4]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZW4]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
Materialize $root

# Navigate to AI Engineer.
$navCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "AI Engineer")
$nav = $null
foreach ($m in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $navCond)) {
  if ($m.Current.ControlType -eq [System.Windows.Automation.ControlType]::Hyperlink) { $nav = $m; break }
}
if (-not $nav) { Write-Output "AI Engineer nav not found"; exit 1 }
Write-Output "Nav -> $(Click $nav)"
Start-Sleep -Milliseconds 2000
Materialize $root
Dump "AI Engineer screen" $root

# Select the provider in the ComboBox (provider select).
$cb = $null
$cbCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::ComboBox)
foreach ($c in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cbCond)) {
  if ($c.Current.Name -match "rovider") { $cb = $c; break }
}
if ($cb) {
  Write-Output "ComboBox found: '$($cb.Current.Name)'"
  try {
    $sel = $cb.GetCurrentPattern([System.Windows.Automation.SelectionPattern]::Pattern)
    $sel.AddToSelection($sel.Current.GetSelection()[0])
  } catch {}
  # Try ValuePattern to pick the OpenAI-compatible option by typing.
  try {
    $vp = $cb.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
    $vp.SetValue("OpenAI-compatible")
    Write-Output "Set combo to OpenAI-compatible"
  } catch { Write-Output "Combo set failed: $($_.Exception.Message)" }
} else {
  Write-Output "No provider ComboBox found"
}
Start-Sleep -Milliseconds 800
Materialize $root

# Find the composer Edit and type a prompt.
$edit = $null
$editCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)
foreach ($e in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $editCond)) {
  $n = $e.Current.Name
  if ($n -match "omposer|Message|Describe|prompt|engineering goal") { $edit = $e; break }
}
if (-not $edit) {
  # Fall back to a Text control with the placeholder.
  $editCond2 = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
  foreach ($e in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $editCond2)) {
    if ($e.Current.Name -match "Describe an engineering goal|Ask about|engineering goal") { $edit = $e; break }
  }
}
if (-not $edit) { Write-Output "Composer not found"; exit 1 }
Write-Output "Composer: '$($edit.Current.Name)' type=$($edit.Current.ControlType)"
try { SetValue $edit "Design a simple 40x40x10 mm box with 4 corner holes" ; Write-Output "Typed prompt via ValuePattern" }
catch { Write-Output "ValuePattern failed: $($_.Exception.Message)" }
Start-Sleep -Milliseconds 400
Dump "after typing" $root

# Click Send.
$send = FindByNameAndType $root "Send" ([System.Windows.Automation.ControlType]::Button)
if (-not $send) {
  # Try any button with Send.
  $btnCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
  foreach ($b in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $btnCond)) {
    if ($b.Current.Name -match "Send") { $send = $b; break }
  }
}
if (-not $send) { Write-Output "Send button not found"; exit 1 }
Write-Output "Send -> $(Click $send)"
Write-Output "Waiting for reply..."
Start-Sleep -Seconds 25
Materialize $root
Dump "AI Engineer reply (25s)" $root
Start-Sleep -Seconds 10
Materialize $root
Dump "AI Engineer reply (35s)" $root
