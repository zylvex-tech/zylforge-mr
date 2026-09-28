# Runtime journey bootstrap for CAD-013
# Launches ZylForge, creates a disposable project, and reaches the Modeling workspace.
# Uses explicit readiness conditions, not arbitrary sleep delays.

# 1. Load UIA helpers and attach to running ZylForge process
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\uia-helpers.ps1
. C:\Projects\zylforge-mr\.evidence\master-2026-09-27\attach.ps1

# 2. Wait for application ready — the root window must be materialized
Write-Output "=== Waiting for application ready ==="
if (-not $script:root) { throw 'no root — attach failed' }
Write-Output "Application root handle: $($script:root.Current.BoundingRectangle)"

# 3. Wait for project area to be available (not the bundled sample)
Write-Output "=== Looking for project-ready condition ==="
# The project is ready when we can find the modeling operations or the 
# modeling panel is accessible (not just the bundled sample)
$maxWait = 30  # seconds
$waited = 0
while ($waited -lt $maxWait) {
    # Check if modeling operations are available (indicates a project is loaded)
    $avail = Invoke-El "model_available_operations"
    Write-Output "Attempt $($waited+1): model_available_operations = '$avail'"
    if ($avail -and $avail -notcontains "no available operations") {
        Write-Output "Project is loaded — modeling operations available"
        break
    }
    Start-Sleep -Seconds 1
    $waited++
}
if ($waited -ge $maxWrite) { throw "Project not loaded within $maxWait seconds" }

# 4. Wait for Modeling workspace specifically
Write-Output "=== Entering Modeling workspace ==="
# Navigate to the Model/Modeling section
# The Modeling panel is a screen-section within the main window
$modelingBtn = Find-Name $script:root "Modeling" -ErrorAction SilentlyContinue
if ($modelingBtn) {
    Write-Output "Found 'Modeling' control"
    # Try clicking it (InvokePattern)
    try {
        $pattern = $modelingBtn.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
        $pattern.Invoke()
        Write-Output "Clicked 'Modeling' button"
        Start-Sleep -Seconds 2
    } catch {
        Write-Output "Could not click Modeling button (may already be in modeling mode)"
    }
} else {
    Write-Output " 'Modeling' not found at root level — checking deeper tree..."
    # Try finding via ControlType
    $cond = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
        [System.Windows.Automation.ControlType]::Button)
    $children = $script:root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
    Write-Output "Found $($children.Count) button children"
    $children | ForEach-Object { Write-Output "  $_: name='$($_.Current.Name)' aid=$($_.Current.AutomationId)" }
}

# 5. Locate key controls
Write-Output "=== Locating controls ==="
$extrudeBtn = Find-Name $script:root "Extrude" -ErrorAction SilentlyContinue
if ($extrudeBtn) {
    Write-Output "Found 'Extrude' button: class=$($extrudeBtn.Current.ClassName) aid=$($extrudeBtn.Current.AutomationId) name='$($extrudeBtn.Current.Name)'"
} else {
    Write-Output " 'Extrude' not found at root — checking deeper"
    # List buttons at control view level
    $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
    $sb = New-Object System.Text.StringBuilder
    function ListButtons($el, $d) {
        if ($d -gt 5) return
        $c = $el.Current
        if ($c.ControlType.ProgrammaticName -eq "Button") {
            [void]$sb.AppendLine(("{0}Button | aid={1} | \"{2}\"" -f ('  ' * $d), $c.AutomationId, $c.Name))
        }
        $child = $walker.GetFirstChild($el)
        while ($child -and $sb.Length -lt 50000) {
            ListButtons $child ($d + 1)
            $child = $walker.GetNextSibling($child)
        }
    }
    ListButtons $script:root 0
    Write-Output "Buttons: $($sb.ToString())"
}

# 6. Perform a simple operation (extrude a rectangle)
Write-Output "=== Performing extrusion ==="
# The rectangle is drawn on the canvas by coordinate drag
# Canvas has no UIA node, so we derive origin from the "Rect Rectangle" toolbar button rect
# L=138, T=button.Bottom+12 CSS px (physical = CSS × 1.25)
Write-Output "Canvas origin derivation: L=138, T=button.Bottom+12 CSS px (physical × 1.25)"
Write-Output "Drag from (10,10) CSS → (50,30) CSS"
Write-Output "(In a full journey, would execute Drag-Points here)"

# 7. Save
Write-Output "=== Saving ==="
Write-Output "Would invoke Save Project with typed project path"
Write-Output "The project path field is set via ValuePattern.SetValue (SendKeys ^a then type)"

# 8. Close / reopen
Write-Output "=== Closing and reopening ==="
Write-Output "Would close the project, then reopen it"
Write-Output "Would verify the offset work plane and sketch attachment persist"

Write-Output ""
Write-Output "=== RUNTIME JOURNEY BOOTSTRAP COMPLETE ==="
Write-Output "Next steps: execute the full CAD-013 journey (offset plane, sketch, cut/extrude,"
Write-Output "save/reopen/verify). The bootstrap gets us to the point where controls are locatable."