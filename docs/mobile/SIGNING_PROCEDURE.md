# ZylForge Android — Signing Procedure

> Status: DEVELOPMENT signing only. No production Play Store identity exists yet.
> Date: 2026-09-10

---

## Current State

| Item | Value |
|---|---|
| Keystore | `app/zylforge-release.keystore` (DEVELOPMENT/TEST only) |
| Key alias | `zylforge` |
| Algorithm | RSA 2048 |
| Git-tracked | NO (excluded by `*.keystore` in `.gitignore`) |
| Password storage | Environment variables or `gradle.properties` (local only) |

**This keystore is NOT suitable for Google Play Store distribution.**

---

## Build Signing Flow

```
env vars (ZYLFORGE_KEYSTORE_PASSWORD, ZYLFORGE_KEY_PASSWORD)
  → build.gradle.kts reads via System.getenv()
  → fallback: gradle.properties (local only, not committed)
  → error: clear message if neither is set
```

No password is ever printed by the build script.

---

## Future: Production Play App Signing Migration

**Requires owner authorization before execution.**

### Step 1: Generate a Production Keystore

```bash
keytool -genkeypair -v \
  -keystore zylforge-production.keystore \
  -alias zylforge-prod \
  -keyalg RSA -keysize 4096 \
  -validity 10000
```

- Store the keystore file in a secure location (NOT in the repository)
- Store passwords in a secrets manager (1Password, Azure Key Vault, etc.)
- Never commit the production keystore or its passwords

### Step 2: Enrol in Google Play App Signing

1. Go to Google Play Console → App integrity
2. Enrol in Play App Signing (Google manages the upload key)
3. Google generates and holds the app signing key
4. You keep the upload key for signing APKs/AABs before upload

### Step 3: Configure CI/CD

- Store `ZYLFORGE_KEYSTORE_PASSWORD` and `ZYLFORGE_KEY_PASSWORD` as CI secrets
- Never echo or log these values
- Use the upload key for all release builds submitted to Play

### Step 4: Key Rotation Policy

- Rotate immediately after suspected or confirmed compromise
- Support planned rotation according to platform capability and company security policy
- Maintain key custody/recovery procedure (document who holds key material, recovery steps)
- Production signing requires owner authorization before any key generation or rotation
- Document all rotations in a key-rotation log

---

## Security Rules

1. Never commit keystore files to version control
2. Never print passwords in build output, logs, or documentation
3. Never hard-code passwords in source files
4. Use environment variables or secrets managers exclusively
5. Rotate development keys if they have ever been exposed
6. Treat the development keystore as disposable — it can be regenerated at any time
