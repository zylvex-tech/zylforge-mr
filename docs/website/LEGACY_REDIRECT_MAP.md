# ZylForge Legacy URL Migration & Redirect Map

**Source Reference:** `https://www.zylforge.com/sitemap.xml` (Discovered 2026-09-14, reconciled 2026-09-17)  
**Total Discovered Routes:** 26  
**Hosting Target:** cPanel LiteSpeed/Apache on `zylforge.com` (`102.203.116.3`)  
**Principle:** Do NOT redirect every retired page to the homepage. Map each legacy URL to its substantive replacement, evidence-based equivalent, or an explicit retirement disclosure.

---

## 1. Master Route Migration Map

| # | Legacy Public Path | HTTP Status on Live Site | Proposed New Canonical Destination | Migration Rationale & Content Policy |
|---|---|---|---|---|
| 1 | `/index.html` | 200 | `/` | Main production homepage. Canonical URL with trailing slash. |
| 2 | `/about.html` | 200 | `/company/` | Company story, mission, engineering principles, and Nigerian founding roots. |
| 3 | `/pricing.html` | 200 | `/request-quote/` | Replaced legacy speculative SaaS prices with honest Commercial Tiers roadmap and Quote Intake. |
| 4 | `/why-zylforge.html` | 200 | `/products/zylforge-engineering/` | Replaced generic pitch with authentic OCCT 8.0.0 CAD/CAM/FEA workflow. |
| 5 | `/features.html` | 200 | `/products/zylforge-engineering/` | Technical capability directory for the 26 verified parametric operations. |
| 6 | `/features/fea-stress-engine.html` | 200 | `/evidence/` | Documents the linear static sparse CG solver, Tet10 mesh, and analytical benchmarks. |
| 7 | `/features/materials-library.html` | 200 | `/products/zylforge-engineering/` | 68 curated materials with ASTM designations and physical properties. |
| 8 | `/features/assembly-engine.html` | 200 | `/limitations/` | Explicit disclosure: assembly constraints are in development; kinematic solver limitations explained. |
| 9 | `/features/nesting-optimizer.html` | 200 | `/services/bom-cut-list/` | Redirects to human-delivered BOM & cut list optimization service. |
| 10 | `/features/gcode-postprocessor.html` | 200 | `/products/zylforge-engineering/` | Details the 7 CAM strategies and ISO G-code generation capabilities. |
| 11 | `/features/merkle-release.html` | 200 | `/trust/` | Clarifies Ed25519 cryptographic release signing vs statutory engineering stamps. |
| 12 | `/standards.html` | 200 | `/trust/` | Engineering standards referenced (ASTM, ISO drafting) with disclaimer of non-certification. |
| 13 | `/standards/iso-3834-wps.html` | 200 | `/services/fabrication-job-pack/` | Quality welding fabrication specifications supported via human engineering service. |
| 14 | `/standards/api-6a-hydrotest.html` | 200 | `/limitations/` | Explains high-pressure hydrotest simulation boundary and physical testing requirement. |
| 15 | `/connectors.html` | 200 | `/developers/` | Replaced simulated CAD connectors with real local daemon APIs, IPC, and MCP tools. |
| 16 | `/connectors/solidworks-inventor.html` | 200 | `/developers/` | Standard STEP AP214 / STL interoperability specifications. |
| 17 | `/connectors/api-docs.html` | 200 | `/developers/` | Local loopback daemon and command schema documentation. |
| 18 | `/gallery.html` | 200 | `/evidence/` | Real application captures, verified test models, and fabrication deliverables. |
| 19 | `/blog.html` | 200 | `/company/` | Technical philosophy and engineering updates. |
| 20 | `/faq.html` | 200 | `/contact/` | Frequently asked questions regarding local-first architecture and services. |
| 21 | `/academy.html` | 200 | `/products/zylforge-learn/` | Learning platform overview, Android mobile app, and in-development iOS curriculum. |
| 22 | `/contact.html` | 200 | `/contact/` | Operational contact routing (`hello@`, `services@`, `support@zylforge.com`). |
| 23 | `/security.html` | 200 | `/trust/` | Air-gapped boundary, data sovereignty, PBKDF2 local keys, zero cloud exposure. |
| 24 | `/privacy-policy.html` | 200 | `/legal/privacy/` | Legally reviewed Privacy Policy adhering to zero telemetry by default. |
| 25 | `/terms-of-service.html` | 200 | `/legal/terms/` | Commercial terms for software use and fabrication consulting services. |
| 26 | `/zylforge_web_app.html` | 200 | `/products/zylforge-engineering/` | Retired legacy fake browser sandbox; directs users to native desktop pre-alpha access. |

