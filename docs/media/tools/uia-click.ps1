# uia-click.ps1 — click a button in the ZylForge window by its UI Automation
# NAME (layout-independent), then optionally capture. Robust across window
# sizes/DPI because it uses the accessibility tree, not coordinates.
param(
    [Parameter(Mandatory=$true)][string]$Name,
    [Parameter(Mandatory=$true)][string]$OutPath
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class ZFShot {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[ZFShot]::SetProcessDPIAware() | Out-Null

$proc = Get-Process -Name zylforge-desktop -ErrorAction Stop | Where-Object { $_.MainWindowTitle -like "ZylForge*" } | Select-Object -First 1
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $Name)
$el = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
if (-not $el) {
    # fallback: substring search
    $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    foreach ($e in $all) {
        if ($e.Current.Name -like "*$Name*") { $el = $e; break }
    }
}
if (-not $el) { throw "UIA element named '$Name' not found." }

# Try Invoke first; fall back to SelectionItem / Toggle / ExpandCollapse; the
# last resort is a real mouse click at the element's clickable point.
$invoked = $false
try {
    ($el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
    $invoked = $true
    Write-Output "INVOKED (InvokePattern) '$Name'"
} catch {
    try {
        ($el.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern)).Select()
        $invoked = $true
        Write-Output "INVOKED (SelectionItemPattern) '$Name'"
    } catch {
        try {
            ($el.GetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern)).Toggle()
            $invoked = $true
            Write-Output "INVOKED (TogglePattern) '$Name'"
        } catch {
            $pt = $el.GetClickablePoint()
            Add-Type @"
using System; using System.Runtime.InteropServices;
public class ZFClick2 {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
}
"@
            [ZFClick2]::SetCursorPos($pt.X, $pt.Y) | Out-Null
            Start-Sleep -Milliseconds 120
            [ZFClick2]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero)
            Start-Sleep -Milliseconds 50
            [ZFClick2]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)
            $invoked = $true
            Write-Output "INVOKED (synthetic click at $($pt.X),$($pt.Y)) '$Name'"
        }
    }
}
Start-Sleep -Milliseconds 2200

$r = New-Object ZFShot+RECT
[ZFShot]::GetWindowRect($proc.MainWindowHandle, [ref]$r) | Out-Null
$w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
[ZFShot]::PrintWindow($proc.MainWindowHandle, $hdc, 2) | Out-Null
$g.ReleaseHdc($hdc)
$bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "SHOT $OutPath ($w x $h)"
