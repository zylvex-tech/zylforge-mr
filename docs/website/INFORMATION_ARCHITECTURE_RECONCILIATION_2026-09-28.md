# Information architecture reconciliation — 134 routes

**Status:** `SCAFFOLD` — the reconciliation is complete and measured; two
decisions are `OWNER_INPUT_REQUIRED` and no route was deleted, added or
redirected.
**Date:** 2026-09-28.
**Companion:** `docs/website/ROUTE_LEDGER_2026-09-28.md` — the generated
per-route table (134 rows) that this document reasons over.

---

## 1. Method, and why the ledger is generated

Every figure below is read from the built site — `dist/**/index.html` and
`dist/sitemap.xml` — not from the content modules. The ledger is emitted by
`.zf-work/gen-route-ledger.mjs` from the same data, so it cannot describe a site
that no longer builds. This repository has already been burned by the opposite:
an earlier ledger described 143 routes while the build produced 98, because the
ledger was read from a stale `dist/`.

Columns and what they mean:

- **kind** — `sections` (the generic section renderer), `component` (a bespoke
  component), or `doc article`.
- **inbound** — the number of distinct routes that link to this one, counted
  from every built document, **including navigation and footer**. So `0` means
  no route anywhere links here and the page is reachable only by typing its URL.
- **words** — visible `<main>` text, the same measure `check:depth` uses.
- **exposure** — whether the route appears in the primary navigation, the
  footer, both, or neither.

---

## 2. Census

| Quantity | Count |
| --- | --- |
| Routes | **134** |
| In `sitemap.xml` | 133 |
| In the primary navigation | 14 |
| In the footer | 31 |
| Rendered by the generic section renderer | 85 |
| Rendered by a bespoke component | 49 |
| Documentation articles | 48 |
| **Orphaned (0 inbound links)** | **3** |
| Lowest visible word count | 105 (`/404/`) |
| Lowest non-exempt word count | 2,043 (`/solutions/workshops/`) |

The 2,000-word floor holds: every route outside the three exemptions
(`/404/` and the two owner-maintained product pages, `/products/zylcode/` at 263
words and `/products/zylforge-engineering/` at 581) is at or above 2,043 words.

---

## 3. Findings

### F1 — `/platform/` and `/products/platform/` are two routes for one concept, and both are in the navigation

This is the duplication §6 asks about, and it is real.

| | `/platform/` | `/products/platform/` |
| --- | --- | --- |
| Title | The ZylForge platform: intent, approval, deterministic execution, evidence. | One platform direction, stated honestly. |
| Sections | 10 | 12 |
| Visible words | 3,187 | 2,258 |
| Navigation label | "Platform" (primary bar) | "Platform & MCP" (Products mega-menu) |
| Footer label | "Platform architecture" | — |
| Inbound | 134 | 134 |

Both are substantial, both are honestly written, and a visitor who clicks
"Platform" in the top bar and "Platform & MCP" in the Products menu lands on two
different pages about the same subject. **5,445 words** are published across the
pair.

They are not identical, and that is the difficulty: `/platform/` describes the
architecture direction (intent → approval → deterministic execution →
evidence), while `/products/platform/` describes the productised surface and its
MCP boundary. There is a defensible split — *architecture* versus *product and
integration surface* — but the current labels do not express it, so a visitor
cannot tell which one they want.

**Decision taken: none.** Choosing between merging, re-scoping or re-labelling
changes what the site claims and how the platform is sold. It is recorded here
as `OWNER_INPUT_REQUIRED` with the three options costed in §5. Nothing was
deleted, because §6 says to establish semantic purpose before deleting anything,
and the semantic purpose of each page is a product-positioning question rather
than an IA defect I can resolve from the repository.

**What was fixed:** nothing needed fixing. The pages are not thin, not broken,
not orphaned, and not duplicated in content — only in topic.

### F2 — Two substantial routes are orphaned

| Route | Title | Words | Inbound |
| --- | --- | --- | --- |
| `/accessibility/` | The accessibility approach, and the gaps it has not closed. | 2,836 | **0** |
| `/company/team/` | The roles this work requires, without inventing the people. | 2,459 | **0** |
| `/404/` | (not found) | 105 | **0** — correct |

Verified by `grep -rl 'href="/accessibility/"' dist --include=index.html` → **0
files**, and the same for `/company/team/` → **0 files**. Neither appears in the
navigation, the footer, or any page body. Both are in `sitemap.xml`, so a search
engine will index them; a visitor has no path to them.

`/404/` is correctly orphaned — nothing should link to the not-found page.

`/accessibility/` is the more serious of the two. It is a statement of the
accessibility position, including the gaps, and the site has a
browser-verified accessibility gate (contrast, keyboard operation, reduced
motion, reflow). A page that documents that work being unreachable is a
credibility problem as well as an IA one.

**Decision taken: recorded, not fixed.** Adding a footer link is a one-line
change, but it is a navigation decision that belongs with F1 — the footer is
already 31 links and how it should be organised is the same question. Both
routes are listed in §5.

