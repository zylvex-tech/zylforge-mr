# Proper full UIA dump for the ZylForge window — writes to a file, script-scoped counter.
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$proc = Get-Process -Name "zylforge-desktop" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { Write-Output "NO_PROCESS"; exit 1 }

$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
$script:lines = New-Object System.Collections.Generic.List[string]
$script:lines.Add("PID=$($proc.Id) HWND=$($proc.MainWindowHandle) TITLE='$($proc.MainWindowTitle)'")
$script:lines.Add("ROOT: " + $root.Current.ControlType.ProgrammaticName + " | Name='" + $root.Current.Name + "' | Class='" + $root.Current.ClassName + "'")

$script:count = 0

function Walk($el, $depth) {
  if ($script:count -gt 4000) { return }
  $script:count++
  $pad = (" " * ($depth * 2))
  $ct = $el.Current.ControlType.ProgrammaticName -replace '^ControlType\.',''
  $name = $el.Current.Name
  $aid = $el.Current.AutomationId
  $enabled = $el.Current.IsEnabled
  $off = $el.Current.IsOffscreen
  $cls = $el.Current.ClassName
  $line = "{0}{1}|name='{2}'|type={3}|aid='{4}'|enabled={5}|offscreen={6}|class='{7}'" -f $pad,$script:count,$name,$ct,$aid,$enabled,$off,$cls
  $script:lines.Add($line)
  if ($depth -ge 16) { return }
  $children = $el.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)
  foreach ($c in $children) { Walk $c ($depth+1) }
}

Walk $root 0
$out = "C:\Projects\zylforge-mr\.tmp-uia-dump.txt"
$script:lines | Set-Content -Path $out -Encoding UTF8
Write-Output "WROTE $($script:count) nodes to $out"
