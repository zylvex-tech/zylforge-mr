. C:\Projects\zylforge-mr\scripts\d14-journey-common.ps1
$proc = Start-ZylForge "C:\Projects\zylforge-mr\target\release\zylforge-desktop.exe"
Start-Sleep -Seconds 6
Activate-ZylD14 $proc
$root = Get-ZylRootD14 $proc
Log-Step "root ok: $($root.Current.ControlType.ProgrammaticName)"
try { $go = Find-ByNameD14 $root "Go"; Log-Step "go: $($go.Current.Name)" } catch { Log-Step "E1 FindByName: $($_.Exception.GetType().Name): $($_.Exception.Message)" }
try { $go.SetFocus(); Log-Step "focus ok" } catch { Log-Step "E2 SetFocus: $($_.Exception.Message)" }
try { [System.Windows.Forms.SendKeys]::SendWait("{ENTER}"); Log-Step "sendkeys ok" } catch { Log-Step "E3 SendKeys: $($_.Exception.Message)" }
Start-Sleep -Milliseconds 700
try { $nav = Find-ByNameContainsD14 $root "Go to Sketch"; Log-Step "nav: $($nav.Current.Name)" } catch { Log-Step "E4 nav find: $($_.Exception.Message)" }
try { Invoke-ElementD14 $nav; Log-Step "invoke ok" } catch { Log-Step "E5 invoke: $($_.Exception.Message)" }
Start-Sleep -Seconds 2
Save-JourneyLog "C:\Projects\zylforge-mr\evidence\d14-runtime\probe-nav-log.txt"
