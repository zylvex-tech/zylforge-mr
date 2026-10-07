param([string]$EvidenceDir = "C:\Projects\zylforge-mr\evidence\d14-runtime")
. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Get-Process -Name 'zylforge-desktop' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { throw 'not running' }
Log-Step ("pid={0} hwnd={1}" -f $proc.Id, $proc.MainWindowHandle)
$script:ZylProc = $proc
$rc = New-Object ZylWin32D14+RECT
[ZylWin32D14]::GetWindowRect($proc.MainWindowHandle, [ref]$rc) | Out-Null
Log-Step ("window rect: L={0} T={1} R={2} B={3} ({4}x{5})" -f $rc.Left, $rc.Top, $rc.Right, $rc.Bottom, ($rc.Right-$rc.Left), ($rc.Bottom-$rc.Top))
$root = Get-ZylRootD14 $proc
$script:root = $root
# Where are the sketch tool buttons, if present?
foreach ($label in @("Select", "Line", "Rectangle", "Trim", "Stretch", "Solve")) {
  $b = Find-ToolButtonD14 $root $label
  if ($b) {
    $r = $b.Current.BoundingRectangle
    Log-Step ("btn '{0}': L={1} T={2} W={3} H={4} visible-in-window={5}" -f $label, [int]$r.X, [int]$r.Y, [int]$r.Width, [int]$r.Height, ($r.Y -ge $rc.Top -and $r.Y -le $rc.Bottom -and $r.X -ge $rc.Left -and $r.X -le $rc.Right))
  } else {
    Log-Step "btn '$label': NOT IN TREE"
  }
}
Save-ScreenShotD14 "$EvidenceDir\diag-toolbar-owner-state.png" $proc
Dump-TreeD14 $root "$EvidenceDir\diag-toolbar-tree.txt" 90000
Save-JourneyLog "$EvidenceDir\diag-toolbar-log.txt"
