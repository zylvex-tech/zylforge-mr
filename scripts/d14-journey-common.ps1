# d14-journey-common.ps1 — UIA driving helpers for the Wave D1.4 runtime
# journey. Dot-source this, then run phase scripts. Reuses the CAD-009 method:
# UIA for named controls, raw mouse for the (UIA-invisible) sketch canvas, with
# the canvas CSS origin derived from a toolbar button's bounding rect.
# Display scale is read from the system DPI and applied to CSS→physical coords.
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylWin32D14 {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@

# HWND_TOPMOST keeps the app under the cursor for every mouse_event below.
# Global mouse events dispatch to the TOPMOST window at the point, so this is
# the reliable way to drive it while the driving terminal stays foreground.
function Set-ZylTopmostD14($proc, [bool]$on) {
  $flag = [IntPtr](-1)   # HWND_TOPMOST
  if (-not $on) { $flag = [IntPtr](-2) }  # HWND_NOTOPMOST
  $SWP_NOMOVE_NOSIZE = 0x0003
  [ZylWin32D14]::SetWindowPos($proc.MainWindowHandle, $flag, 0, 0, 0, 0, $SWP_NOMOVE_NOSIZE) | Out-Null
  Start-Sleep -Milliseconds 200
}

$script:JourneyLog = New-Object System.Text.StringBuilder
function Log-Step([string]$msg) {
  $line = "[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss.fff'), $msg
  # Write-HOST, not Write-Output: anything on the output pipeline pollutes the
  # return values of callers (Start-ZylForge must return ONLY the Process).
  Write-Host $line
  [void]$script:JourneyLog.AppendLine($line)
}
function Save-JourneyLog([string]$path) {
  Set-Content -Path $path -Value $script:JourneyLog.ToString() -Encoding UTF8
}

function Get-DpiScale {
  $dpi = (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics').AppliedDPI
  return $dpi / 96.0
}

function Start-ZylForge([string]$exePath) {
  $existing = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue
  if ($existing) {
    Log-Step "already running (pid $($existing.Id)); killing for a clean launch"
    $existing | Stop-Process -Force
    Start-Sleep -Seconds 2
  }
  $p = Start-Process -FilePath $exePath -PassThru
  Log-Step "launched $exePath (pid $($p.Id))"
  # Wait for the window.
  $deadline = (Get-Date).AddSeconds(60)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 500
    $proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($proc -and $proc.MainWindowHandle -ne 0) {
      Log-Step "window handle acquired: $($proc.MainWindowHandle)"
      return $proc
    }
  }
  throw 'zylforge-desktop window never appeared'
}

function Get-ZylRootD14($proc) {
  $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
  if (-not $root) { throw 'no UIA root' }
  # Chromium materialises its accessibility tree on first traversal.
  $null = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,
    [System.Windows.Automation.Condition]::TrueCondition)
  return $root
}

function Find-ByNameD14($root, [string]$name) {
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::NameProperty, $name)
  return $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
}

function Find-ToolButtonD14($root, [string]$label) {
  # Canvas tool buttons render as "<glyph> <Label>" (icon text node + label),
  # so match any Button whose trimmed name ENDS with the label. Restricted to
  # ControlType.Button so menu triggers like "Selection" cannot shadow "Select".
  $btnCond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Button)
  $buttons = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
  foreach ($b in $buttons) {
    $n = $b.Current.Name
    if ($n) {
      $t = $n.Trim()
      if ($t -eq $label -or $t.EndsWith(" $label") -or $t.EndsWith(":$label")) { return $b }
    }
  }
  return $null
}

function Find-ByNameContainsD14($root, [string]$needle) {
  $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,
    [System.Windows.Automation.Condition]::TrueCondition)
  foreach ($el in $all) {
    if ($el.Current.Name -and $el.Current.Name.Contains($needle)) { return $el }
  }
  return $null
}

function Click-ElementD14($el) {
  $r = $el.Current.BoundingRectangle
  $x = [int]($r.X + $r.Width / 2)
  $y = [int]($r.Y + $r.Height / 2)
  Send-ZylMouseClickD14 $x $y
}

