# Troubleshooting

This guide covers common issues and solutions for everyday ZylForge use.

## Common Issues

### Viewport Issues

**Viewport is black**
- Press `F` to fit all geometry.
- Check kernel status in the status bar.
- Restart ZylForge.

**Geometry not visible**
- Check if the geometry is outside the camera frustum.
- Toggle wireframe mode with `W`.
- Check if the feature produced valid geometry.

**Performance is slow**
- Reduce viewport quality in **Settings → Advanced**.
- Close unused documents.
- Check system resources (CPU, memory).

### Feature History Issues

**Feature shows error**
- Click the error icon to see the message.
- Edit the parameters to fix the issue.
- ZylForge replays from the fixed feature forward.

**Regeneration fails**
- Check for invalid parameters (zero, negative, NaN).
- Check for degenerate geometry (fillet radius too large).
- Delete the failing feature and recreate it.

**Feature dependencies broken**
- A deleted feature may have dependents.
- ZylForge warns before deleting features with dependents.

### Validation Issues

**Watertight check fails**
- Run **Tools → Inspect → Free Edges**.
- Fix gaps by adjusting parameters or re-importing.

**Volume mismatch**
- Check expected vs measured values.
- Tolerance may be too tight.

**Constraints not satisfied**
- Read the error messages.
- Adjust geometry to satisfy constraints.

### AI Assistant Issues

**AI not responding**
- Check API key in **Settings → AI**.
- Check internet connection.
- Try a different model.

**AI proposes invalid operations**
- Reject the proposal.
- Provide more specific instructions.
- Check that the AI has context about the current geometry.

**AI forgets context**
- Remind the AI of previous operations.
- Start a new conversation if the context is too long.

### Import/Export Issues

**STEP import fails**
- Verify the STEP file is valid (open in another CAD app).
- Try a different STEP format (AP214 vs AP203).
- Check file permissions.

**STEP export is empty**
- Check that the active body has geometry.
- Try switching to a different body.

**STL export quality is poor**
- Increase tessellation quality.
- Use "Fine" quality for manufacturing.

### Plugin Issues

**Plugin fails to start**
- Check plugin logs in **Settings → Plugins**.
- Verify plugin configuration.
- Restart the plugin.

**Plugin tool not visible**
- Restart the AI assistant after installing a plugin.
- Check that the plugin is active.

### Performance Issues

**Slow regeneration**
- Reduce feature count.
- Simplify complex geometry.
- Check system resources.

**Slow validation**
- Reduce the number of constraints.
- Use batch validation instead of per-feature.

**Slow AI responses**
- Use a faster model.
- Reduce conversation length.
- Check internet connection.

## Error Messages

### KERNEL_DEGENERATE_GEOMETRY

A feature produced degenerate geometry (zero volume, collapsed edge).

**Fix**: Adjust parameters to avoid degenerate cases.

### BOOLEAN_TOOL_NO_INTERSECTION

The boolean tool body does not intersect the base body.

**Fix**: Move the tool body to overlap with the base body.

### FILLET_RADIUS_TOO_LARGE

The fillet radius is too large for the edge.

**Fix**: Reduce the fillet radius.

### REVOLVE_DEGENERATE_AXIS

The revolve axis direction is zero-length.

**Fix**: Provide a non-zero axis direction.

### REVOLVE_INVALID_ANGLE

The revolve angle is zero, negative, or non-finite.

**Fix**: Provide a positive, finite angle.

## Getting Help

### Documentation

- [User Guide](/help/user-guide/projects)
- [Tutorials](/help/tutorials/workspace)
- [API Reference](/help/api/zylforge-api)

### Community

- GitHub Issues: Report bugs and request features.
- Community Forum: Ask questions and share knowledge.

### Support

- Email: support@zylforge.dev
- Documentation: https://docs.zylforge.dev

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Performance Troubleshooting](/help/troubleshooting/performance)
- [Validation Troubleshooting](/help/troubleshooting/validation)
- [AI Troubleshooting](/help/troubleshooting/ai)

## Media Placeholders

- `troubleshooting-viewport.png` — Viewport issues
- `troubleshooting-feature.png` — Feature errors
- `troubleshooting-validation.png` — Validation failures
- `troubleshooting-ai.png` — AI issues
