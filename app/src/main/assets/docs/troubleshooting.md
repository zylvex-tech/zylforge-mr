# Troubleshooting Guide

## App Won't Install

**Problem**: "App not installed" error on Android.

**Solutions**:
1. Check that you have enough storage space (need ~15 MB)
2. Go to Settings → Security → enable "Unknown sources" (for sideloaded APKs)
3. If you have a previous version installed, uninstall it first
4. Make sure you're installing the signed APK (not an unsigned build)

## White Screen on Launch

**Problem**: App opens to a white screen.

**Solutions**:
1. Force-stop the app and reopen it
2. Clear app cache: Settings → Apps → ZylForge → Storage → Clear Cache
3. Restart your device
4. If persistent, uninstall and reinstall

## 3D Viewport is Blank

**Problem**: The Modelling screen shows a white/blank viewport.

**Solutions**:
1. Check that your device supports WebGL (most modern devices do)
2. Update your device software to the latest version
3. Try rotating the screen
4. If the problem persists, your device may not support WebGL — this is a hardware limitation

## Learn Screen Shows "Failed to load"

**Problem**: The learning content doesn't appear.

**Solutions**:
1. Force-stop and reopen the app
2. This was a bug in earlier versions — update to the latest version
3. If the problem persists, clear app data (Settings → Apps → ZylForge → Storage → Clear Data)
   - **Warning**: This resets all progress

## XP Not Appearing

**Problem**: You completed a lesson but XP didn't increase.

**Solutions**:
1. Make sure you tapped **Complete Lesson** (not just navigated away)
2. Check the Achievements screen — XP may have been awarded but the popup didn't show
3. Restart the app and check again

## Streak Reset Unexpectedly

**Problem**: Your streak was higher yesterday but reset today.

**Explanation**: Streaks require activity within a 24-hour window. If you complete a lesson at 11pm and don't return until 1am the next day, the streak continues. But if you skip a full day, it resets.

## AI Tutor Not Responding

**Problem**: The AI Tutor gives no response or an error.

**Solutions**:
1. Check that you've set an API key in Settings → AI Configuration
2. Verify your internet connection
3. Check that your API key is valid and has credits
4. If using a custom provider, verify the base URL is correct

## Settings Not Saving

**Problem**: Theme or other settings reset when you reopen the app.

**Solutions**:
1. This should not happen — settings are persisted in DataStore
2. If it does, clear app data and reconfigure
3. Report the bug on our GitHub repository

## App Crashes on Quiz

**Problem**: The app crashes when you submit quiz answers.

**Solutions**:
1. Update to the latest version
2. If it persists on a specific lesson, report the lesson ID on our forum
3. Workaround: skip that lesson and continue with others

## Slow Performance

**Problem**: The app feels sluggish.

**Solutions**:
1. Close other apps to free memory
2. Restart your device
3. The 3D viewport is GPU-intensive — close other heavy apps while using it
4. If on a low-end device, avoid switching between apps while in the Modelling screen

## Contact Support

If none of these solutions help:
- Visit our community forum
- Open an issue on GitHub
- Email support at the address in Settings → About
