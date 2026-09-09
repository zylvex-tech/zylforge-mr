# Integration Troubleshooting

This guide covers integration issues and their solutions.

## Plugin Fails to Start

**Symptom**: A plugin shows "Error" status.

**Solutions**:

1. Check plugin logs in **Settings → Plugins → [Plugin] → Logs**.
2. Verify the plugin configuration.
3. Check that the plugin binary exists and is executable.
4. Restart the plugin.

## Plugin Tool Not Visible

**Symptom**: A plugin's tools don't appear in the AI assistant.

**Solutions**:

1. Restart the AI assistant after installing a plugin.
2. Check that the plugin is active (status "Running").
3. Check the plugin's tool registration.

## MCP Connection Fails

**Symptom**: Cannot connect to ZylForge's MCP server.

**Solutions**:

1. Check that ZylForge is running.
2. Check the MCP server port (default: 3000).
3. Check firewall settings.
4. Try stdio transport instead of HTTP.

## STEP Import Fails

**Symptom**: Cannot import a STEP file.

**Solutions**:

1. Verify the STEP file is valid (open in another CAD app).
2. Check the file format (AP214 or AP203).
3. Try a different STEP file.
4. Check file permissions.

## STEP Export Is Empty

**Symptom**: The exported STEP file is empty or has no geometry.

**Solutions**:

1. Check that the active body has geometry.
2. Try switching to a different body.
3. Check the export path.

## CLI Command Fails

**Symptom**: `zylforge-verify` or other CLI commands fail.

**Solutions**:

1. Check that ZylForge is installed and in your PATH.
2. Check the command syntax.
3. Check the document path.
4. Run with `--verbose` for detailed output.

## CI/CD Integration Fails

**Symptom**: Validation fails in CI/CD pipeline.

**Solutions**:

1. Check that ZylForge is installed in the CI environment.
2. Check the document path (relative vs absolute).
3. Check exit codes.
4. Run locally to reproduce.

## LMS Sync Fails

**Symptom**: Cannot sync with LMS.

**Solutions**:

1. Check LMS API credentials.
2. Check network connectivity.
3. Check LMS API availability.
4. Verify the LMS is supported.

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Performance Troubleshooting](/help/troubleshooting/performance)
- [AI Troubleshooting](/help/troubleshooting/ai)

## Media Placeholders

- `integration-plugin.png` — Plugin troubleshooting
- `integration-mcp.png` — MCP connection issues
- `integration-step.png` — STEP import/export issues
