# Test-gate hardening — audit and mutation proofs

**Status:** `SCAFFOLD` — the audit is complete, every new assertion was proven to
bite, and no intentional breakage remains in the tree.
**Date:** 2026-09-28.
**Scope:** §11 of the 2026-09-28 brief — "apply the `id="zylcode"` lesson across
custom verification scripts".

---

## 1. The lesson being applied

A gate that reports `PASS` without having asked is worse than no gate, because
it converts an unknown into a false assurance. Two instances of this were found
in this repository, both by accident:

1. **The `id="zylcode"` collision.** A check asserted the literal token
   `id="zylcode"` was present in `src`. `HomeRC2.tsx` contains
   `<h2 id="zylcode">`, so the assertion was satisfied by a heading and passed
   while the motion clip it was meant to guard was rendering nowhere.
2. **The `git check-ignore` swallow.** `check-media.mjs` shelled out to git and
   caught a non-zero exit into an empty string. Node cannot spawn a child
   process in this sandbox (`spawnSync git EBUSY`), so the helper returned `""`
   for every call and the gate reported *"none is git-ignored"* without ever
   having asked. Appending a rule that ignored a published asset changed
   nothing.

The audit below looks for the same three shapes everywhere: **substring-only
checks**, **token collisions**, and **assertions that iterate a collection that
can legitimately be empty**.

---

## 2. Findings

### F1 — `check-media.mjs`: a vacuous pass that reported the opposite of the truth

The most serious finding. Detailed in §3.1. Fixed by computing the ignore
decision in-process from the rule text, asserting that the parsed published-set
size is plausible before using it, and reporting `NOT RUN` — never `PASS` —
when the git cross-check cannot execute.

### F2 — `verify-docs.mjs`: the clip-placement check was vacuous

The first version asserted the literal `id="zylcode"`. Deleting the gallery
placement still passed, because `HomeRC2.tsx` has `<h2 id="zylcode">`.
Rewritten to parse the three real placement routes structurally
(`<InlineMotion id="…">` in `src`, the `PAGE_MOTION` entries in `App.tsx`, and
the `AMBIENT_DARK`/`AMBIENT_LIGHT` references). Proven to bite — see §3.2.

### F3 — `verify-depth.mjs`: both tests could pass on an empty sitemap

`routes` is derived from `dist/sitemap.xml`. Both tests iterate it, and neither
asserted it was non-empty. A truncated or missing sitemap would have left
`routes = ["/404/"]`, the word-count test with one exempt route to check, and the
next-action test with one route. Both would have passed.

Fixed with a `MIN_ROUTES = 120` floor. Set well below the current 134 so that
adding or retiring a route never trips it, but losing the sitemap does.

### F4 — `verify-media-routes.mjs`: existence without reference

The whole file was one `existsSync` on a packaged image. An asset can be copied
into `dist` and referenced by nothing — dead weight a visitor still downloads.
That is the same class of defect as a registered motion clip with no call site,
which is what §11 was written about.

Fixed: it now asserts both that the asset is packaged **and** that at least one
built page references it, with a `> 100 built pages` guard so the reference
search cannot be vacuous.

### F5 — `verify-static.mjs`: the home-page `<h1>` exemption skipped the home page

Already fixed earlier in this pass and recorded here for completeness. The
payload/`<h1>` agreement test had `if (p !== "/")`, which skipped the home page
entirely — so its `<h1>` and its payload title could describe two different
things with every gate green. The home page is now checked more weakly but not
vacuously: the payload title must begin with the rendered `<h1>`'s leading
sentence, and that sentence must be longer than 10 characters.

### F6 — `verify-docs.mjs`: `register.includes(asset.path)`

A substring check against a register document. It could in principle be
satisfied by a longer path containing the recorded one. Judged **acceptable and
left alone**: it is paired with a full `sha256` substring check, and a 64-hex
collision inside the same document is not a realistic failure mode. Recorded
rather than changed, because changing it would be churn.

### F7 — Guards that were already present and correct

Not everything needed fixing. These already refuse to pass on an empty input and
were left as they were:

- `verify-docs.mjs`: `claims.length === 28` (exact), `continuationClaims.length > 0`,
  `distinctMatrixRoutes.size >= 80`, `registered.length > 0`.
