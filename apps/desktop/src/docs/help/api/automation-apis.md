# Automation APIs

This document covers ZylForge's automation surfaces: the `zylforge-verify` CLI,
scripting patterns, and CI/CD integration. (For MCP-based automation, see
[MCP Interfaces](/help/api/mcp-interfaces); for localhost HTTP automation, see the
daemon routes in [ZylForge API](/help/api/zylforge-api).)

## CLI Commands

### zylforge-verify

The only shipped CLI binary (`crates/release-verifier`). It answers one question
offline — **may I machine this STEP file?** — using the engineering team's public
key, a release certificate, and the STEP file. No network, no clock, no secret.

```bash
zylforge-verify --key <64-hex|file> --certificate <cert.json|qr.txt> --step <part.step>
```

| Argument | Meaning |
|----------|---------|
| `--key` | The engineering team's public key: 64 hex characters, or a path to a file containing it |
| `--certificate` | Release certificate — a JSON certificate or a QR payload text file |
| `--step` | The STEP file to check |

Exit codes are stable so a machine controller can gate on them without parsing
text:

- `0`: authentic — safe to machine.
- `10`: signed by an untrusted key.
- `11`: signature invalid (certificate altered).
- `12`: certificate genuine, wrong STEP file.
- `13`: unsupported certificate version.
- `14`: malformed certificate or key.
- `2`: usage error (nothing was verified).

Anything other than `0` means **do not machine**. There is deliberately no
`--force`.

There are no other CLI binaries — no `zylforge export`, no `zylforge model`.
Export, modelling, and validation run in the desktop app (IPC) or over
[MCP](/help/api/mcp-interfaces)/[HTTP](/help/api/zylforge-api).

## Scripting

### Python

```python
import subprocess

result = subprocess.run(
    ["zylforge-verify",
     "--key", "release.pub",
     "--certificate", "cert.json",
     "--step", "part.stp"],
    capture_output=True,
    text=True,
)

if result.returncode == 0:
    print("Authentic — safe to machine")
else:
    # 10/11/12/13/14 = verification failures, 2 = usage error
    print(f"Do not machine (exit {result.returncode}): {result.stdout or result.stderr}")
```

### Bash

```bash
#!/bin/bash
zylforge-verify --key release.pub --certificate cert.json --step part.stp
if [ $? -eq 0 ]; then
    echo "Authentic — safe to machine"
else
    echo "Do not machine"
    exit 1
fi
```

## CI/CD Integration

`zylforge-verify` gates on released STEP files; build it from source first:

```bash
cargo build --release -p zylforge-verify   # binary: target/release/zylforge-verify
```

### GitHub Actions

```yaml
- name: Verify release certificate
  run: |
    ./target/release/zylforge-verify \
      --key release.pub \
      --certificate artifacts/cert.json \
      --step artifacts/part.stp
```

### GitLab CI

```yaml
verify-release:
  script:
    - cargo build --release -p zylforge-verify
    - ./target/release/zylforge-verify --key release.pub --certificate cert.json --step part.stp
```

## Pre-Commit Hook

```bash
#!/bin/bash
# Gate: every staged certificate must verify against its STEP file.
KEY="${ZYLFORGE_VERIFY_KEY:?set ZYLFORGE_VERIFY_KEY to the public key file}"
for cert in $(git diff --cached --name-only -- '*.json'); do
  step="${cert%.json}.stp"
  if [ -f "$step" ]; then
    ./target/release/zylforge-verify --key "$KEY" --certificate "$cert" --step "$step" || exit 1
  fi
done
```

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [CLI Reference](/help/commands/palette)
- [Automation Tutorial](/help/tutorials/automation)
