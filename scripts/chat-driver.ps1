# chat-driver.ps1 - TRACK 0 reliability verification (v2, keyboard-based).
# Drives N real turns through the installed app's AI Engineer chat.
# Uses keyboard input (SendKeys) so React state updates properly.
# Counts error occurrences BEFORE and AFTER each turn to detect fresh errors.
#
# Usage: powershell.exe -ExecutionPolicy Bypass -File scripts\chat-driver.ps1 [-Turns 22] [-Delay 1]
param(
  [int]$Turns = 22,
  [int]$Delay = 1
)
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ChatDriverNative {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, System.UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int GetMessageExtraInfo();
}
'@

$words = @(
  "ZULU","YACHT","XENON","WALTZ","VAPOR","UMBRA","TANGY","SABLE",
  "ROVER","QUILT","PIXEL","OZONE","NIMBUS","MIRAGE","LUMBER","KIOSK",
  "JOUST","ICIER","HAVEN","GUSTO","FROST","DRIFT","COMET","BASALT"
)

function Get-Pane {
  $root = [System.Windows.Automation.AutomationElement]::RootElement
  $nameCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS | Phase 1")
  $w = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $nameCond)
  if (-not $w) { return $null }
  $paneCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, "ZylForge Engineering OS - Web content")
  return $w.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $paneCond)
}

function Get-DescendantCount {
  param($pane)
  return $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition).Count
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

function Test-TokenPresent {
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

# Wait for the app to be ready
$pane = Get-Pane
if (-not $pane) { Write-Output "NO PANE"; exit 1 }
Write-Output "PANE FOUND: $($pane.Current.Name) descendants=$($pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition).Count)"

# Get the composer and verify it's usable
$all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
$composer = $null
for ($i = 0; $i -lt $all.Count; $i++) {
  try {
    if ($all[$i].Current.ControlType.ProgrammaticName -eq "ControlType.Edit" -and $all[$i].Current.Name -match "Message the AI") {
      $composer = $all[$i]; break
    }
  } catch {}
}
if (-not $composer) { Write-Output "COMPOSER NOT FOUND"; exit 2 }
Write-Output "COMPOSER: '$($composer.Current.Name)' rect=$($composer.Current.BoundingRectangle)"

# Base error counts
$baseErrors = Count-Errors $pane
Write-Output ("BASE ERRORS: AI_TIMEOUT={0} Stream_failed={1}" -f $baseErrors.Timeout, $baseErrors.Stream)

$timeoutDelta = 0
$streamFailDelta = 0
$turnsDone = 0
$maxTurns = [Math]::Min($Turns, $words.Count)
$wshell = New-Object -ComObject WScript.Shell

for ($t = 0; $t -lt $maxTurns; $t++) {
  $token = $words[$t]
  $prompt = "Reply with EXACTLY the word $token in uppercase. Nothing else."
  $turn = $t + 1
  $sw = [System.Diagnostics.Stopwatch]::StartNew()

  # Click into the composer to focus it
  $r = $composer.Current.BoundingRectangle
  $x = [int]($r.X + $r.Width/2); $y = [int]($r.Y + $r.Height/2)
  $proc = Get-Process zylforge-desktop | Select-Object -First 1
  [ChatDriverNative]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
  Start-Sleep -Milliseconds 300
  [ChatDriverNative]::SetCursorPos($x, $y) | Out-Null
  Start-Sleep -Milliseconds 100
  [ChatDriverNative]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 100
  [ChatDriverNative]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 300

  # Select all + type the prompt
  $wshell.SendKeys("^a")
  Start-Sleep -Milliseconds 300
  $wshell.SendKeys($prompt)
  Start-Sleep -Milliseconds 500

  # Click Send button (BTN[79] enabled=True)
  $sendBtn = $null
  $all = $pane.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  for ($i = 0; $i -lt $all.Count; $i++) {
    try {
      if ($all[$i].Current.ControlType.ProgrammaticName -eq "ControlType.Button" -and $all[$i].Current.Name -eq "Send" -and $all[$i].Current.IsEnabled) {
        $sendBtn = $all[$i]; break
      }
    } catch {}
  }
  if (-not $sendBtn) {
    Write-Output ("  turn {0}: SEND BUTTON (enabled) NOT FOUND - aborting" -f $turn); break
  }
  $sr = $sendBtn.Current.BoundingRectangle
  $sx = [int]($sr.X + $sr.Width/2); $sy = [int]($sr.Y + $sr.Height/2)
  [ChatDriverNative]::SetCursorPos($sx, $sy) | Out-Null
  Start-Sleep -Milliseconds 150
  [ChatDriverNative]::mouse_event(0x0002, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Milliseconds 100
  [ChatDriverNative]::mouse_event(0x0004, 0, 0, 0, [System.UIntPtr]::Zero)

  # Wait for the expected token OR a fresh error, with a 150s cap.
  $waited = 0
  $completed = $false
  $errored = $false
  while ($waited -lt 150) {
    Start-Sleep -Seconds 2
    $waited += 2

    # Re-fetch pane counts
    $pane = Get-Pane
    if (-not $pane) { Write-Output "  PANE LOST"; break }

    $currentErrors = Count-Errors $pane
    $freshTimeout = $currentErrors.Timeout - $baseErrors.Timeout
    $freshStream = $currentErrors.Stream - $baseErrors.Stream
    if ($freshTimeout -gt $timeoutDelta) { $errored = $true; $timeoutDelta = $freshTimeout; break }
    if ($freshStream -gt $streamFailDelta) { $errored = $true; $streamFailDelta = $freshStream; break }

    $tokenFound = Test-TokenPresent $pane $token
    if ($tokenFound) { $completed = $true; break }
  }
  $sw.Stop()
  $status = if ($errored) { "ERROR" } elseif ($completed) { "OK" } else { "TIMEOUT-WAIT" }
  Write-Output ("  turn {0}/{1} {2} ({3}s) token={4}" -f $turn, $maxTurns, $status, [Math]::Round($sw.Elapsed.TotalSeconds, 1), $token)
  if ($errored) {
    Write-Output ("    fresh timeout: +{0}, fresh stream fail: +{1}" -f $timeoutDelta, $streamFailDelta)
  }
  $turnsDone = $turn
  Start-Sleep -Seconds $Delay
}

# Final error counts
$pane = Get-Pane
if ($pane) {
  $finalErrors = Count-Errors $pane
  $finalTimeout = $finalErrors.Timeout - $baseErrors.Timeout
  $finalStream = $finalErrors.Stream - $baseErrors.Stream
  Write-Output ""
  Write-Output "==== CHAT DRIVER SUMMARY ===="
  Write-Output ("Turns completed: {0}/{1}" -f $turnsDone, $maxTurns)
  Write-Output ("Fresh AI_TIMEOUT: {0}" -f $finalTimeout)
  Write-Output ("Fresh Stream failed: {0}" -f $finalStream)
  Write-Output ("Result: {0}" -f $(if ($finalTimeout -eq 0 -and $finalStream -eq 0) { "PASS - no reliability failures in $turnsDone turns" } else { "FAIL - reliability failures observed" }))
} else {
  Write-Output "PANE LOST at end"
}