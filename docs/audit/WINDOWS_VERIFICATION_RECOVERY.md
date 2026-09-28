# Windows verification recovery — 2026-09-27

## Vitest

### Reproduction

The historical `npm test` path failed before collection with `spawn EPERM`. Directly invoking the checked-in Vitest ESM entrypoint runs successfully on this host.

### Remediation

`apps/desktop/package.json` now invokes `node ./node_modules/vitest/vitest.mjs` rather than relying on the npm-created Vitest command shim. The thread pool remains single-worker and non-parallel.

### Evidence

- `npm test -- --reporter=verbose src/domain/modelling.test.ts`: 52 passed, 0 failed.
- Direct focused sketch run: 10 passed, 0 failed.

The full suite was started but did not produce a completion total during the available command window; it is UNVERIFIED, not failed.

## UI Automation and installed runtime

### Reproduction

Prior installed-app inspection produced an unnamed automation root with zero descendants. That cannot prove a visible WebView2 surface, and no CAD runtime claim is made from it.

### Remaining blocker

A logged retry reproduced a Cargo build-directory lock: `Blocking waiting for file lock on build directory`. Concurrent Cargo processes were observed, so no process was terminated in the shared protected worktree. Existing 25 September artifacts are not current-worktree evidence. The next recovery step is a logged, single-process Tauri build followed by Windows UI Automation tree materialisation against the exact launched executable.

## Native dialog testing

No native Save As dialog journey has been observed in this wave. It remains UNVERIFIED.
