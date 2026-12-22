# Legacy redirect map — proposal, not deployed

Reviewed 2026-09-17. The public [sitemap](https://www.zylforge.com/sitemap.xml) was retrieved with a read-only GET and contains the following 26 HTTP URLs. The table lists their paths. This audit did not request all 26 pages and does not claim all return HTTP 200. The historical September 14 report records an earlier all-route check; its artifacts are not present in this worktree.

This revision corrects inherited claims that redirects, new pages, legal review and service operation had already been implemented. Destination paths are proposals. Activate only after substantive target content and staging redirect tests exist. No redirect rules, hosting files, DNS or PHP files were changed.

| Legacy path | Proposed destination | Acceptance condition |
|---|---|---|
| `/index.html` | `/` | Home |
| `/about.html` | `/company/` | Company overview |
| `/pricing.html` | `/request-quote/` | Quote request with no inherited prices |
| `/why-zylforge.html` | `/products/zylforge-engineering/` | Product purpose and status |
| `/security.html` | `/trust/` | Scoped trust and data boundaries |
| `/privacy-policy.html` | `/legal/privacy/` | Policy requires operational review |
| `/terms-of-service.html` | `/legal/terms/` | Terms require operational review |
| `/features.html` | `/products/zylforge-engineering/` | Evidence-linked product scope |
| `/features/fea-stress-engine.html` | `/limitations/` | Analysis scope and unverified claims |
| `/features/materials-library.html` | `/products/zylforge-engineering/` | Materials scope, no inherited counts |
| `/features/assembly-engine.html` | `/limitations/` | Assembly scope and known limits |
| `/features/nesting-optimizer.html` | `/limitations/` | Do not imply human service equals software nesting |
| `/features/gcode-postprocessor.html` | `/limitations/` | Machine/postprocessor limitations |
| `/features/merkle-release.html` | `/trust/` | Integrity is not engineering certification |
| `/standards.html` | `/trust/` | Standards references versus verified compliance |
| `/standards/iso-3834-wps.html` | `/limitations/` | No inherited welding qualification guarantee |
| `/standards/api-6a-hydrotest.html` | `/limitations/` | No inherited hydrotest compliance claim |
| `/connectors.html` | `/developers/` | Integration boundaries with evidence |
| `/connectors/solidworks-inventor.html` | `/developers/` | Compatibility limitations, not universal connectors |
| `/connectors/api-docs.html` | `/developers/` | Version-specific developer reference |
| `/gallery.html` | `/evidence/` | Only reviewed captures/artifacts |
| `/blog.html` | Pending article inventory | Inventory articles before selecting equivalent destination; do not blanket-redirect to company/home |
| `/faq.html` | `/contact/` | Destination must contain substantive answers before redirect activation |
| `/academy.html` | `/products/zylforge-learn/` | Explain Learn/Academy relationship; no hosted-account implication |
| `/contact.html` | `/contact/` | Preserve PHP dependency and verify new form contract |
| `/zylforge_web_app.html` | `/limitations/` | Destination must explicitly explain legacy demo retirement; no project migration claim |

## Deployment boundaries

- Preserve awareness of both HTTPS apex and www. Proposed canonical host is HTTPS www, consistent with the legacy sitemap hostname; verify server behavior at a separately authorized deployment gate.
- Do not redirect retired or unrelated pages indiscriminately to home. Retired demo and standards pages need explicit explanations on their destinations.
- Directory index HTML can be served statically, but correct 404 HTTP status, DirectoryIndex, redirect chains, caching and PHP coexistence require host/staging verification. No unconditional cPanel/SEO guarantee is made.
- Before activating redirects, verify each target resolves, is semantically relevant, has canonical metadata, and introduces no loops/chains. Inventory non-sitemap legacy links as well.

## Contact dependency

The public [contact page](https://www.zylforge.com/contact.html) loads [app.js](https://www.zylforge.com/app.js). Its client posts JSON to relative `send_mail.php`, resolving to `https://www.zylforge.com/send_mail.php` from that page. Fields: name, email, company, inquiry_type, message. The client expects HTTP success and JSON status PASS plus message/ticket_id.

The physical server document root and PHP implementation have not been inspected. Server validation, rate limits/spam controls, recipient routing, storage, retention and delivery remain **Not yet verified**. No messages were sent. A new nested route must not accidentally resolve the relative endpoint under /contact/. Preserve input on all failure states; render response text safely; only show acceptance when confirmed by the reviewed server contract. Do not confuse acceptance with verified delivery.

The public email addresses specified by the owner are intended routing destinations; mailbox operation has not been tested. No credentials or infrastructure access are required for the present audit.

## Local implementation disposition — 2026-09-18

All proposed new destination routes now have static HTML, but no legacy redirect rules are activated. The `/blog.html` inventory is still pending. Legal targets remain review drafts. The legacy PHP backend, its abuse controls and mail delivery have not been verified, so `/contact.html` must not be replaced automatically. The local enquiry UI prepares drafts and has no configured network endpoint. Native server 404 and redirect behavior on cPanel remain a separate deployment gate. The local Vite preview supplies HTTP 404 for unknown routes only for review.

## Fabrication journey mapping — proposed 2026-09-28

The 2026-09-28 update added a `/fabrication/` journey. The proposal below maps the brief's
`/fabrication/` child routes onto the pages that already implement them, rather than creating a
second page for the same subject. **Nothing in this table is deployed.** No redirect rule, hosting
file, DNS record or server configuration was changed, and this repository's build contains no
redirect mechanism — redirects are a host-level concern and would require a separately authorised
deployment gate.

| Proposed path | Implemented as | Reason |
|---|---|---|
| `/fabrication/` | `/fabrication/` — **built** | The journey hub: the eight stages, the document families and the service boundaries. |
| `/fabrication/job-packs/` | `/services/fabrication-job-pack/` | Already exists with its own builder and guidance. A second page would duplicate the subject and create two canonical URLs. |
| `/fabrication/drawings/` | `/services/engineering-documentation/` | Already covers drawings, reports and the revision register. |
| `/fabrication/bom-cut-lists/` | `/services/bom-cut-list/` | Already exists. |
| `/fabrication/material-estimation/` | `/fabrication/material-estimation/` — **built** | No equivalent existed. Added with real content. |
| `/fabrication/qa-documentation/` | `/fabrication/qa-documentation/` — **built** | No equivalent existed. Added with real content. |
| `/fabrication/enquiry/` | `/request-job-pack/` | The enquiry form already exists and is linked as the primary call to action from `/fabrication/`. |

Acceptance condition for any future redirect activation: the target must be live, return the correct
status, and be verified on the deployed host. Until then these remain proposals.
