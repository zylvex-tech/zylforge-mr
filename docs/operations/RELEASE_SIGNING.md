# Release Signing (Windows Authenticode)

Status: **pipeline configured and mechanism verified with a test certificate;
a production certificate is still required from the owner.** Unsigned builds
still work but trigger SmartScreen warnings and cannot establish publisher
identity.

## What is configured

- `apps/desktop/src-tauri/tauri.conf.json` sets the non-secret Windows bundle
  options: `digestAlgorithm: "sha256"` and `timestampUrl`
  (`http://timestamp.digicert.com`).
- `.github/workflows/release.yml` imports a certificate from CI secrets and, when
  present, passes its thumbprint to `tauri build` through a temporary
  `--config signing.json` override. With no secret the build proceeds unsigned
  and logs that fact.

## Required CI secrets (owner action)

| Secret | Content |
|---|---|
| `WINDOWS_CERTIFICATE_BASE64` | base64 of the code-signing `.pfx` |
| `WINDOWS_CERTIFICATE_PASSWORD` | the `.pfx` password |

Never commit the certificate or password. The repository holds neither.

## Verification of a released installer

```powershell
Get-AuthenticodeSignature "ZylForge Desktop_0.1.1_x64-setup.exe" | Format-List Status, SignerCertificate
# or, with the Windows SDK:
signtool verify /pa /v "ZylForge Desktop_0.1.1_x64-setup.exe"
```

`Status: Valid` requires the certificate to chain to a trusted CA.

## What was verified in Phase 0 (and what was not)

- Verified locally: `signtool sign /fd sha256 /f <pfx>` on a **copy** of the real
  NSIS installer returned exit 0 and the embedded signer certificate resolved
  through `Get-AuthenticodeSignature` (status `UnknownError` for an untrusted
  self-signed root - expected; the same signature verifies `Valid` once the root
  is trusted). The test certificate was removed afterwards.
- **Not verified:** a production-signed installer. No production certificate
  exists in the repository or CI secrets. The owner must procure one and add the
  two secrets above; the next tagged release will then be signed without any
  further code change.

## Renewal and rotation

Certificates expire (EV certificates are typically 1-3 years). On renewal,
replace the two secrets. If a certificate is compromised, remove the secrets,
re-tag the last good commit as a new patch version, and publish a revocation
notice with the release.

## Notes

- EV certificates may require a hardware token; in that case replace the import
  step with the vendor's signing command via `bundle.windows.signCommand`.
- Timestamping keeps signatures valid after the certificate expires; the
  timestamp URL is configurable in `tauri.conf.json`.
