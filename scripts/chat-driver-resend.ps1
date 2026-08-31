# chat-driver.ps1 - TRACK 0 reliability verification (v3).
# Dedicated 2-token run for the turns the main run raced over.
param(
  [string[]]$Tokens = @("XENON","NIMBUS")
)
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ChatDriverNative3 {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, System.UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
'@

function Get-Pane {
  $root = [System.Windows.Automation.AutomationElement]::RootElement
  $w = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS | Phase 1")))
  if (-not $w) { return $null }
  return $w.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS - Web content")))
}

function Count-Errors {
  param($pane)
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  $timeout = 0; $streamFail = 0
  for ($i = 0; $i -lt $all.Count; $i++) {
    try {
      $n = $all[$i].Current.Name
      if ($n -and $n.Contains("AI_TIMEOUT")) { $timeout++ }
      if ($n -and $n.Contains("Stream failed")) { $streamFail++ }
    } catch {}
  }
  return @{ Timeout = $timeout; Stream = $streamFail }
}

function Test-Token {
  param($pane, [string]$token)
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  for ($i = 0; $i -lt $all.Count; $i++) {
    try {
      $n = $all[$i].Current.Name
      if ($n -and $n.Trim() -eq $token) { return $true }
    } catch {}
  }
  return $false
}

$pane = Get-Pane
if (-not $pane) { Write-Output "NO PANE"; exit 1 }
$all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
$composer = $null
for ($i = 0; $i -lt $all.Count; $i++) {
  try {
    if ($all[$i].Current.ControlType.ProgrammaticName -eq "ControlType.Edit" -and $all[$i].Current.Name -match "Message the AI") { $composer = $all[$i]; break }
  } catch {}
}
if (-not $composer) { Write-Output "NO COMPOSER"; exit 2 }
Write-Output "COMPOSER: '$($composer.Current.Name)'"
$baseErrors = Count-Errors $pane
Write-Output ("BASE: AI_TIMEOUT={0} Stream={1}" -f $baseErrors.Timeout, $baseErrors.Stream)
$wshell = New-Object -ComObject WScript.Shell
$proc = Get-Process zylforge-desktop | Select-Object -First 1

$timeoutDelta = 0; $streamDelta = 0
foreach ($token in $Tokens) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  # Re-fetch composer fresh each turn
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  $composer = $null
  for ($i = 0; $i -lt $all.Count; $i++) {
    try {
      if ($all[$i].Current.ControlType.ProgrammaticName -eq "ControlType.Edit" -and $all[$i].Current.Name -match "Message the AI") { $composer = $all[$i]; break }
    } catch {}
  }
  if (-not $composer) { Write-Output "  composer lost for $token"; continue }

  $r = $composer.Current.BoundingRectangle
  $x = [int]($r.X + $r.Width/2); $y = [int]($r.Y + $r.Height/2)
  [ChatDriverNative3]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
  Start-Sleep -Milliseconds 400
  [ChatDriverNative3]::SetCursorPos($x, $y) | Out-Null
  Start-Sleep -Milliseconds 150
  [ChatDriverNative3]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 120
  [ChatDriverNative3]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 500
  $wshell.SendKeys("^a")
  Start-Sleep -Milliseconds 400
  $wshell.SendKeys("Reply with EXACTLY the word $token in uppercase. Nothing else.")
  Start-Sleep -Milliseconds 800

  # Find enabled Send button
  $all2 = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  $btn = $null
  for ($i = 0; $i -lt $all2.Count; $i++) {
    try {
      if ($all2[$i].Current.ControlType.ProgrammaticName -eq "ControlType.Button" -and $all2[$i].Current.Name -eq "Send" -and $all2[$i].Current.IsEnabled) { $btn = $all2[$i]; break }
    } catch {}
  }
  if (-not $btn) { Write-Output "  no enabled Send for $token"; continue }
  $sr = $btn.Current.BoundingRectangle
  $sx = [int]($sr.X + $sr.Width/2); $sy = [int]($sr.Y + $sr.Height/2)
  [ChatDriverNative3]::SetCursorPos($sx, $sy) | Out-Null
  Start-Sleep -Milliseconds 200
  [ChatDriverNative3]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 100
  [ChatDriverNative3]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)
  Write-Output "  sent $token, waiting..."

  # Wait for token or fresh error (150s cap)
  $waited = 0; $completed = $false; $errored = $false
  while ($waited -lt 150) {
    Start-Sleep -Seconds 2
    $waited += 2
    $pane = Get-Pane
    if (-not $pane) { break }
    $cur = Count-Errors $pane
    if ($cur.Timeout -gt ($baseErrors.Timeout + $timeoutDelta)) { $errored = $true; $timeoutDelta = $cur.Timeout - $baseErrors.Timeout; break }
    if ($cur.Stream -gt ($baseErrors.Stream + $streamDelta)) { $errored = $true; $streamDelta = $cur.Stream - $baseErrors.Stream; break }
    if (Test-Token $pane $token) { $completed = $true; break }
  }
  $sw.Stop()
  Write-Output ("  {0}: {1} ({2}s)" -f $token, $(if ($errored) { "ERROR" } elseif ($completed) { "OK" } else { "TIMEOUT-WAIT" }), [Math]::Round($sw.Elapsed.TotalSeconds,1))
}

$pane = Get-Pane
$final = Count-Errors $pane
Write-Output "==== RESEND SUMMARY ===="
Write-Output ("Fresh AI_TIMEOUT: {0}" -f ($final.Timeout - $baseErrors.Timeout))
Write-Output ("Fresh Stream failed: {0}" -f ($final.Stream - $baseErrors.Stream))
