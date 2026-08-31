# verify-credential-path.ps1 — positive-path check: set credential -> status flips ->
# Test connection returns a REAL (not fabricated) result. Screenshots to .evidence/credential/.
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZW2 {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
}
"@

$EvidenceDir = "C:\Projects\zylforge-mr\.evidence\credential"
New-Item -ItemType Directory -Path $EvidenceDir -Force | Out-Null

function Click($el) {
  try { $inv = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern); $inv.Invoke(); return "invoke" }
  catch {
    $r = $el.Current.BoundingRectangle
    [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point([int]($r.X + $r.Width/2), [int]($r.Y + $r.Height/2))
    [ZW2]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero); [ZW2]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)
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
function FindByTypeAndName($root, $type, [string]$name) {
  $cond = New-Object System.Windows.Automation.AndCondition(
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, $type)),
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $name)))
  return $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
}
function Snapshot($root, [string]$file) {
  $r = $root.Current.BoundingRectangle
  $bmp = New-Object System.Drawing.Bitmap([int]$r.Width, [int]$r.Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen([int]$r.X, [int]$r.Y, 0, 0, $bmp.Size)
  $g.Dispose(); $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}
function StatusTexts($root) {
  $tc = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
  $out = New-Object System.Collections.Generic.List[string]
  foreach ($t in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $tc)) {
    if ($t.Current.Name -match "redential|onnect|esting|Registry|provider|configured") { $out.Add($t.Current.Name) }
  }
  return $out
}

$proc = Get-Process -Name "zylforge-desktop" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { Write-Output "NOT RUNNING"; exit 1 }
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
[ZW2]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null
[ZW2]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
Materialize $root

# Ensure we're on Settings.
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "Settings")
foreach ($m in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)) {
  if ($m.Current.ControlType -eq [System.Windows.Automation.ControlType]::Hyperlink) { Click $m; break }
}
Start-Sleep -Milliseconds 1500
Materialize $root
Snapshot $root (Join-Path $EvidenceDir "01-settings-before.png")

# Type a deliberately invalid test key into the API key field (Edit, password).
$edit = FindByTypeAndName $root ([System.Windows.Automation.ControlType]::Edit) "API key (stored natively, never displayed)"
if (-not $edit) { Write-Output "API key field not found"; exit 1 }
SetValue $edit "sk-invalid-test-key-do-not-use"
Start-Sleep -Milliseconds 300
Snapshot $root (Join-Path $EvidenceDir "02-key-typed.png")

# Click "Set credential".
$setBtn = FindByTypeAndName $root ([System.Windows.Automation.ControlType]::Button) "Set credential"
if (-not $setBtn) { Write-Output "Set credential button not found"; exit 1 }
Write-Output "Set credential -> $(Click $setBtn)"
Start-Sleep -Milliseconds 1200
Materialize $root
Snapshot $root (Join-Path $EvidenceDir "03-after-set-credential.png")
Write-Output "--- after Set credential ---"
StatusTexts $root

# Click "Test connection" — this now performs a REAL HTTP POST with the key.
$testBtn = FindByTypeAndName $root ([System.Windows.Automation.ControlType]::Button) "Test connection"
if (-not $testBtn) { Write-Output "Test connection button not found"; exit 1 }
Write-Output "Test connection -> $(Click $testBtn)"
Start-Sleep -Milliseconds 6000   # allow the real HTTP attempt + 10s timeout window
Materialize $root
Snapshot $root (Join-Path $EvidenceDir "04-after-test-connection.png")
Write-Output "--- after Test connection (real HTTP) ---"
StatusTexts $root
