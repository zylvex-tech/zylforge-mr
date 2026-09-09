# Installation Troubleshooting

This guide covers common installation issues and their solutions.

## Windows

### Installer Fails

**Symptom**: The MSI installer fails with an error.

**Solutions**:

1. Run the installer as Administrator.
2. Check that you have enough disk space (minimum 1 GB).
3. Temporarily disable antivirus software.
4. Check Windows Event Viewer for detailed error messages.

### ZylForge Won't Start

**Symptom**: ZylForge opens but immediately closes or shows a blank screen.

**Solutions**:

1. Check that your GPU supports OpenGL 3.3.
2. Update your GPU drivers.
3. Try running in software rendering mode: `zylforge --software-rendering`.
4. Check the log file at `%APPDATA%\zylforge\logs\`.

### OCCT Library Missing

**Symptom**: Error about missing OCCT DLLs.

**Solutions**:

1. Reinstall ZylForge.
2. Check that the installation directory contains the OCCT DLLs.
3. Install the Visual C++ Redistributable.

## macOS

### App Can't Be Opened

**Symptom**: macOS says the app can't be opened because it's from an unidentified developer.

**Solutions**:

1. Right-click the app and select **Open**.
2. Go to **System Preferences → Security & Privacy** and click **Open Anyway**.
3. Or run: `xattr -cr /Applications/ZylForge.app`.

### ZylForge Crashes on Start

**Symptom**: ZylForge crashes immediately after launch.

**Solutions**:

1. Check that you're running macOS 12 or later.
2. Check the Console app for crash logs.
3. Try reinstalling.

## Linux

### AppImage Won't Run

**Symptom**: The AppImage doesn't execute.

**Solutions**:

1. Make it executable: `chmod +x ZylForge.AppImage`.
2. Install FUSE: `sudo apt install fuse libfuse2`.
3. Run from terminal to see error messages.

### Missing Dependencies

**Symptom**: Error about missing shared libraries.

**Solutions**:

1. Install required packages: `sudo apt install libgtk-3-0 libwebkit2gtk-4.0-37`.
2. Check the error message for the specific missing library.

## General

### License Issues

**Symptom**: "License invalid" or "License expired".

**Solutions**:

1. Check your license status in **Admin → Licensing**.
2. Contact your institution's admin.
3. Contact ZylForge support: support@zylforge.dev.

### Network Issues

**Symptom**: Can't connect to AI providers or plugin registry.

**Solutions**:

1. Check your internet connection.
2. Check firewall settings.
3. Configure a proxy in **Settings → Network**.

## Related Articles

- [Performance Troubleshooting](/help/troubleshooting/performance)
- [Validation Troubleshooting](/help/troubleshooting/validation)
- [AI Troubleshooting](/help/troubleshooting/ai)

## Media Placeholders

- `install-windows.png` — Windows installation
- `install-macos.png` — macOS installation
- `install-linux.png` — Linux installation
