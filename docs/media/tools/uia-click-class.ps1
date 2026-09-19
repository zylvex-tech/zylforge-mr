# uia-click-class.ps1 — invoke a UIA element matched by Name AND class, via
# whatever pattern it supports (Invoke/SelectionItem/Toggle).
param(
    [Parameter(Mandatory=$true)][string]$Name,
    [Parameter(Mandatory=$true)][string]$Class,
    [Parameter(Mandatory=$true)][string]$OutPath
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class ZFShot3 {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[ZFShot3]::SetProcessDPIAware() | Out-Null

$proc = Get-Process -Name zylforge-desktop -ErrorAction Stop | Where-Object { $_.MainWindowTitle -like "ZylForge*" } | Select-Object -First 1
$root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
$all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
$el = $null
foreach ($e in $all) {
    if ($e.Current.Name -eq $Name -and $e.Current.ClassName -eq $Class) { $el = $e; break }
}
if (-not $el) { throw "element '$Name' (class '$Class') not found" }

try {
    ($el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
    Write-Output "INVOKED(Invoke) '$Name'"
} catch {
    try {
        ($el.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern)).Select()
        Write-Output "INVOKED(Select) '$Name'"
    } catch { throw "no supported invoke pattern for '$Name'" }
}
Start-Sleep -Milliseconds 2000

$r = New-Object ZFShot3+RECT
[ZFShot3]::GetWindowRect($proc.MainWindowHandle, [ref]$r) | Out-Null
$w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
[ZFShot3]::PrintWindow($proc.MainWindowHandle, $hdc, 2) | Out-Null
$g.ReleaseHdc($hdc)
$bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "SHOT $OutPath ($w x $h)"