---

## 2. Server Infrastructure & Integration Dependencies

### 2.1 Preserving `send_mail.php`
- **Location:** On live cPanel server at `public_html/send_mail.php`.
- **Function:** Handles legacy contact form submissions.
- **Rule:** Deployments to `public_html` must NOT delete or overwrite `send_mail.php`.

### 2.2 Apache `.htaccess` Configuration for cPanel
To ensure both clean URLs (`/products/zylcode/`) and legacy 301 redirects function smoothly on LiteSpeed/Apache, the following `.htaccess` rules should accompany static files:

```apache
# ZylForge Canonical Redirects & cPanel Clean URLs
RewriteEngine On
RewriteBase /

# Force HTTPS and www
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} ^zylforge\.com$ [NC]
RewriteRule ^(.*)$ https://www.zylforge.com/$1 [L,R=301]

# Legacy 301 Redirects
RewriteRule ^index\.html$ / [R=301,L]
RewriteRule ^about\.html$ /company/ [R=301,L]
RewriteRule ^pricing\.html$ /request-quote/ [R=301,L]
RewriteRule ^why-zylforge\.html$ /products/zylforge-engineering/ [R=301,L]
RewriteRule ^features\.html$ /products/zylforge-engineering/ [R=301,L]
RewriteRule ^features/fea-stress-engine\.html$ /evidence/ [R=301,L]
RewriteRule ^features/materials-library\.html$ /products/zylforge-engineering/ [R=301,L]
RewriteRule ^features/assembly-engine\.html$ /limitations/ [R=301,L]
RewriteRule ^features/nesting-optimizer\.html$ /services/bom-cut-list/ [R=301,L]
RewriteRule ^features/gcode-postprocessor\.html$ /products/zylforge-engineering/ [R=301,L]
RewriteRule ^features/merkle-release\.html$ /trust/ [R=301,L]
RewriteRule ^standards\.html$ /trust/ [R=301,L]
RewriteRule ^standards/iso-3834-wps\.html$ /services/fabrication-job-pack/ [R=301,L]
RewriteRule ^standards/api-6a-hydrotest\.html$ /limitations/ [R=301,L]
RewriteRule ^connectors\.html$ /developers/ [R=301,L]
RewriteRule ^connectors/solidworks-inventor\.html$ /developers/ [R=301,L]
RewriteRule ^connectors/api-docs\.html$ /developers/ [R=301,L]
RewriteRule ^gallery\.html$ /evidence/ [R=301,L]
RewriteRule ^blog\.html$ /company/ [R=301,L]
RewriteRule ^faq\.html$ /contact/ [R=301,L]
RewriteRule ^academy\.html$ /products/zylforge-learn/ [R=301,L]
RewriteRule ^contact\.html$ /contact/ [R=301,L]
RewriteRule ^security\.html$ /trust/ [R=301,L]
RewriteRule ^privacy-policy\.html$ /legal/privacy/ [R=301,L]
RewriteRule ^terms-of-service\.html$ /legal/terms/ [R=301,L]
RewriteRule ^zylforge_web_app\.html$ /products/zylforge-engineering/ [R=301,L]

# Custom 404
ErrorDocument 404 /404/index.html
```
