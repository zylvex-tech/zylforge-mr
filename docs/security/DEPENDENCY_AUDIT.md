# Dependency Audit Record

Gate: `node scripts/audit_gate.mjs --cargo|--npm` in CI
(`ci.yml` frontend job for npm, `build-windows.yml` for cargo).
Allowlist: [`dependency-audit-allowlist.json`](dependency-audit-allowlist.json) -
an entry exists ONLY for a finding whose fix is a breaking major upgrade that
needs owner approval. Everything else fails the gate.

## Baseline at Phase 0 (2026-12-15)

| Ecosystem | Findings at start | Fixed within semver | Remaining (allowlisted) |
|---|---:|---:|---:|
| Rust (`cargo audit`) | 24 | 16 | 8 |
| npm (`npm audit`, prod deps) | 2 high (react-router) + 5 dev (undici) | 5 dev | 4 advisories on react-router |

### Fixed by this phase (lockfile only, no manifest change)
`cookie 0.18.2->0.18.4`, `quinn-proto 0.11.17->0.11.19`,
`quinn-udp 0.5.15->0.5.16`, `rustls 0.23.43->0.23.49`,
`rustls-webpki 0.103.15->0.103.17`, `serde_json 1.0.151->1.0.157`,
`webpki-root-certs 1.0.9->1.0.12`; npm: the `undici` dev-tree advisories.

## Accepted findings (owner decision required to close)

| Follow-up | Ecosystem | Advisory | Blocker |
|---|---|---|---|
| DEP-001 | Rust | RUSTSEC-2026-0346, -0349, -0098, -0099, -0104, -0382, -0381 | `rustls 0.21.12` / `rustls-webpki 0.101.7` / `webpki-roots 0.25.4` are pulled by `reqwest 0.11` + `hyper-rustls 0.24` (kernel `cloud-http` only). Fix = `reqwest 0.12` (major). |
| DEP-002 | npm | GHSA-wrjc-x8rr-h8h6, GHSA-337j-9hxr-rhxg, GHSA-7m2v-44vx-v55w, GHSA-x8j4-g9rr-8j87 | `react-router` 6.x; fix = `react-router-dom` 7 (breaking major across routing APIs and 155 test files). |
| DEP-003 | Rust | RUSTSEC-2026-0592 | `url 2.5.8` is held by an exact transitive pin; `cargo update -p url` locks 0 packages. Locate the pin, then update. |

None of these is silently waived: each is named here, in the allowlist, and in
the Phase 0 report. The owner decides when to approve the major upgrades.
