//! AI configuration, sourced from environment variables.
//!
//! Secrets (API keys) come from the environment or a local `.env` file loaded by
//! the host application — NEVER from committed source, and never printed. See
//! `.env.example` at the repository root for the variable names.
//!
//! `from_map` is the pure, testable core; `from_env` is the thin wrapper the
//! runtime uses. Tests exercise `from_map` so they never race on process-global
//! environment state.

use std::collections::BTreeMap;

/// Default endpoints and models. Public so the UI can show "the default is …".
pub const DEFAULT_OPENAI_BASE_URL: &str = "https://api.openai.com/v1";
pub const DEFAULT_OPENAI_MODEL: &str = "gpt-4o-mini";
pub const DEFAULT_ANTHROPIC_BASE_URL: &str = "https://api.anthropic.com";
pub const DEFAULT_ANTHROPIC_MODEL: &str = "claude-sonnet-4-5";
pub const DEFAULT_OLLAMA_HOST: &str = "http://localhost:11434";
pub const DEFAULT_OLLAMA_MODEL: &str = "llama3.1";
pub const DEFAULT_TIMEOUT_SECS: u64 = 30;

/// Configuration for one cloud (OpenAI-compatible or Anthropic) provider.
#[derive(Debug, Clone)]
pub struct CloudProviderConfig {
    pub api_key: String,
    pub base_url: String,
    pub model: String,
    pub timeout_secs: u64,
    pub temperature: f32,
}

/// Configuration for the local (Ollama) provider. No key required.
#[derive(Debug, Clone)]
pub struct LocalProviderConfig {
    pub host: String,
    pub model: String,
    pub timeout_secs: u64,
}

impl Default for LocalProviderConfig {
    fn default() -> Self {
        Self {
            host: DEFAULT_OLLAMA_HOST.to_string(),
            model: DEFAULT_OLLAMA_MODEL.to_string(),
            timeout_secs: DEFAULT_TIMEOUT_SECS,
        }
    }
}

/// The resolved AI configuration for the whole runtime.
#[derive(Debug, Clone, Default)]
pub struct AiConfig {
    /// Present only if an OpenAI-compatible key was provided.
    pub openai: Option<CloudProviderConfig>,
    /// Present only if an Anthropic key was provided.
    pub anthropic: Option<CloudProviderConfig>,
    /// Always present (has sane localhost defaults); availability is probed.
    pub local: LocalProviderConfig,
    /// Optional explicit provider id the user prefers (e.g. "anthropic").
    pub preferred_provider: Option<String>,
    /// Whether the local provider is enabled at all.
    pub local_enabled: bool,
}

fn get<'a>(map: &'a BTreeMap<String, String>, key: &str) -> Option<&'a str> {
    map.get(key).map(String::as_str).filter(|s| !s.is_empty())
}

fn parse_secs(value: Option<&str>, default: u64) -> u64 {
    value.and_then(|v| v.parse().ok()).unwrap_or(default)
}

fn parse_temp(value: Option<&str>) -> f32 {
    value.and_then(|v| v.parse().ok()).unwrap_or(0.2)
}

