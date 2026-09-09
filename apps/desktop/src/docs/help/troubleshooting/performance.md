# Performance Troubleshooting

This guide covers performance issues and their solutions.

## Slow Viewport

**Symptom**: The 3D viewport is slow or laggy.

**Solutions**:

1. Reduce viewport quality in **Settings → Advanced**.
2. Toggle wireframe mode (`W`) for faster rendering.
3. Close unused documents.
4. Update GPU drivers.
5. Use a dedicated GPU if available.

## Slow Regeneration

**Symptom**: Model regeneration takes a long time after parameter changes.

**Solutions**:

1. Reduce the number of features (simplify the model).
2. Avoid very complex boolean operations.
3. Check system resources (CPU, memory).
4. Close other applications.

## Slow Validation

**Symptom**: Validation takes a long time.

**Solutions**:

1. Reduce the number of constraints.
2. Use batch validation instead of per-feature.
3. Simplify the geometry.

## Slow AI Responses

**Symptom**: The AI assistant takes a long time to respond.

**Solutions**:

1. Use a faster model (for example, GPT-4o instead of GPT-4).
2. Reduce conversation length (start a new conversation).
3. Check internet connection.
4. Enable streaming for incremental responses.

## High Memory Usage

**Symptom**: ZylForge uses a lot of memory.

**Solutions**:

1. Close unused documents.
2. Reduce the complexity of geometry.
3. Restart ZylForge periodically.
4. Check for memory leaks in plugins.

## Slow Import/Export

**Symptom**: STEP import or export takes a long time.

**Solutions**:

1. Reduce geometry complexity.
2. Use AP214 format (faster than AP242).
3. Check disk I/O (use an SSD).

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Validation Troubleshooting](/help/troubleshooting/validation)
- [AI Troubleshooting](/help/troubleshooting/ai)

## Media Placeholders

- `performance-viewport.png` — Viewport performance settings
- `performance-regeneration.png` — Regeneration performance
- `performance-memory.png` — Memory usage
