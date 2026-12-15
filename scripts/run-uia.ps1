# Load UIA helpers and attach to ZylForge
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\uia-helpers.ps1
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\attach.ps1

# Now explore the UI tree
Write-Output "=== Finding elements by Name ==="
$m = Find-Name $script:root 'Modeling' -ErrorAction SilentlyContinue
Write-Output " Modeling element: $m"
if ($m) { Write-Output "  Class: $($m.Current.ClassName)"; Write-Output "  Name: '$($m.Current.Name)'"; Write-Output "  AutomationId: $($m.Current.AutomationId)" }

$e = Find-Name $script:root 'Extrude' -ErrorAction SilentlyContinue
Write-Output " Extrude element: $e"
if ($e) { Write-Output "  Class: $($e.Current.ClassName)"; Write-Output "  Name: '$($e.Current.Name)'"; Write-Output "  AutomationId: $($e.Current.AutomationId)" }

$c = Find-Name $script:root 'Cut Extrude' -ErrorAction SilentlyContinue
Write-Output " Cut Extrude element: $c"
if ($c) { Write-Output "  Class: $($c.Current.ClassName)"; Write-Output "  Name: '$($c.Current.Name)'"; Write-Output "  AutomationId: $($c.Current.AutomationId)" }

$wp = Find-Name $script:root 'Work Plane' -ErrorAction SilentlyContinue
Write-Output " Work Plane element: $wp"
if ($wp) { Write-Output "  Class: $($wp.Current.ClassName)"; Write-Output "  Name: '$($wp.Current.Name)'"; Write-Output "  AutomationId: $($wp.Current.AutomationId)" }

$s = Find-Name $script:root 'Sketch' -ErrorAction SilentlyContinue
Write-Output " Sketch element: $s"
if ($s) { Write-Output "  Class: $($s.Current.ClassName)"; Write-Output "  Name: '$($s.Current.Name)'"; Write-Output "  AutomationId: $($s.Current.AutomationId)" }

# Also dump first 50 tree entries
Write-Output "=== First 50 tree entries (ControlViewWalker) ==="
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$sb = New-Object System.Text.StringBuilder
function Walk($el, $d) {
    if ($d -gt 50) { return }
    $c = $el.Current
    [void]$sb.AppendLine(('{0}{1} | {2} | aid={3} | "{4}"' -f ('  ' * $d),
        $c.ControlType.ProgrammaticName, $c.ClassName, $c.AutomationId, $c.Name))
    $child = $walker.GetFirstChild($el)
    while ($child -and $sb.Length -lt 50000) {
      Walk $child ($d + 1)
      $child = $walker.GetNextSibling($child)
    }
}
Walk $script:root 0
Set-Content -Path .\ui-tree-first50.txt -Value $sb.ToString -Encoding UTF8
Write-Output "Wrote first 50 tree entries to ui-tree-first50.txt"