function Invoke-ElementD14($el) {
  # Prefer UIA's native Invoke (works regardless of menu animation/hover
  # semantics); fall back to a coordinate click when the pattern is absent.
  try {
    $inv = $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $inv.Invoke()
    Start-Sleep -Milliseconds 400
    return
  } catch {
    Click-ElementD14 $el
  }
}

function Send-ZylMouseClickD14([int]$x, [int]$y) {
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point($x, $y)
  Start-Sleep -Milliseconds 60
  [ZylWin32D14]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)  # LEFTDOWN
  Start-Sleep -Milliseconds 60
  [ZylWin32D14]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)  # LEFTUP
  Start-Sleep -Milliseconds 120
}

function Send-ZylDragD14([double]$x1, [double]$y1, [double]$x2, [double]$y2) {
  # Physical pixel coordinates; a slow drag so React sees pointer moves.
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point([int]$x1, [int]$y1)
  Start-Sleep -Milliseconds 80
  [ZylWin32D14]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)  # LEFTDOWN
  Start-Sleep -Milliseconds 80
  $steps = 12
  for ($i = 1; $i -le $steps; $i++) {
    $fx = $x1 + ($x2 - $x1) * $i / $steps
    $fy = $y1 + ($y2 - $y1) * $i / $steps
    [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point([int]$fx, [int]$fy)
    Start-Sleep -Milliseconds 40
  }
  [ZylWin32D14]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)  # LEFTUP
  Start-Sleep -Milliseconds 150
}

function Send-ZylMenuSelectD14($triggerEl, $itemEl) {
  # Menu gesture for toggle-on-mousedown menus: LEFTDOWN on the trigger opens
  # the menu, the pointer moves to the item, LEFTUP over the item activates it.
  $t = $triggerEl.Current.BoundingRectangle
  $i = $itemEl.Current.BoundingRectangle
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(
    [int]($t.X + $t.Width / 2), [int]($t.Y + $t.Height / 2))
  Start-Sleep -Milliseconds 80
  [ZylWin32D14]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)  # LEFTDOWN
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(
    [int]($i.X + $i.Width / 2), [int]($i.Y + $i.Height / 2))
  Start-Sleep -Milliseconds 200
  [ZylWin32D14]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)  # LEFTUP
  Start-Sleep -Milliseconds 400
}

