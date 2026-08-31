# uia-helpers.ps1 — reusable Windows UI Automation helpers for driving the
# installed ZylForge app. Dot-source: . .\scripts\uia-helpers.ps1
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Win32 window activation (SetForegroundWindow) so SendKeys targets our window.
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylWin32 {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
}
"@

function Send-ZylMouseClick([int]$x, [int]$y) {
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point($x, $y)
  [ZylWin32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)  # LEFTDOWN
  [ZylWin32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)  # LEFTUP
  Start-Sleep -Milliseconds 120
}

function Activate-ZylWindow($ctx) {
  [ZylWin32]::ShowWindow($ctx.Hwnd, 9) | Out-Null  # SW_RESTORE
  [ZylWin32]::SetForegroundWindow($ctx.Hwnd) | Out-Null
  Start-Sleep -Milliseconds 200
}

# Locate the running ZylForge window (exactly one process expected).
function Get-ZylRoot {
  $proc = Get-Process -Name "zylforge-desktop" -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $proc) { throw "zylforge-desktop not running" }
  $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
  if (-not $root) { throw "no UIA root for HWND $($proc.MainWindowHandle)" }
  return @{ Proc = $proc; Root = $root; Hwnd = $proc.MainWindowHandle }
}

# Trigger Chromium accessibility tree materialization (first traversal builds it).
function Invoke-UiaMaterialize($root, [int]$cap = 3000) {
  $null = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,
    [System.Windows.Automation.Condition]::TrueCondition)
}

# Find first descendant element by exact name (NameProperty).
function Find-UiaByName($root, [string]$name, [string]$scope = "Descendants") {
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, $name)
  $tree = [System.Windows.Automation.TreeScope]::$scope
  return $root.FindFirst($tree, $cond)
}

# Find an interactive element by name, preferring Hyperlink/Button/Edit/etc.
# Chromium exposes a ListItem parent + Hyperlink child for nav links; FindAll
# returns the parent first (no InvokePattern), so prefer the clickable child
# and treat ListItem as last resort only.
function Find-UiaInteractive($root, [string]$name) {
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, $name)
  $matches = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
  # Preference order: clickable controls first, ListItem last.
  $preferred = @(
    [System.Windows.Automation.ControlType]::Hyperlink,
    [System.Windows.Automation.ControlType]::Button,
    [System.Windows.Automation.ControlType]::Edit,
    [System.Windows.Automation.ControlType]::ComboBox,
    [System.Windows.Automation.ControlType]::CheckBox
  )
  foreach ($m in $matches) {
    $ct = $m.Current.ControlType
    if ($preferred -contains $ct) { return $m }
  }
  foreach ($m in $matches) {
    if ($m.Current.ControlType -eq [System.Windows.Automation.ControlType]::ListItem) { return $m }
  }
  return $null
}

# Find descendants by exact name, returns all matches.
function FindAll-UiaByName($root, [string]$name) {
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, $name)
  return $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
}

# Invoke a clickable element (Hyperlink/Button). Prefers InvokePattern, else
# SelectionItemPattern, else falls back to a real mouse click at the center.
function Invoke-UiaElement($el) {
  if (-not $el) { throw "element not found" }
  try {
    $invoke = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $invoke.Invoke(); return "invoke"
  } catch { }
  try {
    $sel = $el.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern)
    $sel.Select(); return "select"
  } catch { }
  # Fallback: physical mouse click at element center (DPI-safe via rect).
  $r = $el.Current.BoundingRectangle
  if ($r.Width -le 0 -or $r.Height -le 0) { throw "element has no usable bounds" }
  $cx = [int]($r.X + $r.Width / 2)
  $cy = [int]($r.Y + $r.Height / 2)
  Send-ZylMouseClick $cx $cy
  return "mouse"
}

# Read the visible text of the whole document (flattened). Returns a list.
function Get-UiaTexts($root, [int]$cap = 2000) {
  $textCond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Text)
  $results = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $textCond)
  $out = New-Object System.Collections.Generic.List[string]
  foreach ($r in $results) {
    if ($r.Current.Name) { $out.Add($r.Current.Name) }
  }
  return $out
}

# Screenshot the window bounds to a PNG file. Returns the path.
function Save-ZylScreenshot($ctx, [string]$filePath) {
  $r = $ctx.Root.Current.BoundingRectangle
  if ($r.Width -le 0 -or $r.Height -le 0) { throw "bad bounding rect" }
  $bmp = New-Object System.Drawing.Bitmap([int]$r.Width, [int]$r.Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen([int]$r.X, [int]$r.Y, 0, 0, $bmp.Size)
  $g.Dispose()
  $bmp.Save($filePath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  return $filePath
}
