# list-windows.ps1 — enumerate all top-level windows of a process (diagnostic tool)
param([Parameter(Mandatory=$true)][string]$ProcessName)
Add-Type @"
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public class WEnum {
    public delegate bool EnumProc(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int m);
    public struct R { public int L, T, Rt, B; }
    public static List<string> OutList = new List<string>();
    public static uint Pid;
    public static bool Cb(IntPtr h, IntPtr l) {
        uint pid; GetWindowThreadProcessId(h, out pid);
        if (pid == Pid) {
            R r; GetWindowRect(h, out r);
            StringBuilder sb = new StringBuilder(256); GetWindowText(h, sb, 256);
            OutList.Add(h.ToString() + " | vis=" + IsWindowVisible(h) + " | " + (r.Rt-r.L) + "x" + (r.B-r.T) + " | " + sb.ToString());
        }
        return true;
    }
}
"@
$proc = Get-Process -Name $ProcessName -ErrorAction Stop | Select-Object -First 1
[WEnum]::Pid = [uint32]$proc.Id
[WEnum]::OutList.Clear()
[WEnum]::EnumWindows([WEnum+EnumProc]{ param($h,$l) [WEnum]::Cb($h,$l) }, [IntPtr]::Zero) | Out-Null
[WEnum]::OutList | ForEach-Object { Write-Output $_ }
