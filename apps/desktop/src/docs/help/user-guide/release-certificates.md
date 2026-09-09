# Release Certificates

ZylForge release certificates provide cryptographically signed proof that a
specific geometry, set of engineering constraints, and approval were verified
at a specific point in time.

## What a Release Certificate Contains

Every certificate binds:

- **Model fingerprint** — SHA-256 of the canonical engineering definition
- **STEP file hash** — SHA-256 of the exported geometry bytes
- **Constraint verdicts** — every evaluated constraint with its pass/fail status
- **Approver identity** — the user who approved the release
- **Timestamp** — when the certificate was issued
- **Ed25519 signature** — asymmetric signature over all the above fields

## How It Works

### Issuing a Certificate

1. Load or create geometry in the workbench
2. Evaluate engineering constraints (dimensional, material, load)
3. Navigate to **Engineering → Release Certificate**
4. Review the constraint summary
5. Click **Issue Certificate**

The kernel generates an Ed25519 keypair (stored in your OS credential vault),
computes the SHA-256 fingerprint of the canonical model, signs the certificate
payload, and produces a QR-code-encodable release artifact.

### Verifying a Certificate

Verification is a 5-step process:

1. **Version check** — certificate format version must be supported
2. **Trusted key parsing** — the embedded public key must match the trusted key
3. **Trust decision** — the signer must be explicitly trusted (prevents self-signed forgeries)
4. **Signature verification** — Ed25519 signature over the canonical payload
5. **STEP file binding** — the SHA-256 and byte-length of the STEP file must match

### Verification Verdicts

| Verdict | Meaning |
|---|---|
| **Authentic** | All checks passed — certificate is genuine and unmodified |
| **UntrustedSigner** | The signing key does not match any trusted key |
| **SignatureInvalid** | The Ed25519 signature verification failed |
| **StepFileMismatch** | The STEP file hash or length does not match the certificate |
| **UnsupportedVersion** | Certificate format version is not recognized |
| **Malformed** | Certificate structure is invalid |

## Shop-Floor Verification

The `zylforge-verify` crate provides a standalone CLI verifier designed for
Raspberry Pi or offline workshop PCs. It requires:

- No network connection
- No clock synchronization
- No secret keys (only the public key)
- No ZylForge installation

Run it on any machine to verify a release certificate against a STEP file.

## Security Properties

- **Asymmetric** — Ed25519 signing means verifiers hold only the public key
- **Tamper-evident** — any change to the model, constraints, or STEP file invalidates the signature
- **Offline** — verification works without network access
- **QR-encodable** — certificates can be printed and scanned for field verification
- **Bit-exact floats** — constraint values use IEEE-754 bit encoding, preventing rounding drift

## API

```
release_public_key() → public key hex
release_issue_certificate(request) → certificate JSON
release_verify_certificate(certificate) → verdict JSON
```