function Save-ScreenShotD14([string]$path, $proc) {
  # Capture the ZYLFORGE WINDOW rect (not the whole primary screen) — the
  # full-screen capture proved untrustworthy when another window is on top.
  if ($proc) {
    $rc = New-Object ZylWin32D14+RECT
    [ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
    $w = $rc.Right - $rc.Left; $h = $rc.Bottom - $rc.Top
    if ($w -gt 0 -and $h -gt 0) {
      $bmp = New-Object System.Drawing.Bitmap($w, $h)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.CopyFromScreen($rc.Left, $rc.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
      $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
      $g.Dispose(); $bmp.Dispose()
      Log-Step "screenshot (window rect): $path"
      return
    }
  }
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Log-Step "screenshot (full screen): $path"
}

function Dump-TreeD14($root, [string]$path, [int]$maxChars = 120000) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $sb = New-Object System.Text.StringBuilder
  function Walk($el, [int]$d) {
    if ($d -gt 60 -or $sb.Length -gt $maxChars) { return }
    try {
      $c = $el.Current
      [void]$sb.AppendLine(('{0}{1} | {2} | aid={3} | "{4}"' -f ('  ' * $d),
        $c.ControlType.ProgrammaticName, $c.ClassName, $c.AutomationId, $c.Name))
    } catch { return }
    $child = $walker.GetFirstChild($el)
    while ($child) {
      Walk $child ($d + 1)
      if ($sb.Length -gt $maxChars) { break }
      $child = $walker.GetNextSibling($child)
    }
  }
  Walk $root 0
  Set-Content -Path $path -Value $sb.ToString() -Encoding UTF8
  Log-Step "tree dump: $path"
}

# Canvas CSS-space helpers. The <canvas> has no UIA node (CAD-009 finding);
# derive its CSS origin from a toolbar button rect, then convert CSS→physical
# with the DPI scale.
$script:CanvasOrigin = $null
$script:Dpi = 1.0
function Set-CanvasOriginFromButton($root, [string]$buttonName) {
  $script:Dpi = Get-DpiScale
  $btn = Find-ByNameD14 $root $buttonName
  if (-not $btn) { throw "toolbar button '$buttonName' not found" }
  $r = $btn.Current.BoundingRectangle
  # The SELECTION ACTIONS row sits between the toolbar and the canvas (added in
  # the D1.4 closure), so the canvas top is measured from the actions row's own
  # rect when present, not guessed from the button.
  $y = $r.Y + $r.Height + (12 * $script:Dpi)
  $actions = Find-ByNameContainsD14 $root "SELECTION ACTIONS"
  if ($actions) {
    $ar = $actions.Current.BoundingRectangle
    $y = $ar.Y + $ar.Height + (10 * $script:Dpi)
    Log-Step "canvas origin: Y measured below the SELECTION ACTIONS row"
  }
  # X: the canvas is at the route content edge, level with the FIRST toolbar
  # button (Select) - not the Rect button, which sits further along the row.
  $sel = Find-ToolButtonD14 $root "Select"
  $x = $r.X
  if ($sel) { $x = $sel.Current.BoundingRectangle.X }
  $script:CanvasOrigin = @{
    X = $x
    Y = $y
  }
  Log-Step ("canvas origin (physical px): {0},{1} (dpi {2})" -f $script:CanvasOrigin.X, $script:CanvasOrigin.Y, $script:Dpi)
}

function Canvas-PointD14([double]$cssX, [double]$cssY) {
  if (-not $script:CanvasOrigin) { throw 'canvas origin not calibrated' }
  return @{
    X = [int]($script:CanvasOrigin.X + $cssX * $script:Dpi)
    Y = [int]($script:CanvasOrigin.Y + $cssY * $script:Dpi)
  }
}

function Canvas-ClickD14([double]$cssX, [double]$cssY) {
  Assert-ZylForegroundD14
  $p = Canvas-PointD14 $cssX $cssY
  Send-ZylMouseClickD14 $p.X $p.Y
}

function Canvas-DragD14([double]$cssX1, [double]$cssY1, [double]$cssX2, [double]$cssY2) {
  Assert-ZylForegroundD14
  $a = Canvas-PointD14 $cssX1 $cssY1
  $b = Canvas-PointD14 $cssX2 $cssY2
  Send-ZylDragD14 $a.X $a.Y $b.X $b.Y
}

function Activate-ZylD14($proc) {
  $script:ZylProc = $proc
  # TOPMOST first: global mouse events dispatch to the topmost window under
  # the cursor, so foreground is nice-to-have but not required.
  Set-ZylTopmostD14 $proc $true
  for ($i = 1; $i -le 3; $i++) {
    [ZylWin32D14]::ShowWindow($proc.MainWindowHandle, 9) | Out-Null  # SW_RESTORE
    [ZylWin32D14]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
    Start-Sleep -Milliseconds 300
    if ([ZylWin32D14]::GetForegroundWindow() -eq $proc.MainWindowHandle) { return }
  }
  Log-Step "note: foreground not granted; TOPMOST keeps clicks landing on the app"
}

function Assert-ZylForegroundD14 {
  if (-not $script:ZylProc) { return }
  if ([ZylWin32D14]::GetForegroundWindow() -ne $script:ZylProc.MainWindowHandle) {
    Activate-ZylD14 $script:ZylProc
  }
}

# Ordered tree-walk name collector: Chromium splits "Points: " and its count
# into SIBLING text nodes, so counters are read by tree ORDER, not by a single
# element name.
function Get-TreeNamesD14($root) {
  $names = New-Object System.Collections.Generic.List[string]
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function WalkNames($el) {
    try {
      $n = $el.Current.Name
      if ($n) { $names.Add($n) }
    } catch { }
    $child = $walker.GetFirstChild($el)
    while ($child) {
      WalkNames $child
      $child = $walker.GetNextSibling($child)
    }
  }
  WalkNames $root
  return $names
}

function Get-CounterD14($root, [string]$label) {
  $names = Get-TreeNamesD14 $root
  for ($i = 0; $i -lt $names.Count - 1; $i++) {
    if ($names[$i] -eq $label) {
      return $names[$i + 1]
    }
  }
  return "?"
}

function Read-CountersD14($root) {
  $p = Get-CounterD14 $root "Points: "
  $s = Get-CounterD14 $root "Segments: "
  $c = Get-CounterD14 $root "Constraints: "
  $l = Get-CounterD14 $root "Selected: "
  return ("[Points:{0} Segments:{1} Constraints:{2} Selected:{3}]" -f $p, $s, $c, $l)
}

function Get-StatusTextD14($root) {
  # The SketchScreen status line ("Kernel edit accepted/refused...", "Kernel
  # solve converged...") - the authoritative per-op IPC evidence.
  $names = Get-TreeNamesD14 $root
  foreach ($n in $names) {
    if ($n -match "^Kernel (edit|solve)") { return $n }
  }
  return "(no status line)"
}

function Get-EditMessageD14($root) {
  $names = Get-TreeNamesD14 $root
  foreach ($n in $names) {
    if ($n -match "refused|the kernel") { return $n }
  }
  return "(none)"
}

function Find-ByAidD14([string]$aid) {
  if (-not $script:root) { throw 'no root attached' }
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $hit = $null
  function WalkAid($el) {
    if ($hit) { return }
    try { if ($el.Current.AutomationId -eq $aid) { $script:aidHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:aidHit) {
      WalkAid $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:aidHit = $null
  WalkAid $script:root
  return $script:aidHit
}

function Find-GroupByClassD14([string]$className) {
  if (-not $script:root) { throw 'no root attached' }
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $script:grpHit = $null
  function WG($el) {
    if ($script:grpHit) { return }
    try { if ($el.Current.ClassName -eq $className) { $script:grpHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:grpHit) { WG $c; $c = $walker.GetNextSibling($c) }
  }
  WG $script:root
  return $script:grpHit
}

function Expand-DetailSectionD14([string]$className) {
  # Collapsed <details> sections expose an EMPTY Group; their <summary
  # role=separator class=load-divider> renders as a Thumb. Click the Thumb to
  # expand; children materialize afterwards.
  $grp = Find-GroupByClassD14 $className
  if (-not $grp) { throw "no group with class $className" }
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $thumb = $walker.GetFirstChild($grp)
  if (-not $thumb) { throw "group $className has no summary child" }
  Log-Step "expanding $className (summary $($thumb.Current.ControlType.ProgrammaticName))"
  Click-ElementD14 $thumb
  Start-Sleep -Milliseconds 700
}

function Scroll-AndClickD14($el) {
  # The workbench page scrolls; a section whose rect is outside the viewport
  # cannot be clicked (its screen position maps to a different window). Focus
  # the page, page-down until the element rect is inside the window, then click.
  $rc = New-Object ZylWin32D14+RECT
  [ZylWin32D14]::GetWindowRect($script:ZylProc.MainWindowHandle, [ref]$rc) | Out-Null
  $winH = $rc.Bottom - $rc.Top
  for ($i = 1; $i -le 8; $i++) {
    $r = $el.Current.BoundingRectangle
    if ($r.Y -gt ($rc.Top + 40) -and $r.Y -lt ($rc.Bottom - 60) -and $r.Height -gt 0) {
      Log-Step ("element in viewport at y={0} (attempt {1})" -f [int]$r.Y, $i)
      Click-ElementD14 $el
      return $true
    }
    # SendKeys targets the FOREGROUND window; UIA SetFocus on the element puts
    # keyboard focus inside the app first (same trick that opens the Go menu).
    try { $el.SetFocus() } catch { }
    Start-Sleep -Milliseconds 150
    [System.Windows.Forms.SendKeys]::SendWait("{PGDN}")
    Start-Sleep -Milliseconds 450
  }
  throw "element never entered the viewport for clicking"
}

function Expand-DetailSectionD14Scrolled([string]$className) {
  $grp = Find-GroupByClassD14 $className
  if (-not $grp) { throw "no group with class $className" }
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $thumb = $walker.GetFirstChild($grp)
  if (-not $thumb) { throw "group $className has no summary child" }
  Log-Step "expanding $className (summary $($thumb.Current.ControlType.ProgrammaticName))"
  Scroll-AndClickD14 $thumb
  Start-Sleep -Milliseconds 700
}
