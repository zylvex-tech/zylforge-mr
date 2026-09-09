# AI Model Configuration

This guide covers AI model configuration: provider selection, API keys, temperature,
and streaming.

## Overview

ZylForge supports multiple AI providers. Configure your provider in **Settings → AI**.

## Providers

| Provider   | Models                              | Features           |
|------------|-------------------------------------|--------------------|
| OpenAI     | GPT-4, GPT-4o                       | Fast, tool calling |
| Anthropic  | Claude 3.5 Sonnet, Claude 3 Opus    | Complex reasoning  |
| Google     | Gemini Pro                          | Multimodal         |
| Custom     | Self-hosted or other                | Configurable       |

## Configuration

### Provider Selection

1. Go to **Settings → AI**.
2. Select your provider from the dropdown.

### API Key

Enter your API key for the selected provider. The key is stored locally and never
sent to ZylForge servers.

### Model Selection

Choose the specific model:

- **GPT-4o**: Fast, good for most tasks.
- **GPT-4**: More capable, slower.
- **Claude 3.5 Sonnet**: Excellent reasoning.
- **Claude 3 Opus**: Most capable, slowest.
- **Gemini Pro**: Good balance of speed and capability.

### Temperature

Controls creativity (0.0 to 1.0):

- **0.0**: Deterministic, always picks the most likely response.
- **0.3**: Conservative, good for engineering tasks.
- **0.7**: Balanced, good for general use.
- **1.0**: Creative, may produce unexpected results.

### Streaming

Enable streaming to see responses incrementally. Disable for slower connections.

## Custom Providers

To use a custom provider:

1. Go to **Settings → AI**.
2. Select **Custom**.
3. Enter the API endpoint URL.
4. Enter the API key.
5. Select the model name.

## Local Models

For air-gapped environments:

1. Install a local model server (for example, Ollama).
2. Configure ZylForge to use the local endpoint.
3. No data leaves your machine.

## API Key Security

- Keys are stored in your local configuration.
- Keys are never sent to ZylForge servers.
- Keys are never included in logs or reports.

## Troubleshooting

**API key invalid**: Verify the key is correct and active.

**Rate limited**: Wait and retry, or upgrade your API plan.

**Model not available**: Check that your provider supports the selected model.

**Slow responses**: Try a faster model or enable streaming.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [Settings](/help/user-guide/settings)
- [AI Documentation](/help/documentation/ai)

## Media Placeholders

- `model-settings.png` — AI settings panel
- `model-provider.png` — Provider selection
- `model-api-key.png` — API key configuration
