# Explore UI tree for CAD-013 elements
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\uia-helpers.ps1
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\attach.ps1

$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$sb = New-Object System.Text.StringBuilder
function Walk($el, $d) {
    if ($d -gt 80) { return }
    $c = $el.Current
    [void]$sb.AppendLine(("{0}{1} | aid={3} | ""{4}"" -f ('  ' * $d), $c.ControlType.ProgrammaticName, $c.ClassName, $c.AutomationId, $c.Name))
    $child = $walker.GetFirstChild($el)
    while ($child -and $sb.Length -lt 80000) {
        Walk $child ($d + 1)
        $child = $walker.GetNextSibling($child)
    }
}
Walk $script:root 0
$lines = $sb.ToString().Split("`n") | Select-Object -First 120
Set-Content -Path "C:\Projects\zylforge-mr\ui-tree-explore.txt" -Value ($lines -join "`n") -Encoding UTF8
Write-Output "Wrote UI tree to ui-tree-explore.txt. Lines: $($lines.Count)"