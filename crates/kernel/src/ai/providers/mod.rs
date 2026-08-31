//! Concrete AI providers. Each implements [`crate::ai::provider::AiProvider`].
//!
//! * [`template::TemplateProvider`] — deterministic offline default (not a model).
//! * [`cloud::OpenAiCompatibleProvider`] / [`cloud::AnthropicProvider`] — cloud
//!   chat APIs, transport-injected (testable with no network).
//! * [`local::LocalProvider`] — local Ollama server, availability genuinely probed.

pub mod cloud;
pub mod local;
pub mod template;

pub use cloud::{AnthropicProvider, OpenAiCompatibleProvider};
pub use local::{LocalProvider, LOCAL_PROVIDER_ID};
pub use template::{TemplateProvider, TEMPLATE_PROVIDER_ID};
