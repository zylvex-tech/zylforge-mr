# Administration Documentation

This document covers ZylForge administration: deployment, configuration, monitoring,
and maintenance.

## Deployment

### Desktop Deployment

ZylForge Desktop is installed on individual machines:

- Windows: MSI installer.
- macOS: DMG installer.
- Linux: AppImage or .deb package.

### Network Deployment

For institutions, ZylForge can be deployed centrally:

- **Shared installation**: Install on a network drive, users run from the share.
- **Silent install**: Use command-line flags for automated deployment.
- **Group Policy**: Deploy via Windows Group Policy.

## Configuration

### Global Configuration

ZylForge reads configuration from:

1. `~/.zylforge/config.toml` (user-level).
2. Project `zylforge.toml` (project-level).
3. Command-line flags.

### Configuration Options

```toml
[ai]
provider = "openai"
model = "gpt-4o"
api_key = "sk-..."
temperature = 0.7
streaming = true

[validation]
default_constraints = ["watertight"]

[education]
ai_policy = "allowed"
provenance_required = true
```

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

## Media Placeholders

- `admin-deployment.png` — Deployment diagram
- `admin-configuration.png` — Configuration reference
- `admin-monitoring.png` — Monitoring dashboard
