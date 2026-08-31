param(
  [string]$Action = "nav-aie",
  [int]$ClickIndex = -1,
  [string]$Name = ""
)
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$root = [System.Windows.Automation.AutomationElement]::RootElement
$nameCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS | Phase 1")
$w = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $nameCond)
if (-not $w) { Write-Output "NO WINDOW"; exit 1 }
$paneCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS - Web content")
$pane = $w.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $paneCond)
if (-not $pane) { Write-Output "NO PANE"; exit 1 }

if ($Action -eq "nav-aie") {
  $aiLink = $pane.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "AI Engineer")))
  if (-not $aiLink) { Write-Output "AI ENGINEER LINK NOT FOUND"; exit 1 }
  $r = $aiLink.Current.BoundingRectangle
  $x = [int]($r.X + $r.Width/2); $y = [int]($r.Y + $r.Height/2)
  Write-Output ("LINK RECT: {0},{1} {2}x{3} center={4},{5}" -f $r.X, $r.Y, $r.Width, $r.Height, $x, $y)
  # Move mouse and click via user32
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ClickHelper {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, System.UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
'@
  $proc = Get-Process zylforge-desktop | Select-Object -First 1
  [ClickHelper]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
  Start-Sleep -Milliseconds 400
  [ClickHelper]::SetCursorPos($x, $y) | Out-Null
  Start-Sleep -Milliseconds 200
  [ClickHelper]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 120
  [ClickHelper]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)
  Write-Output ("CLICKED AI ENGINEER at {0},{1}" -f $x, $y)
  Start-Sleep -Seconds 8
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  Write-Output ("TOTAL AFTER: {0}" -f $all.Count)
  $mic = $pane.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "Voice input")))
  if ($mic) {
    Write-Output ("MIC FOUND: enabled={0} rect={1}" -f $mic.Current.IsEnabled, $mic.Current.BoundingRectangle)
  } else {
    Write-Output "MIC NOT FOUND"
  }
} elseif ($Action -eq "click-name") {
  $el = $pane.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $Name)))
  if (-not $el) { Write-Output ("ELEMENT NOT FOUND: {0}" -f $Name); exit 1 }
  $r = $el.Current.BoundingRectangle
  $x = [int]($r.X + $r.Width/2); $y = [int]($r.Y + $r.Height/2)
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ClickHelper2 {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, System.UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
'@
  $proc = Get-Process zylforge-desktop | Select-Object -First 1
  [ClickHelper2]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
  Start-Sleep -Milliseconds 300
  [ClickHelper2]::SetCursorPos($x, $y) | Out-Null
  Start-Sleep -Milliseconds 150
  [ClickHelper2]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 100
  [ClickHelper2]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)
  Write-Output ("CLICKED '{0}' at {1},{2}" -f $Name, $x, $y)
} elseif ($Action -eq "dump-names") {
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  Write-Output ("TOTAL: {0}" -f $all.Count)
  for ($i=0; $i -lt $all.Count; $i++) {
    try {
      $n = $all[$i].Current.Name.Trim()
      $ct = $all[$i].Current.ControlType.ProgrammaticName
      if ($n -ne "") { Write-Output ("{0} [{1}] '{2}'" -f $i, $ct, $n) }
    } catch {}
  }
} elseif ($Action -eq "find") {
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  Write-Output ("TOTAL: {0}" -f $all.Count)
  for ($i=0; $i -lt $all.Count; $i++) {
    try {
      $n = $all[$i].Current.Name.Trim()
      if ($n -match $Name) { Write-Output ("{0} [{1}] '{2}'" -f $i, $all[$i].Current.ControlType.ProgrammaticName, $n) }
    } catch {}
  }
}
