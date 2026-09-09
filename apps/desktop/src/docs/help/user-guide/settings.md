# Settings

A comprehensive reference for all ZylForge application settings — appearance,
AI providers, keyboard shortcuts, plugins, validation, export, privacy, and
advanced kernel configuration.

## Overview

ZylForge settings are accessible through **Settings** in the sidebar or the
gear icon in the top-right corner. Settings are organized into categories:

- **Appearance**: Theme, units, language
- **AI Provider**: Provider, model, API key, temperature
- **Keyboard Shortcuts**: View and customize shortcuts
- **Plugins**: Installed plugins, install, configure
- **Validation**: Default constraints, tolerances
- **Export**: Default format, export directory
- **Privacy**: Data collection, local mode
- **Advanced**: Kernel settings, logging

All settings are stored locally on your machine. No settings are sent to
ZylForge servers.

## Appearance

### Theme

| Option | Description |
|--------|-------------|
| Dark | Dark background, light text (default) |
| Light | Light background, dark text |
| System | Follows your OS theme setting |

### Units

| Option | Description |
|--------|-------------|
| Millimeters | Default engineering unit (mm) |
| Inches | Imperial unit (in) |
| Centimeters | Metric unit (cm) |

> ZylForge's canonical unit is millimetres. Other units are converted to mm
> for all kernel operations. The display unit setting only affects what you
> see in the UI.

### Language

Interface language. Currently supports:

- English (default)
- Additional languages planned

## AI Provider

### Provider

Select your AI provider:

| Provider | Models | Setup |
|----------|--------|-------|
| OpenAI | GPT-4, GPT-4o, GPT-3.5-turbo | API key from platform.openai.com |
| Anthropic | Claude 3.5 Sonnet, Claude 3 Opus | API key from console.anthropic.com |
| Ollama (local) | Llama 3, Mistral, CodeLlama | Local Ollama server running |
| Custom | Self-hosted or other | Custom endpoint URL |

### API Key

Enter your API key for the selected provider. The key is stored locally in
ZylForge's credential vault and is never sent to ZylForge's servers.

> Your API key is used only by the desktop app to communicate directly with
> your chosen provider. ZylForge never sees or stores your key on its servers.

### Model

Choose the specific model to use. Available models depend on the selected
provider:

**OpenAI:**
- GPT-4 (most capable, slower)
- GPT-4o (fast, multimodal)
- GPT-3.5-turbo (fastest, least capable)

**Anthropic:**
- Claude 3.5 Sonnet (balanced)
- Claude 3 Opus (most capable)
- Claude 3 Haiku (fastest)

