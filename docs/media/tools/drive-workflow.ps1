# drive-workflow.ps1 — drive the ZylForge AI geometry workflow end-to-end in ONE
# process so focus never leaves the app: click intent field, type request,
# click Plan operation, capture, click Approve & build, capture, export STEP.
param(
    [Parameter(Mandatory=$true)][string]$CaptureDir
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class ZFDrive {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    public struct RECT { public int Left, Top, Right, Bottom; }
    public static void Click() {
        mouse_event(0x0002,0,0,0,UIntPtr.Zero);
        System.Threading.Thread.Sleep(60);
        mouse_event(0x0004,0,0,0,UIntPtr.Zero);
    }
}
"@
[ZFDrive]::SetProcessDPIAware() | Out-Null

Add-Type -AssemblyName System.Windows.Forms
$shell = New-Object -ComObject WScript.Shell

function Save-Shot([IntPtr]$hwnd, [string]$path) {
    $r = New-Object ZFDrive+RECT
    [ZFDrive]::GetWindowRect($hwnd, [ref]$r) | Out-Null
    $w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $hdc = $g.GetHdc()
    [ZFDrive]::PrintWindow($hwnd, $hdc, 2) | Out-Null
    $g.ReleaseHdc($hdc)
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
    Write-Output "SHOT $path"
}

$proc = Get-Process -Name zylforge-desktop -ErrorAction Stop | Where-Object { $_.MainWindowTitle -like "ZylForge*" } | Select-Object -First 1
$hwnd = $proc.MainWindowHandle
# Force deterministic maximized layout: all click coordinates below are
# measured against the maximized 1763x1092 window.
Add-Type @"
using System; using System.Runtime.InteropServices;
public class ZFWin {
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
}
"@
[ZFWin]::ShowWindow($hwnd, 3) | Out-Null   # SW_MAXIMIZE
Start-Sleep -Milliseconds 900
[ZFDrive]::SetForegroundWindow($hwnd) | Out-Null
Start-Sleep -Milliseconds 800

function Click-At([int]$x, [int]$y) {
    $r = New-Object ZFDrive+RECT
    [ZFDrive]::GetWindowRect($hwnd, [ref]$r) | Out-Null
    [ZFDrive]::SetCursorPos($r.Left + $x, $r.Top + $y) | Out-Null
    Start-Sleep -Milliseconds 120
    [ZFDrive]::Click()
    Start-Sleep -Milliseconds 350
}

# --- Stage 1: intent (maximized layout) ---
Click-At 1044 252
Start-Sleep -Milliseconds 300
$shell.SendKeys("^a")
Start-Sleep -Milliseconds 200
$shell.SendKeys("{DEL}")
Start-Sleep -Milliseconds 200
$shell.SendKeys("create a 100 x 50 x 20 mm box")
Start-Sleep -Milliseconds 500
Save-Shot $hwnd (Join-Path $CaptureDir "ZF-CAP-070-ai-intent.png")

# --- Stage 2: Plan operation (maximized layout) ---
Click-At 1266 252
Start-Sleep -Milliseconds 1500
Save-Shot $hwnd (Join-Path $CaptureDir "ZF-CAP-071-ai-plan.png")

# --- Stage 3: Approve & build (maximized layout; deterministic kernel fallback) ---
Click-At 948 306
Start-Sleep -Milliseconds 2500
Save-Shot $hwnd (Join-Path $CaptureDir "ZF-CAP-072-ai-built.png")

Write-Output "WORKFLOW DONE"

# --- Stage 3b: retry Approve & build at measured maximized position ---
Click-At 1053 335
Start-Sleep -Milliseconds 3000
Save-Shot $hwnd (Join-Path $CaptureDir "ZF-CAP-073-ai-built-retry.png")
Write-Output "RETRY DONE"
