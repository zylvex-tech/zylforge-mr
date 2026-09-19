# Root Directory Cleanup Proposal

**Date:** 2026-09-19 | **Status:** PROPOSED

---

## 1. Current State

Root has 151 entries on disk, ~80 tracked by git. The problem: agent-generated logs, screenshots, and temp files pollute the root.

## 2. Inventory & Actions

### KEEP (tracked source/build/config)

| Entry | Category |
|-------|----------|
| `README.md` | PRODUCT |
| `Cargo.toml`, `Cargo.lock` | PRODUCT |
| `package.json`, `package-lock.json` | PRODUCT |
| `.gitignore`, `.gitattributes`, `.editorconfig` | PRODUCT |
| `.env.example`, `config.toml`, `opencode.json`, `skills-lock.json` | PRODUCT |
| `rustfmt.toml`, `build.gradle.kts`, `gradle.properties` | BUILD |
| `settings.gradle.kts`, `gradlew`, `gradlew.bat`, `gradle/` | BUILD |
| `.cargo/` | BUILD |
| `app/`, `apps/`, `assets/`, `crates/` | PRODUCT |
| `scripts/`, `mcp/`, `tests/`, `testsprite_tests/` | PRODUCT |
| `vendor/`, `ios/`, `usb-demo/` | PRODUCT |
| `.github/` | PRODUCT |
| `docs/` | GOVERNANCE |

### ALREADY GITIGNORED (no action)

Dotfiles/dirs: `.agents/`, `.claude/`, `.cline/`, `.opencode/`, `.workbuddy-ai/`, `.zcode/`, `.mimosa/`, `.deck-render/`, `.dsh-vision-toolkit/`, `.audit/`, `.evidence/`, `.planning/`, `.cert-worktree/`, `.measurement-recon/`, `.recon-worktree/`, `.cert-wt2/`, `.verified-install/`, `.chrome-*-profile/`, `agent/`, `tasks/`, `.win.ps1`

Generated/cached: `target/`, `build/`, `.gradle/`, `.kotlin/`, `.vite/`, `.pytest_cache/`, `.ruff_cache/`, `node_modules/`, `local.properties`

Already-ignored: `media-assets/`, `screenshot.ps1`, `.tmp-*`, `*.pptx`, `build-pitch.js`, `build-university-deck.js`, `*.png`, `dom-audit.html`, `ZYLFORGE_BOOTSTRAP_REPORT.md`, `zylforge_research.md`

### ADD TO .GITIGNORE (stray files not covered)

| Pattern | Files |
|---------|-------|
| `_*.log` | `_bs.log`, `_c.log`, `_wh_cargo.log` |
| `check_*.log` | `check_kernel.log`, `check_step.log`, `check_ws.log` |
| `test_*.log` | `test_kernel.log`, `test_step.log`, `test_step_all.log` |
| `dbg.log` | `dbg.log` |
| `.build-tauri.log` | `.build-tauri.log` |
| `.pw-install.log` | `.pw-install.log` |
| `ui_*.xml` | 14 XML dump files |

## 3. Proposed Steps

```bash
# 1. Extend .gitignore with missing patterns
# 2. Remove accidentally tracked files
git rm --cached _*.log check_*.log test_*.log dbg.log \
  .build-tauri.log .pw-install.log ui_*.xml 2>/dev/null || true
# 3. Commit
git add .gitignore && git commit -m "chore: tighten .gitignore for stray root artifacts"
```

## 4. Target Root

```
README.md, Cargo.toml, Cargo.lock, package.json, package-lock.json
.gitignore, .gitattributes, .editorconfig, .env.example
config.toml, opencode.json, skills-lock.json, rustfmt.toml
build.gradle.kts, gradle.properties, settings.gradle.kts
gradlew, gradlew.bat, gradle/, .cargo/, .github/
app/, apps/, assets/, crates/, scripts/, mcp/
tests/, testsprite_tests/, vendor/, ios/, usb-demo/
docs/
```

**Tracked root entries: ~32** (down from ~80)

## 5. Rules

| Stays in root | Moves to docs/ |
|---------------|----------------|
| README, LICENSE, Cargo.toml, package.json | Audit reports |
| Build configs, .gitignore, .editorconfig | Architecture docs |
| Source dirs (app/, crates/, scripts/) | Status reports |
| CI config (.github/) | Validation plans |
| Tool configs (opencode.json, config.toml) | Governance docs |

**Principle:** Root = source code + build config + tool config. Everything else = `docs/`.

## 6. Summary

| Metric | Before | After |
|--------|--------|-------|
| Tracked at root | ~80 | ~32 |
| Stray artifacts | ~70 | 0 |
| .gitignore lines | 131 | ~140 |
| Nothing deleted | -- | moves only |
