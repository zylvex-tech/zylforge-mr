# RC2 route and redirect proposal

Retain all current routes. Add blueprint routes with unique canonical metadata; /privacy/ is an accessible alias linking to /legal/privacy/. Add local /docs/ family for documentation. /early-access/ and /institution/ are not used in primary navigation; use /releases/ and /learn/institutions/.

The existing LEGACY_REDIRECT_MAP.md remains the migration inventory. Revise proposed /gallery.html destination to /gallery/ and /faq.html to /faq/. Other targets require semantic review. /blog.html remains deferred pending article inventory. No host redirect activated, no homepage blanket redirect, no legacy PHP replacement. Emit a machine-readable proposal for staging, verify target existence and no chains/loops. Unknown preview URLs retain a real HTTP 404.