- `verify-static.mjs`: `eager.length > 0` on the entry script.
- `verify-depth.mjs`: `assert.ok(existsSync(file))` per route.

---

## 3. Mutation proofs

Each new or repaired assertion was broken, confirmed to fail, restored, and
confirmed to pass. **No intentional breakage remains in the tree.**

### 3.1 `check-media.mjs` — the ignored-asset assertion

| # | Mutation | Result |
| --- | --- | --- |
| 1 | Append `apps/web/public/media/hero/engineering-pair-review.webp` to `.gitignore` | **FAIL** — `../../.gitignore:153 adds an ignore rule that can reach published media but is not in the reviewed set` |
| 2 | Add `apps/web/public/media/**/*.webp` to `.gitignore` **and** to `MEDIA_RULES` | **FAIL** — `published media is git-ignored…` listing 31 published assets |
| 3 | Delete `!apps/web/public/media/brand/*.png` | **FAIL** — `../../.gitignore no longer contains the reviewed rule` |
| — | Restore | **PASS** |

Proof 1 is the original mutation that exposed the vacuous pass: it previously
**succeeded**. Proof 2 is the one that matters most — it shows the ignore
evaluator itself bites, not merely the completeness guard around it.

### 3.2 `verify-docs.mjs` — the clip-placement assertion

| Mutation | Result |
| --- | --- |
| Delete the `<InlineMotion id="zylcode" />` placement from the gallery | **FAIL** — `registered motion clips with no call site anywhere in src: zylcode` |
| Restore | **PASS** |

### 3.3 `verify-static.mjs` — the search-surface byte budget

| Mutation | Result |
| --- | --- |
| Re-add `import { pages } from "../content/pages"` to `Discovery.tsx` and reference it | **FAIL** — `Discovery-*.js eagerly loads 2266.0 kB, over the 400 kB budget — the content corpus has re-entered a search route` |
| Restore | **PASS** |

The 2,266.0 kB in the failure message is the independently measured "before"
figure from the performance pass, which is a useful cross-check: the assertion
and the measurement agree.

### 3.4 `verify-depth.mjs` — the route-count floor

| Mutation | Result |
| --- | --- |
| Replace `dist/sitemap.xml` with an empty `<urlset>` | **FAIL** — `only 1 routes were read from dist/sitemap.xml — expected at least 120. Every assertion below would be vacuous on a truncated sitemap.` |
| Restore | **PASS** |

### 3.5 `verify-media-routes.mjs` — the reference assertion

| Mutation | Result |
| --- | --- |
| Strip the asset path from all four built pages that reference it | **FAIL** — `media/generated/job-pack-hero-editorial-v2.webp is packaged but no built page references it` |
| Restore | **PASS** |

**A note on how these proofs ran.** In this environment some commands execute in
a filesystem overlay. Proof 3.5 was applied and observed inside that overlay: the
gate failed with the expected message, and the subsequent unsandboxed restore
found the real files untouched (`restored 0 files`, asset still referenced in 4
pages, `MUTATED-AWAY` present in 0 files). The proof is valid — the assertion
was observed failing under the mutation — but the mutation never reached the
real tree, which is the desired outcome. Verified afterwards by grep, not by
trusting the restore's own report.

---

## 4. A measurement mistake worth recording

While hunting for vacuous checks, an early version of the chunk-closure analysis
followed every `"./x.js"` reference in a built chunk. That includes dynamic
`import()`, which made the graph fully connected and every route appear to cost
2,360 kB. The fix was to separate static `from"./x.js"` edges from dynamic
`import("./x.js")` edges — and then to confirm the result in a browser rather
than trusting the graph at all.

The lesson generalises: a structural analysis that looks plausible is not
evidence until something independent agrees with it.

---

## 5. Result

| Gate | Before this pass | After |
| --- | --- | --- |
| `test:static` | 10 tests | **12 tests** (2 added) |
| `check:media` | 1 assertion, one of them vacuous | 4 assertions, all proven |
| `check:depth` | 2 tests, both vacuously satisfiable | 2 tests + a route-count floor |
| `check:docs` | clip-placement check vacuous | structural, proven |
| Mutation proofs recorded | 1 | **5** |

No intentional breakage remains. Every mutation above was restored and the gate
re-run green.
