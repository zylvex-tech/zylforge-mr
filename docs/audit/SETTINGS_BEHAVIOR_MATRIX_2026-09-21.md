# ZylForge — Settings Behavior Matrix (21 September 2026)

## Settings Screen: SettingsScreen.tsx

### Appearance Settings

| Setting | UI Control | Storage Key | Default | Effect | Test |
|---------|-----------|-------------|---------|--------|------|
| Color environment | `<select>` (6 options) | ThemeContext → localStorage | "forge" | CSS custom properties on :root | theme.test.tsx |
| Reduce motion | `<input type="checkbox">` | zf-local-settings.reducedMotion | false | `data-reduced-motion` attribute on <html> | — |

### Engineering Settings

| Setting | UI Control | Storage Key | Default | Effect | Test |
|---------|-----------|-------------|---------|--------|------|
| Display units | `<select>` (mm/in) | zf-local-settings.unitSystem | "millimetres" | Affects context chip label + engineering display | — |
| Startup | `<select>` (workbench/last-route) | zf-local-settings.startupRoute | "workbench" | DesktopBootRedirect reads this | — |

### AI Provider Settings

| Setting | UI Control | Storage Key | Default | Effect | Test |
|---------|-----------|-------------|---------|--------|------|
| Provider | `<select>` (4 options) | zylforge-ai-providers (JSON) | "openai-compatible" | Selects active provider | — |
| Endpoint | `<input type="text">` | zylforge-ai-providers | varies by provider | Provider API base URL | — |
| Model | `<input type="text">` | zylforge-ai-providers | "" | Model ID for API calls | — |
| API Key | `<input type="password">` | Native OS credential store | "" | Authentication token | — |
| Save configuration | `<button>` | — | — | Saves endpoint + model to localStorage | — |
| Test connection | `<button>` | — | — | Calls test_ai_provider_connection | — |
| Set credential | `<button>` | — | — | Calls credential_set native command | — |
| Remove credential | `<button>` | — | — | Calls credential_remove native command | — |
| Refresh provider status | `<button>` | — | — | Calls ai_capabilities native command | — |

### AI Auto-Mode Settings

| Setting | UI Control | Storage Key | Default | Effect | Test |
|---------|-----------|-------------|---------|--------|------|
| Autonomy level | `<select>` (levels) | Zustand (chatStore) | level 0 | Controls AI auto-execution behavior | — |

### Reset Settings

| Setting | UI Control | Effect |
|---------|-----------|--------|
| Reset preferences | `<button>` | Resets all local settings to defaults, resets theme to "forge" |

## Settings Storage Architecture

```
localStorage:
  zf-local-settings          → { unitSystem, reducedMotion, startupRoute }
  zylforge-ai-providers      → [{ id, name, kind, endpoint, model, profile }]
  zylforge-experience        → { level, mode, onboardingCompleted, preferences }
  zylforge-experience-mode   → "guided" | "professional" | "expert"
  zylforge-notifications     → [{ id, kind, title, detail, timestamp, read }]
  zf-theme                   → ThemeId (via ThemeContext)
  zf-recent-projects         → JSON (via recentProjects domain)

Native OS credential store:
  (provider-specific)        → API key (never in renderer)
```

## Settings That Do Nothing

**None identified.** All settings have observable effects.

## Settings with Indirect Effects

| Setting | Indirect Effect |
|---------|----------------|
| Display units | Updates context chip in shell header; affects engineering display labels |
| Reduce motion | Adds/removes data attribute; CSS media query响应 |
| Startup route | Only read on desktop boot by DesktopBootRedirect |

## Settings Not Present (Expected by Users)

| Missing Setting | Impact |
|----------------|--------|
| Auto-save interval | No auto-save configuration |
| Font size / zoom | No accessibility zoom setting |
| Language / locale | English only |
| Notification preferences | No granular notification control |
| Keyboard shortcut customization | Shortcuts are hard-coded |
| Project file format default | STEP only |
| Export format preference | No default export format |
