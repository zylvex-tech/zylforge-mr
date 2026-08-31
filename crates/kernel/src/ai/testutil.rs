//! Test-only HTTP transport double.
//!
//! IMPORTANT: this is a TEST DOUBLE. It is compiled only under `#[cfg(test)]`
//! and is never constructed by the runtime, so it can never be presented to a
//! user as a production AI provider. It exists purely to exercise the cloud and
//! local provider code paths (request building, response parsing, auth,
//! timeouts, failover) with no network.

use std::collections::VecDeque;
use std::sync::Mutex;
use std::time::Duration;

use super::error::AiError;
use super::transport::{HttpRequest, HttpResponse, HttpTransport};

pub(crate) struct MockTransport {
    post_responses: Mutex<VecDeque<Result<HttpResponse, AiError>>>,
    get_responses: Mutex<VecDeque<Result<HttpResponse, AiError>>>,
    posts: Mutex<Vec<HttpRequest>>,
    gets: Mutex<Vec<String>>,
}

impl MockTransport {
    pub(crate) fn new() -> Self {
        Self {
            post_responses: Mutex::new(VecDeque::new()),
            get_responses: Mutex::new(VecDeque::new()),
            posts: Mutex::new(Vec::new()),
            gets: Mutex::new(Vec::new()),
        }
    }

    /// Queue the next POST outcome (FIFO). Chainable.
    pub(crate) fn push_post(self, response: Result<HttpResponse, AiError>) -> Self {
        self.post_responses.lock().unwrap().push_back(response);
        self
    }

    /// Queue the next GET (availability probe) outcome (FIFO). Chainable.
    pub(crate) fn push_get(self, response: Result<HttpResponse, AiError>) -> Self {
        self.get_responses.lock().unwrap().push_back(response);
        self
    }

    /// The most recent POST request, for assertions on URL/headers/body.
    pub(crate) fn last_post(&self) -> HttpRequest {
        self.posts
            .lock()
            .unwrap()
            .last()
            .cloned()
            .expect("expected at least one POST to have been sent")
    }

    #[allow(dead_code)]
    pub(crate) fn post_count(&self) -> usize {
        self.posts.lock().unwrap().len()
    }
}

impl HttpTransport for MockTransport {
    fn post_json(&self, request: &HttpRequest) -> Result<HttpResponse, AiError> {
        self.posts.lock().unwrap().push(request.clone());
        self.post_responses
            .lock()
            .unwrap()
            .pop_front()
            .unwrap_or_else(|| Err(AiError::transport("mock: no queued POST response")))
    }

    fn get(&self, url: &str, _timeout: Duration) -> Result<HttpResponse, AiError> {
        self.gets.lock().unwrap().push(url.to_string());
        self.get_responses
            .lock()
            .unwrap()
            .pop_front()
            .unwrap_or_else(|| Err(AiError::transport("mock: no queued GET response")))
    }
}
