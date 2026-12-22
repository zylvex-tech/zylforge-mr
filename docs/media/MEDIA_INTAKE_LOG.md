# ZylForge media intake log

## Intake policy

No asset is placed from this log directly. A returned file must be reviewed
individually, recorded in `apps/web/src/content/media-manifest.ts`, and then
referenced by a named route. Generated files are CONCEPT/editorial media;
real-product files need the runtime intake fields and a separate approval.

| Asset | Destination | Class | Intake state | Required before placement |
|---|---|---|---|---|
| `home-hero-forge-to-reality-v1.webp` | `public/media/generated/home/` | CONCEPT | awaited | WebP dimensions, rights confirmation, alt/caption, manifest record. |
| `job-pack-process-loop-v1.mp4` | `public/media/video/` | CONCEPT | awaited | MP4, poster, mobile fallback, duration, mute/no-autoplay validation, manifest record. |
| `learn-academy-intro-v1.mp4` | `public/media/video/` | CONCEPT | awaited | MP4, poster, mobile fallback, duration, pause/reduced-motion check, manifest record. |
| `gallery-registry-cover-v1.webp` | `public/media/generated/gallery/` | CONCEPT | awaited | WebP dimensions, alt/caption, manifest record. |
| `docs-engineering-knowledge-v1.webp` | `public/media/generated/docs/` | CONCEPT | awaited | WebP dimensions, alt/caption, manifest record. |
| `resources-document-workbench-v1.webp` | `public/media/generated/docs/` | CONCEPT | awaited | WebP dimensions, alt/caption, manifest record. |
| `engineering-runtime-*.png` | `public/media/real-product/` | REAL_PRODUCT_CAPTURE | blocked | Original full frame, build/version, Windows platform, date/time, journey, hash, defect-free individual approval. |
| `zylcode-runtime-*.png` | `public/media/real-product/` | REAL_PRODUCT_CAPTURE | blocked | Original full frame, build/version, platform, date/time, journey, hash and individual approval. |

The supplied unsigned Windows v0.1.0 screenshots remain internal and blocked;
see `docs/website/evidence/ZYLFORGE_INSTALLED_APP_REVIEW_2026-09-24.md`.
