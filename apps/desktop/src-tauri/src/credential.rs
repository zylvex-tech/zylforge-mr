//! Native credential boundary. Secrets are handled only in this module and are
//! never serialized into Tauri responses or logs.

#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum CredentialStatus {
    NotConfigured,
    Configured,
    /// Used on platforms without a native credential backend (non-Windows
    /// builds); on Windows it is part of the wire contract but never
    /// constructed, hence the allow.
    #[allow(dead_code)]
    Unavailable,
    Error,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct CredentialStatusResult {
    pub provider: String,
    pub profile: String,
    pub status: CredentialStatus,
    pub reason: String,
}

pub fn validate_identity(provider: &str, profile: &str) -> Result<(), String> {
    let valid = |value: &str| {
        !value.is_empty()
            && value.len() <= 64
            && value
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
    };
    if !valid(provider) || !valid(profile) {
        return Err("provider and profile must contain only ASCII letters, numbers, '-', '_' or '.' and be at most 64 characters".into());
    }
    Ok(())
}

fn target(provider: &str, profile: &str) -> Result<String, String> {
    validate_identity(provider, profile)?;
    Ok(format!("zylforge/{provider}/{profile}"))
}

#[cfg(windows)]
mod windows_backend {
    use super::*;
    use std::ptr;
    use windows_sys::Win32::Foundation::{GetLastError, ERROR_NOT_FOUND};
    use windows_sys::Win32::Security::Credentials::{
        CredDeleteW, CredFree, CredReadW, CredWriteW, CREDENTIALW, CRED_PERSIST_LOCAL_MACHINE,
        CRED_TYPE_GENERIC,
    };

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn status(provider: &str, profile: &str) -> CredentialStatusResult {
        let target = match super::target(provider, profile) {
            Ok(v) => v,
            Err(reason) => {
                return CredentialStatusResult {
                    provider: provider.into(),
                    profile: profile.into(),
                    status: CredentialStatus::Error,
                    reason,
                }
            }
        };
        let target_w = wide(&target);
        let mut credential: *mut CREDENTIALW = ptr::null_mut();
        let found =
            unsafe { CredReadW(target_w.as_ptr(), CRED_TYPE_GENERIC, 0, &mut credential) } != 0;
        if found {
            unsafe { CredFree(credential.cast()) };
            return CredentialStatusResult {
                provider: provider.into(),
                profile: profile.into(),
                status: CredentialStatus::Configured,
                reason: "Credential exists in Windows Credential Manager.".into(),
            };
        }
        let code = unsafe { GetLastError() };
        let status = if code == ERROR_NOT_FOUND {
            CredentialStatus::NotConfigured
        } else {
            CredentialStatus::Error
        };
        let reason = if code == ERROR_NOT_FOUND {
            "No credential is stored for this provider profile."
        } else {
            "Windows Credential Manager could not be queried."
        };
        CredentialStatusResult {
            provider: provider.into(),
            profile: profile.into(),
            status,
            reason: reason.into(),
        }
    }

    pub fn set(
        provider: &str,
        profile: &str,
        secret: &str,
    ) -> Result<CredentialStatusResult, String> {
        let target = super::target(provider, profile)?;
        if secret.is_empty() || secret.len() > 4096 {
            return Err("credential must be non-empty and at most 4096 bytes".into());
        }
        let target_w = wide(&target);
        let mut blob = secret.as_bytes().to_vec();
        let credential = CREDENTIALW {
            Type: CRED_TYPE_GENERIC,
            TargetName: target_w.as_ptr() as *mut _,
            CredentialBlobSize: blob.len() as u32,
            CredentialBlob: blob.as_mut_ptr(),
            Persist: CRED_PERSIST_LOCAL_MACHINE,
            ..Default::default()
        };
        let ok = unsafe { CredWriteW(&credential, 0) } != 0;
        blob.fill(0);
        if !ok {
            return Err("Windows Credential Manager rejected the credential.".into());
        }
        Ok(status(provider, profile))
    }

    pub fn delete(provider: &str, profile: &str) -> Result<CredentialStatusResult, String> {
        let target = super::target(provider, profile)?;
        let target_w = wide(&target);
        let ok = unsafe { CredDeleteW(target_w.as_ptr(), CRED_TYPE_GENERIC, 0) } != 0;
        if !ok {
            let code = unsafe { GetLastError() };
            if code != ERROR_NOT_FOUND {
                return Err("Windows Credential Manager could not delete the credential.".into());
            }
        }
        Ok(status(provider, profile))
    }

    pub fn read_secret(provider: &str, profile: &str) -> Result<Option<String>, String> {
        let target = super::target(provider, profile)?;
        let target_w = wide(&target);
        let mut credential: *mut CREDENTIALW = ptr::null_mut();
        let found =
            unsafe { CredReadW(target_w.as_ptr(), CRED_TYPE_GENERIC, 0, &mut credential) } != 0;
        if !found {
            let code = unsafe { GetLastError() };
            if code == ERROR_NOT_FOUND {
                return Ok(None);
            }
            return Err("Windows Credential Manager could not be queried.".into());
        }
        let value = unsafe {
            let item = &*credential;
            if item.CredentialBlob.is_null() {
                String::new()
            } else {
                String::from_utf8_lossy(std::slice::from_raw_parts(
                    item.CredentialBlob,
                    item.CredentialBlobSize as usize,
                ))
                .into_owned()
            }
        };
        unsafe { CredFree(credential.cast()) };
        Ok(Some(value))
    }
}

#[cfg(windows)]
pub(crate) use windows_backend::read_secret;
#[cfg(windows)]
pub use windows_backend::{delete, set, status};

#[cfg(not(windows))]
pub fn status(provider: &str, profile: &str) -> CredentialStatusResult {
    CredentialStatusResult {
        provider: provider.into(),
        profile: profile.into(),
        status: CredentialStatus::Unavailable,
        reason: "No OS credential backend is available on this platform.".into(),
    }
}
#[cfg(not(windows))]
pub fn set(_: &str, _: &str, _: &str) -> Result<CredentialStatusResult, String> {
    Err("No OS credential backend is available on this platform.".into())
}
#[cfg(not(windows))]
pub fn delete(_: &str, _: &str) -> Result<CredentialStatusResult, String> {
    Err("No OS credential backend is available on this platform.".into())
}
#[cfg(not(windows))]
pub(crate) fn read_secret(_: &str, _: &str) -> Result<Option<String>, String> {
    Err("No OS credential backend is available on this platform.".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn identity_is_namespaced_and_validated() {
        assert_eq!(
            target("ollama", "default").unwrap(),
            "zylforge/ollama/default"
        );
        assert!(target("ollama/key/value", "default").is_err());
    }
    #[test]
    fn empty_identity_is_rejected() {
        assert!(validate_identity("", "default").is_err());
    }
    #[test]
    fn status_result_contains_only_metadata() {
        let result = status("ollama", "test");
        let json = serde_json::to_string(&result).unwrap();
        assert!(!json.contains("secret"));
        assert!(!json.contains("api_key"));
    }
}
