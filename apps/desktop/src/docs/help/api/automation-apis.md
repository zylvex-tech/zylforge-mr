# Automation APIs

This document covers automation APIs: CLI commands, scripting interfaces, and CI/CD
integration.

## CLI Commands

### zylforge-verify

Validates geometry against constraints:

```bash
zylforge-verify --document part.zfdoc --constraints constraints.toml --output report.json
```

Exit codes:

- `0`: All constraints passed.
- `1`: One or more constraints failed.
- `2`: Verification error.

### zylforge export

Exports geometry:

```bash
zylforge export --document part.zfdoc --format step --output part.stp
```

### zylforge model

Model operations:

```bash
# Create a box
zylforge model create-box --width 100 --height 50 --depth 25

# Validate
zylforge model validate --constraints watertight,volume_min=1000

# Get topology digest
zylforge model topology-digest
```

## Scripting

### Python

```python
import subprocess

result = subprocess.run(
    ["zylforge-verify", "--document", "part.zfdoc", "--constraints", "constraints.toml"],
    capture_output=True,
    text=True,
)

if result.returncode == 0:
    print("Validation passed")
else:
    print(f"Validation failed: {result.stderr}")
```

### Bash

```bash
#!/bin/bash
zylforge-verify --document part.zfdoc --constraints constraints.toml
if [ $? -eq 0 ]; then
    echo "Validation passed"
    zylforge export --document part.zfdoc --format step --output part.stp
else
    echo "Validation failed"
    exit 1
fi
```

## CI/CD Integration

### GitHub Actions

```yaml
- name: Validate
  run: zylforge-verify --document part.zfdoc --constraints constraints.toml
```

### GitLab CI

```yaml
validate:
  script:
    - zylforge-verify --document part.zfdoc --constraints constraints.toml
```

## Pre-Commit Hook

```bash
#!/bin/bash
for zfdoc in $(find . -name "*.zfdoc"); do
  zylforge-verify --document "$zfdoc" --constraints constraints.toml || exit 1
done
```

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [CLI Reference](/help/commands/palette)
- [Automation Tutorial](/help/tutorials/automation)

## Media Placeholders

- `automation-cli.png` — CLI commands
- `automation-scripting.png` — Scripting examples
- `automation-cicd.png` — CI/CD integration
