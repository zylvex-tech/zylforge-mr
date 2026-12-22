# Local browser review — 2026-09-24

**Build served:** `apps/web/dist-review-20260924/` on `127.0.0.1:4174`.

## Routes inspected in a live browser

The following routes were checked at **1440 × 900** and **390 × 844**:

- `/`
- `/services/fabrication-job-pack/`
- `/request-job-pack/`
- `/products/zylforge-engineering/`
- `/products/zylcode/`
- `/gallery/`
- `/faq/`
- `/docs/`
- `/contact/`
- `/company/zylvex-technologies/`

For each route the live page exposed an H1, had no horizontal overflow, no
eager-image loading failure, and no rendered internal audit terms. The console
was clean (zero warnings and errors).

Specific confirmation:

- The ZylCode page exposes **ZylCode logo** as its image alternative text;
  the wordmark has no caption or internal-provenance badge.
- The Zylvex parent-company page exposes **Zylvex logo**.
- Gallery, FAQ and documentation routes loaded their interactive controls.
- Gallery category filtering selected the Engineering category successfully.
- The first FAQ disclosure opened successfully.
- Documentation search accepted `privacy` and returned visible matching links.
- Job Pack and quote-builder routes render local-draft controls and do not send
  form data to a server.

Lazy editorial images outside the initial viewport are intentionally not
counted as failed eager images. Their packaged references are covered by the
static asset verification.
