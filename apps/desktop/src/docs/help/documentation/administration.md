# Administration Documentation

This document covers ZylForge administration: deployment, configuration, monitoring,
and maintenance.

## Deployment

### Desktop Deployment

ZylForge Desktop is installed on individual machines:

- Windows: NSIS installer (the release pipeline builds and publishes it).
- macOS and Linux: planned — no installer is produced yet.

### Network Deployment

For institutions, ZylForge can be deployed centrally:

- **Shared installation**: Install on a network drive, users run from the share.
- **Silent install**: Use command-line flags for automated deployment.
- **Group Policy**: Deploy via Windows Group Policy.

## Configuration

ZylForge has no config files on disk and no configuration command-line flags.
Configuration lives in two places:

1. **App settings** — renderer state persisted in the WebView's `localStorage`
   (experience mode, capabilities, session, institutional context, …).
2. **Project state** — the project file (`*.zylforge.json`), schema_version 2.

### AI Provider Configuration

AI providers are configured in-app (AI settings), not in a config file:

```typescript
type AIProviderConfiguration = {
  id: string;
  displayName: string;
  type: "ollama" | "openai-compatible" | "anthropic-compatible";
  endpoint: string;   // HTTP(S) URL
  model: string;
  credentialStatus: "not_required" | "not_configured" | "configured" | "unknown";
  enabled: boolean;
};
```

Ollama uses no renderer-managed credentials; custom OpenAI-compatible and
Anthropic-compatible endpoints take theirs from the in-app settings. Validation
constraints are authored in-app as a constraint set (see
[Validation](/help/user-guide/validation)) — there are no `default_constraints`
or education policy keys in any config file.

## Monitoring

### Usage Analytics

Track:

- Active users.
- Features created.
- AI interactions.
- Submissions.

### Health Checks

Monitor:

- Kernel status.
- Plugin status.
- AI provider connectivity.

## Maintenance

### Updates

ZylForge checks for updates automatically. Admins can:

- Enable/disable auto-updates.
- Force update check.
- Roll back to previous version.

### Backup

Backup the following:

- `~/.zylforge/` directory (user settings).
- Project directories.
- Institution database.

### Troubleshooting

Common issues:

- Kernel crashes: Check logs in `~/.zylforge/logs/`.
- Plugin failures: Check plugin logs in **Settings → Plugins**.
- AI issues: Check API key and provider status.

## Related Articles

- [Product Overview](/help/documentation/product)
- [Admin Getting Started](/help/tutorials/admin-start)
- [Troubleshooting](/help/user-guide/troubleshooting)
