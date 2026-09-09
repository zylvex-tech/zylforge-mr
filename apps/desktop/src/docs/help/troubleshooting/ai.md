# AI Troubleshooting

This guide covers AI assistant issues and their solutions.

## AI Not Responding

**Symptom**: The AI assistant doesn't respond to messages.

**Solutions**:

1. Check your API key in **Settings → AI**.
2. Check your internet connection.
3. Check if the AI provider is experiencing downtime.
4. Try a different provider.

## API Key Invalid

**Symptom**: "API key invalid" error.

**Solutions**:

1. Verify the key is correct in **Settings → AI**.
2. Check that the key is active on the provider's website.
3. Generate a new key if needed.

## Rate Limited

**Symptom**: "Rate limit exceeded" error.

**Solutions**:

1. Wait a few minutes and try again.
2. Upgrade your API plan.
3. Use a different provider.

## AI Proposes Invalid Operations

**Symptom**: The AI proposes operations that don't work.

**Solutions**:

1. Reject the proposal.
2. Provide more specific instructions.
3. Check that the AI has context about the current geometry.
4. Start a new conversation.

## AI Forgets Context

**Symptom**: The AI doesn't remember previous operations.

**Cause**: The context window is too long; earlier messages were dropped.

**Solutions**:

1. Remind the AI: "Remember, the base plate is 15 mm thick."
2. Start a new conversation for unrelated tasks.
3. Provide all relevant context in each message.

## AI Proposes Wrong Dimensions

**Symptom**: The AI uses incorrect dimensions.

**Solutions**:

1. Be more specific: "Create a box exactly 100 mm wide, 50 mm deep, 25 mm tall."
2. Reject and provide the correct dimensions.
3. Check that the AI understood the units.

## Streaming Stops

**Symptom**: The AI response stops mid-stream.

**Solutions**:

1. Check your internet connection.
2. Disable streaming in **Settings → AI**.
3. Try again.

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Performance Troubleshooting](/help/troubleshooting/performance)
- [Validation Troubleshooting](/help/troubleshooting/validation)

## Media Placeholders

- `ai-troubleshooting-key.png` — API key configuration
- `ai-troubleshooting-rate.png` — Rate limit error
- `ai-troubleshooting-context.png` — Context issues
