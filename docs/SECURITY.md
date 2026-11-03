# Security & secret hygiene

This document records ZylForge's secret-handling policy and the tooling that
enforces it. It is the contributor-facing source of truth; product security
boundaries are described in the audit corpus under `docs/audit/`.

## Policy

- **Never commit a secret.** API keys, bearer tokens, signing keys, and
  credentials live in the OS credential store (Windows Credential Manager) or in
  gitignored local files — never in tracked source.
- `.env`, `.env.*`, and `config.toml` are gitignored. `config.toml` is a
  gitignored, untracked local file; it has never been committed (verified
  2026-11-03: `git log --all -- config.toml` is empty).
- The renderer never holds secrets: provider keys pass from the Settings screen
  to the native credential store once and are never read back or displayed.
- Error messages and logs never include the response body wholesale; when a
  provider body is surfaced for diagnosis it is sanitized and key-like tokens
  are redacted (`crates/kernel/src/ai/providers/cloud.rs`).

## Scanning

Run the scanner from the repository root:

```powershell
pwsh -File scripts/secret-scan.ps1           # report (values masked)
pwsh -File scripts/secret-scan.ps1 -Fail     # also exit 1 on a hit (CI gate)
```

It scans the **git-tracked** tree for common key shapes (`sk-…`, `xpl_…`,
`ghp_…`, `AKIA…`, `Bearer …`) and prints `file:line` with the value masked. It
never prints a full candidate. Patterns require a long token run (>= 16 chars)
so short test fixtures like `sk-test` / `sk-typed` are not flagged.

## If a secret is committed

1. Rotate the secret at its issuer immediately (a committed secret is considered
   compromised).
2. Remove it from the file, commit, and — if it reached a shared remote — treat
   history rewrites as out of scope and rely on rotation.
3. Add a regression guard (the scanner's pattern set) so the shape is flagged
   next time.
