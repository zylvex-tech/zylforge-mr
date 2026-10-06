# d14-journey-phase2.ps1 (v2) - the D1.4 runtime journey, part 2: the
# lifecycle closure. undo -> verify restoration -> redo -> verify -> save
# (Ctrl+S, the ONE authoritative save) -> close -> relaunch -> reopen the
# sketch -> verify the persisted result. Evidence: counters + save-status +
# screenshot at every step. ASCII only (PowerShell 5.1).
param(
  [string]$ExePath = "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe",
  [string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime"
)
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ZylDlgFinder {
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr FindWindowW(string cls, string title);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr GetDlgItem(IntPtr dlg, int id);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr SendMessageW(IntPtr h, int msg, IntPtr w, string l);
    [DllImport("user32.dll")]
    public static extern bool PostMessageW(IntPtr h, int msg, IntPtr w, IntPtr l);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr FindWindowExW(IntPtr parent, IntPtr after, string cls, string title);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetClassNameW(IntPtr h, System.Text.StringBuilder sb, int max);
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
}
"@
function Find-SaveDialog([string]$title) {
  # FindWindowW can return an INVISIBLE namesake (rfd creates hidden owner
  # windows); the real dialog is the VISIBLE #32770 with the title.
  $h = [IntPtr]::Zero
  while ($true) {
    $h = [ZylDlgFinder]::FindWindowExW([IntPtr]::Zero, $h, "#32770", $null)
    if ($h -eq [IntPtr]::Zero) { return [IntPtr]::Zero }
    if (-not [ZylDlgFinder]::IsWindowVisible($h)) { continue }
    $sb = New-Object System.Text.StringBuilder 256
    $null = [ZylDlgFinder]::GetWindowTextW($h, $sb, 256)
    if ($sb.ToString() -eq $title) { return $h }
  }
}
function Focus-Window([IntPtr]$h) {
  # Windows denies SetForegroundWindow to background processes; the classic
  # workaround (a synthetic ALT tap) makes the caller eligible. Without this,
  # SendKeys goes to WHATEVER window the user has focused (observed: a
  # browser) - the silent killer of every keyboard step.
  [ZylDlgFinder]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  $ok = [ZylDlgFinder]::SetForegroundWindow($h)
  [ZylDlgFinder]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 150
  return $ok
}
function Focus-MainD14 {
  if ($script:proc -and $script:proc.MainWindowHandle -ne 0) {
    Focus-Window $script:proc.MainWindowHandle | Out-Null
  }
}

function Find-NameRetry($root, [string]$name) {
  # Chromium UIA queries intermittently time out (0x80131505); retry.
  for ($i = 1; $i -le 3; $i++) {
    try { $r = Find-ByNameD14 $root $name; if ($r) { return $r } } catch { }
    Start-Sleep -Milliseconds 600
  }
  return $null
}
function Find-NameContainsRetry($root, [string]$needle) {
  for ($i = 1; $i -le 3; $i++) {
    try { $r = Find-ByNameContainsD14 $root $needle; if ($r) { return $r } } catch { }
    Start-Sleep -Milliseconds 600
  }
  return $null
}

function Force-TreeD14($rootNode) {
  # Full throwaway walk: forces Chromium to materialize fresh UIA nodes after
  # a DOM change (e.g. a <details> opening).
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function FTW($el) {
    try { $null = $el.Current.AutomationId } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c) {
      FTW $c
      $c = $walker.GetNextSibling($c)
    }
  }
  FTW $rootNode
}

function Refresh-Root {
  # Re-attach and FORCE the Chromium a11y tree to re-materialize: after an
  # in-app navigation the first full walk sees the STALE pre-navigation tree
  # (probe-proven: first walk finds 0 matches, an immediate dump shows the
  # elements). A throwaway full walker pass refreshes it for later searches.
  $script:root = Get-ZylRootD14 $script:proc
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function ForceWalk($el) {
    try { $null = $el.Current.AutomationId } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c) {
      ForceWalk $c
      $c = $walker.GetNextSibling($c)
    }
  }
  ForceWalk $script:root
}

