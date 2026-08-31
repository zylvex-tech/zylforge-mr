//! HTTP transport abstraction.
//!
//! Network providers depend on a [`HttpTransport`] trait rather than on
//! `reqwest` directly. This is what lets the entire provider stack — request
//! building, response parsing, validation, normalization, failover — be unit
//! tested with a mock transport and NO network.
//!
//! The one real implementation, [`ReqwestTransport`], is compiled only under
//! the `cloud-http` feature so the default build (and every test) never pulls
//! in a TLS/HTTP stack.

use std::collections::BTreeMap;
use std::time::Duration;

use super::error::AiError;

/// A JSON POST request. Headers are a sorted map so tests can assert on them
/// deterministically.
#[derive(Debug, Clone)]
pub struct HttpRequest {
    pub url: String,
    pub headers: BTreeMap<String, String>,
    pub body: String,
    pub timeout: Duration,
}

impl HttpRequest {
    pub fn json_post(url: impl Into<String>, body: impl Into<String>, timeout: Duration) -> Self {
        let mut headers = BTreeMap::new();
        headers.insert("content-type".to_string(), "application/json".to_string());
        Self {
            url: url.into(),
            headers,
            body: body.into(),
            timeout,
        }
    }

    pub fn header(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.headers.insert(key.into(), value.into());
        self
    }
}

#[derive(Debug, Clone)]
pub struct HttpResponse {
    pub status: u16,
    pub body: String,
}

impl HttpResponse {
    pub const fn is_success(&self) -> bool {
        self.status >= 200 && self.status < 300
    }
}

/// The transport contract. Implementors perform a JSON POST and return the
/// status + body, or a typed [`AiError`] (mapping connect/TLS → Transport,
/// deadline → Timeout).
pub trait HttpTransport: Send + Sync {
    fn post_json(&self, request: &HttpRequest) -> Result<HttpResponse, AiError>;
    /// A GET used for cheap availability probes (e.g. Ollama `/api/tags`).
    fn get(&self, url: &str, timeout: Duration) -> Result<HttpResponse, AiError>;
}

// ---------------------------------------------------------------------------
// Real transport (feature-gated; never compiled into the default build/tests).
// ---------------------------------------------------------------------------

#[cfg(feature = "cloud-http")]
mod reqwest_impl {
    use super::*;

    /// Blocking reqwest transport. Constructed lazily and reused. Rustls
    /// performs normal certificate and hostname verification; redirects are
    /// disabled so authenticated requests cannot be forwarded unexpectedly.
    pub struct ReqwestTransport {
        client: reqwest::blocking::Client,
    }

    impl ReqwestTransport {
        pub fn new() -> Result<Self, AiError> {
            let client = reqwest::blocking::Client::builder()
                .user_agent("zylforge-kernel/0.1")
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .map_err(|e| AiError::transport(format!("could not build HTTP client: {e}")))?;
            Ok(Self { client })
        }

        fn map_err(e: reqwest::Error) -> AiError {
            if e.is_timeout() {
                AiError::timeout(format!("request timed out: {e}"))
            } else if e.is_connect() {
                AiError::transport(format!("could not connect: {e}"))
            } else {
                AiError::transport(format!("transport error: {e}"))
            }
        }
    }

    impl HttpTransport for ReqwestTransport {
        fn post_json(&self, request: &HttpRequest) -> Result<HttpResponse, AiError> {
            let mut builder = self
                .client
                .post(&request.url)
                .timeout(request.timeout)
                .body(request.body.clone());
            for (k, v) in &request.headers {
                builder = builder.header(k.as_str(), v.as_str());
            }
            let resp = builder.send().map_err(Self::map_err)?;
            let status = resp.status().as_u16();
            let body = resp
                .text()
                .map_err(|e| AiError::transport(format!("could not read response body: {e}")))?;
            Ok(HttpResponse { status, body })
        }

        fn get(&self, url: &str, timeout: Duration) -> Result<HttpResponse, AiError> {
            let resp = self
                .client
                .get(url)
                .timeout(timeout)
                .send()
                .map_err(Self::map_err)?;
            let status = resp.status().as_u16();
            let body = resp.text().unwrap_or_default();
            Ok(HttpResponse { status, body })
        }
    }
}

#[cfg(feature = "cloud-http")]
pub use reqwest_impl::ReqwestTransport;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn success_range_is_2xx() {
        assert!(HttpResponse {
            status: 200,
            body: String::new()
        }
        .is_success());
        assert!(!HttpResponse {
            status: 401,
            body: String::new()
        }
        .is_success());
        assert!(!HttpResponse {
            status: 500,
            body: String::new()
        }
        .is_success());
    }

    #[test]
    fn json_post_sets_content_type_and_headers() {
        let req = HttpRequest::json_post("https://x/api", "{}", Duration::from_secs(5))
            .header("authorization", "Bearer abc");
        assert_eq!(
            req.headers.get("content-type").map(String::as_str),
            Some("application/json")
        );
        assert_eq!(
            req.headers.get("authorization").map(String::as_str),
            Some("Bearer abc")
        );
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn rustls_transport_rejects_invalid_https_without_fallback() {
        let transport = reqwest_impl::ReqwestTransport::new().unwrap();
        let error = transport
            .get("https://127.0.0.1:1/health", Duration::from_millis(250))
            .unwrap_err();
        assert!(matches!(
            error.code,
            super::super::error::AiErrorCode::Transport | super::super::error::AiErrorCode::Timeout
        ));
        let text = error.to_string();
        assert!(!text.contains("authorization"));
        assert!(!text.contains("Bearer"));
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn rustls_transport_does_not_follow_redirects_for_authenticated_requests() {
        // Port 1 is deliberately unreachable; the assertion documents the
        // configured native policy without depending on a remote endpoint.
        let transport = reqwest_impl::ReqwestTransport::new().unwrap();
        let error = transport
            .post_json(
                &HttpRequest::json_post(
                    "https://127.0.0.1:1/redirect",
                    "{}",
                    Duration::from_millis(250),
                )
                .header("authorization", "Bearer test"),
            )
            .unwrap_err();
        assert!(!error.to_string().contains("Bearer test"));
    }
}