### F3 — Six routes have very low inbound counts

`/downloads/` (1), `/aeri/apply/`, `/case-studies/`, `/docs/engineering/ai-assistant/`,
`/docs/engineering/materials/`, `/docs/zylcode/agents/` (2 each).

Low inbound is not automatically a defect — a documentation leaf legitimately has
few inbound links, and `/docs/*` routes are reached through the docs tree. But
`/downloads/` at **1** inbound and `/case-studies/` at **2** are commercial and
trust surfaces that a visitor would expect to find. `/downloads/` is a
deliberate page ("Why there is nothing to download, and what would change that")
and its single inbound link makes it effectively unfindable.

**Decision taken: none** — same navigation question as F1 and F2.

### F4 — Sitemap coverage is complete and correct

133 of 134 routes are in `sitemap.xml`. The one omission is `/404/`, which is
correct: it carries `noindex,nofollow` and must not be advertised. No route is
missing, and no route in the sitemap returns a non-200 in local preview.

### F5 — Legacy redirects cannot be enforced by this deployment

`docs/website/LEGACY_REDIRECT_MAP.md` proposes 26 mappings from the legacy
`.html` site (`/about.html` → `/company/`, `/features.html` →
`/products/zylforge-engineering/`, and so on). It is explicitly a proposal, and
it must stay one.

The preview and the published output are a **static directory** served by a
plain file server (`scripts/serve-dist.mjs`, or any static host). Such a server
has no rewrite engine: it cannot map `/about.html` to `/company/`. The only
redirect mechanisms available are host-specific (`_redirects`, `vercel.json`,
nginx, `.htaccess`) and none exists in this repository.

**Decision taken: no redirect was added, and none will be added by this pass.**
Introducing one would create a mapping that silently does nothing — a claim of
behaviour the deployment cannot deliver. The redirect map stays a proposal until
a host with a rewrite engine is chosen, at which point it becomes a deployment
task with a staging test, not a repository change.

### F6 — `/products/zylcode/` is the thinnest non-404 route

263 visible words. It is one of the two owner-maintained product pages, so it is
exempt from the depth floor by the owner's 2026-09-25 decision. It is recorded
here so the exemption is visible rather than assumed: **the exemption is the
reason it is thin, not a reason to leave it thin.**

### F7 — A stale 98-route build tree is untracked and not ignored

`apps/web/dist-build-continuation-20260924/` holds **98** built HTML files
(26 MB) from an earlier pass, whose route count does not match the current 134.
It is the tree that produced the "143 versus 98" confusion recorded in
`.workbuddy-ai/memory/MEMORY.md` — an audit that reads it describes a site that
no longer exists.

It is not reachable and not a route. What makes it worth recording is its git
state: `git check-ignore` reports **NOT ignored**, and `git status` shows it as
`??` untracked. A `git add .` would therefore commit 26 MB of dead build output
into the repository, and it would then be indistinguishable from a real
artefact.

Flagged for deletion and for a gitignore rule. **Not deleted** — removing build
output outside `dist/` was not in this pass's scope, and it is not mine to
remove without saying so.

---

## 4. What this pass changed

**No route was added, removed, renamed or redirected.** The reconciliation is
read-only against the route set. Two generated artefacts were created so the
reconciliation can be repeated rather than re-argued:

- `docs/website/ROUTE_LEDGER_2026-09-28.md` — 134 rows, generated.
- `.zf-work/route-inventory.mjs` + `gen-route-ledger.mjs` — the extractor.

---

## 5. Owner decisions required

| # | Decision | Options | Consequence of leaving it |
| --- | --- | --- | --- |
| D1 | `/platform/` vs `/products/platform/` | (a) merge into one route and redirect the other — **not enforceable on a static host, so this means removing one route and keeping its content in the survivor**; (b) keep both and re-label so the split is legible (e.g. "Platform architecture" vs "Platform & MCP"); (c) keep as-is and accept that two nav entries reach the same subject | A visitor cannot tell the two apart from the labels; 5,445 words compete for the same intent |
| D2 | `/accessibility/` reachability | (a) add a footer link; (b) link from `/trust/` and `/limitations/`; (c) leave orphaned | A published statement of the accessibility position is unreachable from the site |
| D3 | `/company/team/` reachability | (a) add a footer link; (b) link from `/company/`; (c) leave orphaned | A published page about how the work is staffed is unreachable |
| D4 | `/downloads/` reachability (1 inbound) | (a) link from `/products/zylforge-engineering/` and `/releases/`; (b) leave | Effectively unfindable |
| D5 | Host with a rewrite engine for the 26 legacy redirects | (a) choose a host and convert `LEGACY_REDIRECT_MAP.md` into deployment config; (b) abandon the legacy redirects and rely on the sitemap | The proposal stays unenforceable indefinitely |
| D6 | Delete `apps/web/dist-build-continuation-20260924/` and add a gitignore rule | yes / no | 26 MB of stale 98-route build output that `git add .` would commit |

D1 is the only one that changes what the site says. D2–D4 are navigation edits
that follow from it.
