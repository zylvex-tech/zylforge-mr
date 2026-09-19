# configure-ai-provider.ps1 — configure the ZylForge AI provider through its own
# Settings UI via UI Automation. The API key arrives via ZF_AI_KEY env var and is
# typed into the app's native credential store; it is NEVER written to disk here.
# Every element is re-found immediately before use (React re-renders invalidate
# stale references).
param([Parameter(Mandatory=$true)][string]$OutPath)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class ZFCfg2 {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[ZFCfg2]::SetProcessDPIAware() | Out-Null

function Save-Shot([IntPtr]$hwnd, [string]$path) {
    $r = New-Object ZFCfg2+RECT
    [ZFCfg2]::GetWindowRect($hwnd, [ref]$r) | Out-Null
    $w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $hdc = $g.GetHdc()
    [ZFCfg2]::PrintWindow($hwnd, $hdc, 2) | Out-Null
    $g.ReleaseHdc($hdc)
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
    Write-Output "SHOT $path"
}

function Fresh-Root {
    $proc = Get-Process -Name zylforge-desktop -ErrorAction Stop | Where-Object { $_.MainWindowTitle -like "ZylForge*" } | Select-Object -First 1
    return [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
}
function Find-ByName([System.Windows.Automation.AutomationElement]$root, [string]$name, [string]$ctype) {
    $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    foreach ($e in $all) {
        if ($e.Current.Name -eq $name -and $e.Current.ControlType.ProgrammaticName -eq $ctype) { return $e }
    }
    return $null
}

# 1. Endpoint (only if still on the openai default).
$root = Fresh-Root
$ep = Find-ByName $root "Endpoint" "ControlType.Edit"
if ($ep) {
    $vp = $ep.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
    if ($vp.Current.Value -like "*api.openai.com*") {
        $vp.SetValue("https://api.tokenrouter.com/v1")
        Write-Output "SET endpoint"
        Start-Sleep -Milliseconds 800
    } else {
        Write-Output ("endpoint already: " + $vp.Current.Value)
    }
} else { Write-Output "WARN: Endpoint edit not found" }

# 2. Model (fresh reference).
$root = Fresh-Root
$model = Find-ByName $root "Model" "ControlType.Edit"
if ($model) {
    ($model.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue("z-ai/glm-5.3-flash")
    Write-Output "SET model"
    Start-Sleep -Milliseconds 800
} else { throw "Model edit not found" }

# 3. Save configuration (fresh reference).
$root = Fresh-Root
$save = Find-ByName $root "Save configuration" "ControlType.Button"
if ($save) {
    ($save.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
    Write-Output "SAVED CONFIG"
    Start-Sleep -Milliseconds 1500
} else { throw "Save configuration button not found" }

# 4. API key -> Set credential (fresh references, key only from env).
if ($env:ZF_AI_KEY) {
    $root = Fresh-Root
    $keyEdit = Find-ByName $root "API key (stored natively, never displayed)" "ControlType.Edit"
    if (-not $keyEdit) { throw "API key edit not found" }
    ($keyEdit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)).SetValue($env:ZF_AI_KEY)
    Write-Output "SET key into UI"
    Start-Sleep -Milliseconds 600
    $root = Fresh-Root
    $btn = Find-ByName $root "Set credential" "ControlType.Button"
    if ($btn) {
        ($btn.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
        Write-Output "CREDENTIAL STORED NATIVELY"
        Start-Sleep -Milliseconds 1500
    } else { Write-Output "WARN: Set credential button not found" }
} else {
    Write-Output "WARN: ZF_AI_KEY not set; skipping credential step"
}

# 5. Test connection.
$root = Fresh-Root
$test = Find-ByName $root "Test connection" "ControlType.Button"
if ($test) {
    ($test.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)).Invoke()
    Write-Output "TEST CLICKED"
    Start-Sleep -Milliseconds 7000
}

$proc = Get-Process -Name zylforge-desktop | Where-Object { $_.MainWindowTitle -like "ZylForge*" } | Select-Object -First 1
Save-Shot $proc.MainWindowHandle $OutPath