impl AiConfig {
    /// Pure resolution from a key/value map. This is the testable core.
    pub fn from_map(map: &BTreeMap<String, String>) -> Self {
        let openai = get(map, "ZYLFORGE_OPENAI_API_KEY").map(|key| CloudProviderConfig {
            api_key: key.to_string(),
            base_url: get(map, "ZYLFORGE_OPENAI_BASE_URL")
                .unwrap_or(DEFAULT_OPENAI_BASE_URL)
                .to_string(),
            model: get(map, "ZYLFORGE_OPENAI_MODEL")
                .unwrap_or(DEFAULT_OPENAI_MODEL)
                .to_string(),
            timeout_secs: parse_secs(
                get(map, "ZYLFORGE_OPENAI_TIMEOUT_SECS"),
                DEFAULT_TIMEOUT_SECS,
            ),
            temperature: parse_temp(get(map, "ZYLFORGE_OPENAI_TEMPERATURE")),
        });

        let anthropic = get(map, "ZYLFORGE_ANTHROPIC_API_KEY").map(|key| CloudProviderConfig {
            api_key: key.to_string(),
            base_url: get(map, "ZYLFORGE_ANTHROPIC_BASE_URL")
                .unwrap_or(DEFAULT_ANTHROPIC_BASE_URL)
                .to_string(),
            model: get(map, "ZYLFORGE_ANTHROPIC_MODEL")
                .unwrap_or(DEFAULT_ANTHROPIC_MODEL)
                .to_string(),
            timeout_secs: parse_secs(
                get(map, "ZYLFORGE_ANTHROPIC_TIMEOUT_SECS"),
                DEFAULT_TIMEOUT_SECS,
            ),
            temperature: parse_temp(get(map, "ZYLFORGE_ANTHROPIC_TEMPERATURE")),
        });

        let local = LocalProviderConfig {
            host: get(map, "ZYLFORGE_OLLAMA_HOST")
                .unwrap_or(DEFAULT_OLLAMA_HOST)
                .to_string(),
            model: get(map, "ZYLFORGE_OLLAMA_MODEL")
                .unwrap_or(DEFAULT_OLLAMA_MODEL)
                .to_string(),
            timeout_secs: parse_secs(
                get(map, "ZYLFORGE_OLLAMA_TIMEOUT_SECS"),
                DEFAULT_TIMEOUT_SECS,
            ),
        };

        // Local defaults to enabled unless explicitly turned off.
        let local_enabled = !matches!(
            get(map, "ZYLFORGE_LOCAL_ENABLED"),
            Some("0") | Some("false") | Some("no")
        );

        Self {
            openai,
            anthropic,
            local,
            preferred_provider: get(map, "ZYLFORGE_AI_PROVIDER").map(str::to_string),
            local_enabled,
        }
    }

    /// Resolve from the real process environment.
    pub fn from_env() -> Self {
        let map: BTreeMap<String, String> = std::env::vars().collect();
        Self::from_map(&map)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn map(pairs: &[(&str, &str)]) -> BTreeMap<String, String> {
        pairs
            .iter()
            .map(|(k, v)| (k.to_string(), v.to_string()))
            .collect()
    }

    #[test]
    fn empty_env_configures_no_cloud_providers_but_keeps_local_defaults() {
        let cfg = AiConfig::from_map(&map(&[]));
        assert!(cfg.openai.is_none());
        assert!(cfg.anthropic.is_none());
        assert_eq!(cfg.local.host, DEFAULT_OLLAMA_HOST);
        assert!(cfg.local_enabled);
        assert!(cfg.preferred_provider.is_none());
    }

    #[test]
    fn openai_key_enables_openai_with_defaults_and_overrides() {
        let cfg = AiConfig::from_map(&map(&[
            ("ZYLFORGE_OPENAI_API_KEY", "sk-test"),
            ("ZYLFORGE_OPENAI_MODEL", "gpt-4o"),
            ("ZYLFORGE_OPENAI_TIMEOUT_SECS", "12"),
        ]));
        let openai = cfg.openai.expect("openai should be configured");
        assert_eq!(openai.api_key, "sk-test");
        assert_eq!(openai.base_url, DEFAULT_OPENAI_BASE_URL);
        assert_eq!(openai.model, "gpt-4o");
        assert_eq!(openai.timeout_secs, 12);
    }

    #[test]
    fn blank_key_is_treated_as_unset() {
        let cfg = AiConfig::from_map(&map(&[("ZYLFORGE_OPENAI_API_KEY", "")]));
        assert!(cfg.openai.is_none());
    }

    #[test]
    fn local_can_be_explicitly_disabled() {
        let cfg = AiConfig::from_map(&map(&[("ZYLFORGE_LOCAL_ENABLED", "false")]));
        assert!(!cfg.local_enabled);
    }
}