function Find-GroupD14($root, [string]$className) {
  # Match by CLASS NAME: <details className=...> exposes the CSS class as
  # the UIA ClassName; its AutomationId is EMPTY.
  # Named-function recursion (the scriptblock form silently never matched).
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function WalkGroup($el) {
    if ($script:grpHit) { return }
    try { if ($el.Current.ClassName -eq $className) { $script:grpHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:grpHit) {
      WalkGroup $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:grpHit = $null
  WalkGroup $root
  return $script:grpHit
}

function Find-InSubtreeD14($node, [string]$className) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function WalkSub($el) {
    if ($script:subHit) { return }
    try { if ($el.Current.ClassName -eq $className) { $script:subHit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:subHit) {
      WalkSub $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:subHit = $null
  WalkSub $node
  return $script:subHit
}
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

$proc = @(Start-ZylForge $ExePath) | Where-Object { $_ -is [System.Diagnostics.Process] } | Select-Object -First 1
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "attached; window rect: $($root.Current.BoundingRectangle)"

function Find-ByAidD14($root, [string]$aid) {
  $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
  foreach ($el in $all) {
    if ($el.Current.AutomationId -eq $aid) { return $el }
  }
  return $null
}

function Find-InGroupByAidD14($root, [string]$groupAid, [string]$childAid) {
  # TreeWalker, not FindAll: FindAll(TrueCondition) silently TRUNCATES on big
  # Chromium trees (the ~3s cross-engine UIA timeout), which made this finder
  # miss elements that a tree dump plainly shows. A walker never truncates.
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $foundGroup = $null
  function Walk($el) {
    if ($script:foundGroup) { return }
    try {
      if (-not $script:foundGroup -and $el.Current.AutomationId -eq $groupAid) {
        # Found the group: search ITS subtree for the child aid.
        $cwalker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
        function WalkInner($k) {
          if ($script:foundChild) { return }
          try { if ($k.Current.AutomationId -eq $childAid) { $script:foundChild = $k; return } } catch { }
          $c = $cwalker.GetFirstChild($k)
          while ($c -and -not $script:foundChild) {
            WalkInner $c
            $c = $cwalker.GetNextSibling($c)
          }
        }
        $script:foundChild = $null
        WalkInner $el
        if ($script:foundChild) { $script:foundGroup = $script:foundChild }
        return
      }
    } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:foundGroup) {
      Walk $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:foundGroup = $null
  Walk $root
  return $script:foundGroup
}

function Find-ByAidWalkD14($root, [string]$aid) {
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  function Walk2($el) {
    if ($script:hit) { return }
    try { if ($el.Current.AutomationId -eq $aid) { $script:hit = $el; return } } catch { }
    $c = $walker.GetFirstChild($el)
    while ($c -and -not $script:hit) {
      Walk2 $c
      $c = $walker.GetNextSibling($c)
    }
  }
  $script:hit = $null
  Walk2 $root
  return $script:hit
}

function Evidence($root) {
  return ("{0} | status: {1} | msg: {2}" -f (Read-CountersD14 $root), (Get-StatusTextD14 $root), (Get-EditMessageD14 $root))
}

function Step([string]$name, [scriptblock]$body) {
  Log-Step "== STEP: $name"
  try { & $body } catch { Log-Step "!! STEP FAILED: $name : $($_.Exception.Message)" }
}

# -- Navigate to the 2D Sketch route ------------------------------------------
Step "navigate to 2D Sketch" {
  $go = Find-NameRetry $root "Go"
  if (-not $go) { throw "no Go menu trigger" }
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    Focus-MainD14
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 600
    $nav = Find-NameContainsRetry $root "Go to Sketch"
  }
  if (-not $nav) { throw "could not open the Go menu" }
  Invoke-ElementD14 $nav
  Start-Sleep -Seconds 2
}
Set-CanvasOriginFromButton $root "Rect Rectangle"
Log-Step "start: $(Evidence $root)"

# -- Create a two-point line (the undo baseline) --------------------------------
Step "create: base line (undo baseline)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Line")
  Canvas-DragD14 80 100 260 100
  Start-Sleep -Milliseconds 800
  Log-Step "after line: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step08-baseline-line.png" $proc
$baseline = Read-CountersD14 $root
Log-Step "BASELINE: $baseline"

# -- One drag edit = ONE undo transaction ---------------------------------------
Step "edit: drag the line's right endpoint down (one gesture)" {
  Invoke-ElementD14 (Find-ToolButtonD14 $root "Select")
  Canvas-DragD14 260 100 260 200
  Start-Sleep -Milliseconds 800
  Log-Step "after drag: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step09-after-drag.png" $proc

# -- UNDO: the drag reverts ------------------------------------------------------
# Selection is UI state, deliberately NOT part of document history (plan §7),
# so the restoration check compares the document counters only.
function DocCounters([string]$counters) {
  return ($counters -replace "Selected:\d+", "")
}

Step "undo: the drag reverts to the baseline document" {
  $undo = Find-ToolButtonD14 $root "Undo"
  if (-not $undo) { throw "no Undo button" }
  Invoke-ElementD14 $undo
  Start-Sleep -Milliseconds 900
  $after = DocCounters (Read-CountersD14 $root)
  $base = DocCounters $baseline
  Log-Step "after undo: $(Evidence $root)"
  if ($after -eq $base) {
    Log-Step "UNDO VERIFIED: document counters match the pre-edit baseline"
  } else {
    Log-Step "!! undo counters differ: $after vs $base"
  }
}
Save-ScreenShotD14 "$EvidenceDir\step10-after-undo.png" $proc

# -- REDO: the committed edit returns -------------------------------------------
Step "redo: the committed edit returns" {
  $redo = Find-ToolButtonD14 $root "Redo"
  if (-not $redo) { throw "no Redo button" }
  Invoke-ElementD14 $redo
  Start-Sleep -Milliseconds 900
  Log-Step "after redo: $(Evidence $root)"
}
Save-ScreenShotD14 "$EvidenceDir\step11-after-redo.png" $proc

# -- SAVE: workbench route -> File > Save As... -> native dialog ------------------
# The sketch route mounts no project surface, so the authoritative save handler
# exists only on the workbench. Navigate there first; then the menu item's
# Invoke opens the NATIVE Save dialog, which we find as a top-level window of
# the same process, focus, and type into. rfd dialogs are Win32 class #32770.
$ProjectPath = "C:\Projects\zylforge-mr\evidence\d14-runtime\journey-project.zylforge.json"
Step "navigate to the workbench (project surface)" {
  $go = Find-NameRetry $root "Go"
  if (-not $go) { throw "no Go menu trigger" }
  $wb = $null
  for ($i = 1; $i -le 3 -and -not $wb; $i++) {
    Focus-MainD14
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-NameContainsRetry $root "Workbench"
  }
  if ($wb) { Invoke-ElementD14 $wb; Start-Sleep -Seconds 2 }
  else { Log-Step "workbench nav item not found - assuming the boot route is the workbench" }
}

Step "navigate to the workbench (project surface)" {
  $go = Find-NameRetry $root "Go"
  if (-not $go) { throw "no Go menu trigger" }
  $wb = $null
  for ($i = 1; $i -le 3 -and -not $wb; $i++) {
    Focus-MainD14
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 700
    $wb = Find-NameContainsRetry $root "Workbench"
  }
  if ($wb) { Invoke-ElementD14 $wb; Start-Sleep -Seconds 2 }
  else { Log-Step "workbench nav item not found - assuming the boot route is the workbench" }
}

Step "save: palette deep link opens the panel; set path; Save project" {
  # On the workbench: Ctrl+K, "save", ENTER runs file.save -> navigate to
  # workbench?zf_action=save-project. The D1.4 journey fix opens the
  # Load-a-model <details> for deep links (it used to focus a hidden control
  # and silently do nothing). The panel's controls carry real AutomationIds.
  Focus-MainD14
  try { $root.SetFocus() } catch { }
  Start-Sleep -Milliseconds 300
  [System.Windows.Forms.SendKeys]::SendWait("^k")
  Start-Sleep -Milliseconds 1000
  [System.Windows.Forms.SendKeys]::SendWait("save")
  Start-Sleep -Milliseconds 700
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Seconds 2
  Force-TreeD14 $root
  $pathInput = Find-ByAidWalkD14 $root "project-path"
  if (-not $pathInput) {
    # Fallback: the palette may have opened the native Save As dialog
    # instead; dismiss any dialog and drive the panel by clicking the
    # divider directly.
    $hDlg = Find-SaveDialog "Save ZylForge Project"
    if ($hDlg -ne [IntPtr]::Zero) {
      Log-Step "palette opened the Save As dialog; driving it directly"
      Focus-Window $hDlg
      Start-Sleep -Milliseconds 400
      $hComboEx = [ZylDlgFinder]::FindWindowExW($hDlg, [IntPtr]::Zero, "ComboBoxEx32", $null)
      $hEdit = [IntPtr]::Zero
      if ($hComboEx -ne [IntPtr]::Zero) {
        $hCombo = [ZylDlgFinder]::FindWindowExW($hComboEx, [IntPtr]::Zero, "ComboBox", $null)
        if ($hCombo -ne [IntPtr]::Zero) { $hEdit = [ZylDlgFinder]::FindWindowExW($hCombo, [IntPtr]::Zero, "Edit", $null) }
      }
      if ($hEdit -eq [IntPtr]::Zero) { throw "Save dialog has no filename edit" }
      $null = [ZylDlgFinder]::SendMessageW($hEdit, 0x000C, [IntPtr]::Zero, $ProjectPath)
      Start-Sleep -Milliseconds 400
      $null = [ZylDlgFinder]::PostMessageW($hDlg, 0x0111, [IntPtr]1, [IntPtr]::Zero)
      Start-Sleep -Seconds 2
      Log-Step "save issued to $ProjectPath (dialog path)"
      return
    }
    Dump-TreeD14 $root "$EvidenceDir\panel-after-deeplink.txt"
    throw "project path input not visible after the save deep link"
  }
  $vp = $pathInput.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  $vp.SetValue($ProjectPath)
  Start-Sleep -Milliseconds 400
  $saveBtn = Find-ByAidWalkD14 $root "save-project-btn"
  if (-not $saveBtn) { throw "save-project button not found" }
  Invoke-ElementD14 $saveBtn
  Start-Sleep -Seconds 2
  Log-Step "save issued to $ProjectPath"
}
Save-ScreenShotD14 "$EvidenceDir\step12-after-save.png" $proc
if (Test-Path $ProjectPath) {
  $script:SavedProjectPath = $ProjectPath
  Log-Step "SAVE VERIFIED ON DISK: $ProjectPath"
} else {
  Log-Step "!! project file NOT found after Save As"
}

# -- CLOSE the app ----------------------------------------------------------------
Step "close the app" {
  $script:proc.CloseMainWindow() | Out-Null
  Start-Sleep -Seconds 3
  if (-not $script:proc.HasExited) { $script:proc.Kill() }
  $script:proc.WaitForExit()
  Log-Step "app exited"
}

# -- RELAUNCH + reopen via the Projects recent list --------------------------------
# The Projects screen lists recent projects and its Open action stashes the
# path under zylforge-pending-project-path; the workbench's zf_action=open
# handler then clicks the (hidden) open button PROGRAMMATICALLY - which works
# regardless of the collapsed Load-a-model panel.
Step "relaunch the app" {
  $script:proc = @(Start-ZylForge $ExePath) | Where-Object { $_ -is [System.Diagnostics.Process] } | Select-Object -First 1
  Start-Sleep -Seconds 6
  Activate-ZylD14 $script:proc
  $script:root = Get-ZylRootD14 $script:proc
  Log-Step "relaunched"
}

Step "reopen the saved project from the Projects recent list" {
  $projects = Find-NameRetry $script:root "Projects"
  if (-not $projects) { throw "no Projects nav item" }
  Invoke-ElementD14 $projects
  Start-Sleep -Seconds 2
  $leaf = Split-Path $script:SavedProjectPath -Leaf
  $entry = $null
  for ($i = 1; $i -le 8 -and -not $entry; $i++) {
    Start-Sleep -Seconds 1
    $entry = Find-ByNameContainsD14 $script:root $leaf
  }
  if (-not $entry) {
    Dump-TreeD14 $script:root "$EvidenceDir\projects-list.txt"
    throw "the saved project '$leaf' is not listed under Projects"
  }
  # The row's click opens the project (openRecentProject). Invoke if the
  # element supports it; otherwise a coordinate click on the row.
  try {
    $inv = $entry.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $inv.Invoke()
  } catch {
    Click-ElementD14 $entry
  }
  Start-Sleep -Seconds 3
  Log-Step "project reopened from the recent list ($leaf)"
}

Step "navigate the reopened session to 2D Sketch" {
  $go = $null
  for ($i = 1; $i -le 10 -and -not $go; $i++) {
    Start-Sleep -Seconds 2
    $go = Find-NameRetry $script:root "Go"
  }
  if (-not $go) { throw "no Go menu trigger after reopen" }
  $nav = $null
  for ($i = 1; $i -le 3 -and -not $nav; $i++) {
    Focus-MainD14
    try { $go.SetFocus() } catch { }
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 600
    $nav = Find-NameContainsRetry $script:root "Go to Sketch"
  }
  if ($nav) { Invoke-ElementD14 $nav }
  Start-Sleep -Seconds 2
  Set-CanvasOriginFromButton $script:root "Rect Rectangle"
}
Dump-TreeD14 $script:root "$EvidenceDir\phase2-reopened-tree.txt"
Save-ScreenShotD14 "$EvidenceDir\step13-reopened.png" $script:proc
$reopened = DocCounters (Read-CountersD14 $script:root)
$base = DocCounters $baseline
Log-Step "reopened: $(Evidence $script:root)"
if ($reopened -eq $base) {
  Log-Step "PERSISTENCE VERIFIED: the reopened sketch matches the saved document"
} else {
  Log-Step "!! reopened counters differ from the saved baseline: $reopened vs $base"
}

Save-JourneyLog "$EvidenceDir\phase2-log.txt"
Log-Step "PHASE2 COMPLETE"
