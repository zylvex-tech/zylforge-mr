# ZylForge Design System Specification

Status: subordinate UI/design governance — Phase 34, 2026-09-16.

## Authority

[BRAND.md](../brand/BRAND.md) is the sole canonical brand authority. This document applies its identity and state semantics to future UI design.

The 2026-08-16 specification's exact colors, typography metrics, dimensions, and compliance wording are superseded as active rules. Prior content remains in Git history. No runtime implementation changes accompany this revision.

## Requirements

- Use reusable semantic roles rather than duplicated literal values.
- Distinguish brand identity, interaction, feedback, engineering evidence, and capability availability.
- Preserve readable engineering data, numeric precision, units, symbols, and context.
- Design keyboard access, focus, screen-reader names, non-color status cues, text scaling, and reduced motion. These are requirements, not conformance claims.
- Specify default, hover, focus, active, disabled, loading, empty, error, and unavailable states where applicable. No visual treatment may imply unavailable operations succeeded.
- Keep themes independent of engineering lifecycle and approval state.
- Inherit workspace, entitlement, ZylMind, and Learn/Academy terminology from BRAND.md.

## Implementation references

[Desktop tokens](../../apps/desktop/src/domain/theme.ts), [desktop styles](../../apps/desktop/src/styles.css), and [web tokens](../../apps/web/src/styles/tokens.css) describe current implementation. Their values and differing vocabularies are audit inputs, not validated brand decisions. Theme tests do not establish brand accessibility.

## Penpot handoff

Use [proposed tokens](../brand/tokens/brand.tokens.proposed.json) as semantic planning inputs. Required gate outputs: reviewed artwork, font/embedding decisions, role/state contrast evidence, component behavior review, representative platform rendering, restrained document examples, and token-to-implementation mapping.

No Penpot file, component library, runtime migration, or accessibility certification is delivered by Phase 34.
