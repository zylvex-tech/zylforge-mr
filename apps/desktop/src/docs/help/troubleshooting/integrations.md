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

1. The MCP server is a **stdio subprocess** — there is no port. Start it from
   `mcp/zylforge-mcp/` with `npm install && npm run build`, then launch
   `node dist/index.js` (or let your MCP client spawn it).
2. Check `mcp/zylforge-mcp/README.md` for the expected config registration.
3. If the server starts but tools error, the desktop app's backend may not be
   running — Read/Propose tools bridge to the app.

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

**Symptom**: `zylforge-verify` fails.

**Solutions**:

1. All three flags are required: `--key <64-hex|file>`, `--certificate <path>`,
   `--step <path>`. A missing flag is a usage error.
2. Read the exit code: `10` untrusted signer · `11` signature invalid ·
   `12` wrong STEP file · `13` unsupported version · `14` malformed ·
   `2` usage error. There is no verbose/JSON mode — the code is the contract.
3. `--key` accepts either 64 hex characters or a path to a file containing them.
4. The certificate may be JSON or a scanned QR payload; the verifier tells them
   apart from the content.

## CI/CD Integration Fails

**Symptom**: Verification fails in the CI/CD pipeline.

**Solutions**:

1. Build the verifier in the job: `cargo build --release -p zylforge-verify`
   (no package download of ZylForge exists).
2. Check the certificate/STEP paths (relative vs absolute).
3. Gate on exit codes, not text output.
4. Run the same command locally to reproduce.

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Performance Troubleshooting](/help/troubleshooting/performance)
- [AI Troubleshooting](/help/troubleshooting/ai)