**Ollama:**
- llama3, mistral, codellama, etc. (depends on what you've pulled)

### Temperature

Controls response randomness:

| Value | Behavior |
|-------|----------|
| 0.0 | Deterministic — same input always gives same output |
| 0.3 | Conservative — mostly predictable |
| 0.7 | Balanced — default, good for most conversations |
| 1.0 | Creative — more varied, potentially less precise |

For engineering tasks, lower temperature (0.3-0.5) is recommended because
you want precise, repeatable responses.

### Max Tokens

Maximum response length. Default: 4096 tokens.

- Lower values (1024-2048): Shorter responses, faster
- Higher values (8192+): Longer responses, slower

### Stream Responses

Enable or disable streaming responses:

| Option | Description |
|--------|-------------|
| Enabled (default) | Responses appear token-by-token |
| Disabled | Responses appear all at once after completion |

Streaming provides a better user experience because you see the response
being generated in real-time.

### Test Connection

Click **Test Connection** to verify your API key and provider configuration.
The app sends a simple test request and reports success or failure.

## Keyboard Shortcuts

View and customize keyboard shortcuts. Default shortcuts:

### File Operations

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | New project |
| `Ctrl+O` | Open project |
| `Ctrl+S` | Save |
| `Ctrl+Shift+S` | Save As |
| `Ctrl+E` | Export STEP |
| `Ctrl+Q` | Quit |

### Edit Operations

| Shortcut | Action |
|----------|--------|
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |
| `Ctrl+X` | Cut |
| `Ctrl+C` | Copy |
| `Ctrl+V` | Paste |
| `Ctrl+A` | Select All |
| `Delete` | Delete selected |

### View Operations

| Shortcut | Action |
|----------|--------|
| `F` | Fit all geometry in viewport |
| `W` | Toggle wireframe mode |
| `G` | Toggle grid |
| `A` | Toggle axes |
| `M` | Toggle Measurement Panel |
| `T` | Toggle Model Tree |
| `1` | Front view |
| `2` | Top view |
| `3` | Right view |
| `7` | Isometric view |
| `R` | Reset camera |

### Modelling Operations

| Shortcut | Action |
|----------|--------|
| `Enter` | Approve pending operation |
| `Escape` | Cancel current operation |
| `Tab` | Cycle between fields |
| `Ctrl+K` | Open command palette |

### AI Operations

| Shortcut | Action |
|----------|--------|
| `Ctrl+Space` | Toggle AI panel |
| `Enter` | Send message (in AI input) |
| `Shift+Enter` | Newline in AI input |

### Navigation

| Shortcut | Action |
|----------|--------|
| `Ctrl+1` | Go to Workspace |
| `Ctrl+2` | Go to Engineering |
| `Ctrl+3` | Go to AI Engineer |
| `Ctrl+4` | Go to Education |
| `Ctrl+,` | Go to Settings |

## Plugins

### Installed Plugins

View and manage installed plugins:

| Column | Description |
|--------|-------------|
| Name | Plugin name |
| Version | Installed version |
| Status | Enabled/disabled |
| Actions | Enable, disable, uninstall |

### Install Plugin

Install plugins from:

1. **Registry**: Browse and install from the ZylForge plugin registry
2. **File**: Install from a local `.zip` or `.tar.gz` file
3. **URL**: Install from a remote URL

### Plugin Settings

Each plugin has its own settings page. Access via Settings → Plugins →
[Plugin Name] → Configure.

## Validation

### Default Constraints

Set project-wide default validation constraints:

| Constraint | Default | Description |
|------------|---------|-------------|
| Min wall thickness | 0.5 mm | Minimum wall thickness for 3D printing |
| Max overhang angle | 45° | Maximum overhang angle for 3D printing |
| Min hole diameter | 1.0 mm | Minimum hole diameter |

### Tolerance

Set default tolerance for numeric constraints:

| Tolerance | Default | Description |
|-----------|---------|-------------|
| Linear | 0.001 mm | Precision for distance measurements |
| Angular | 0.01° | Precision for angle measurements |
| Volume | 0.001 mm³ | Precision for volume comparisons |

## Export

### Default Format

Choose default export format:

| Format | Description |
|--------|-------------|
| STEP AP214 | Full B-Rep, vendor-neutral (default) |
| STEP AP203 | Configuration controlled design |
| STL | Tessellated mesh for 3D printing |

### Export Directory

Set default export directory. ZylForge remembers the last used directory.

### Export Options

| Option | Default | Description |
|--------|---------|-------------|
| Include metadata | Yes | Embed provenance in exported files |
| Tessellation tolerance | 0.1 mm | Controls STL mesh density |
| Units in header | Yes | Declare units in STEP header |

## Privacy

### Data Collection

Control what data is sent to AI providers:

| Setting | Default | Description |
|---------|---------|-------------|
| Send geometry context | Yes | Include model state in AI prompts |
| Send measurement data | Yes | Include measurements in AI prompts |
| Send feature history | No | Include operation history in AI prompts |

> These settings only affect what is sent to your AI provider. No data is
> sent to ZylForge's servers.

### Local Mode

Run without AI features:

| Option | Description |
|--------|-------------|
| Off (default) | AI features enabled |
| On | AI features disabled, no data leaves your machine |

When local mode is on:

- AI chat is disabled
- No data is sent to any external service
- All features work except AI

## Advanced

### Kernel Settings

| Setting | Default | Description |
|---------|---------|-------------|
| OCCT tolerance | 0.001 mm | Linear tolerance for geometry operations |
| Regeneration timeout | 120 s | Max time for feature history replay |
| Max feature count | 1000 | Max operations in a single project |
| Max import size | 500 MB | Max file size for STEP import |
| Max entity count | 10M | Max entities in a STEP file |

### Logging

| Setting | Default | Description |
|---------|---------|-------------|
| Log level | info | debug, info, warn, error |
| Log file | (app data dir) | Path to the log file |
| Max log size | 10 MB | Max log file size before rotation |
| Console logging | Off | Also log to the developer console |

### Diagnostics

| Tool | Description |
|------|-------------|
| Kernel health | Check kernel process status |
| Memory usage | View app memory usage |
| Connection test | Test AI provider connection |
| Export test | Verify export functionality |

## Import Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Max file size | 500 MB | Maximum file size the parser accepts |
| Max entity count | 10,000,000 | Maximum STEP entities to parse |
| Max parse time | 120 s | Maximum time before parser is killed |
| Max memory | 2 GB | Maximum memory for parser process |
| Default units | mm | Assumed units when not declared |
| Tessellation tolerance | 0.1 mm | Controls render mesh density |

## Appearance Details

### Font Size

| Option | Description |
|--------|-------------|
| Small | 12px base font |
| Medium | 14px base font (default) |
| Large | 16px base font |

### Viewport

| Setting | Default | Description |
|---------|---------|-------------|
| Background | Dark gray | Viewport background color |
| Grid | On | Show grid lines |
| Axes | On | Show X/Y/Z axes |
| Anti-aliasing | On | Smooth edges |
| Shadows | Off | Real-time shadows (performance impact) |

## Related Articles

- [AI Assistant](/help/user-guide/ai) — Using the AI engineer
- [Plugins Tutorial](/help/tutorials/plugins) — Plugin installation and management
- [Troubleshooting](/help/user-guide/troubleshooting) — Common issues
- [Keyboard Shortcuts](/help/commands/shortcuts) — Full shortcuts reference
- [Export](/help/tutorials/exporting) — STEP and STL export

## Media Placeholders

- `settings-appearance.png` — Appearance settings
- `settings-ai.png` — AI provider settings
- `settings-keyboard.png` — Keyboard shortcuts
- `settings-plugins.png` — Plugin settings
- `settings-validation.png` — Validation settings
- `settings-export.png` — Export settings
- `settings-privacy.png` — Privacy settings
- `settings-advanced.png` — Advanced settings
- `settings-import.png` — Import settings
