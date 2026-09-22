import re,json
from pathlib import Path
root=Path(__file__).resolve().parents[3];d=root/'docs/website';web=root/'apps/web'
blue=(d/'rc2/BLUEPRINT.md').read_text(encoding='utf-8')
scope=blue.split('## 5. Complete ZylForge route architecture')[1].split('## 6.')[0]
required=list(dict.fromkeys(re.findall(r'`(/[^`\s]*)`',scope)))
current=[]
for f in ['pages.ts','products.ts','information.ts']:
 current+=re.findall(r'path: "([^"]+)"',(web/'src/content'/f).read_text())
def owner(p):
 if '/zylcode' in p:return 'ZylCode'
 if p.startswith('/learn') or 'zylforge-learn' in p:return 'Learn'
 if p.startswith('/services') or p in ['/request-quote/','/request-job-pack/']:return 'Services'
 if p.startswith('/aeri'):return 'Zylvex / AERI'
 if 'zylforge-engineering' in p:return 'Engineering'
 return 'Shared website'
def title(p):
 special={'/':'Build software. Engineer the physical world.','/aeri/':'AERI — a Zylvex initiative','/products/':'Explore the ZylForge family','/resources/':'Find your next reference','/learn/':'Engineering starts with understanding','/products/compare/':'Choose the right starting point','/request-job-pack/':'Shape your fabrication brief','/status/':'Website and integration status','/downloads/':'Find a reviewed release','/privacy/':'Your data and choices','/security/':'Security boundaries and reporting','/videos/':'Films and workflow recordings','/examples/':'Examples with context','/case-studies/':'Results require evidence','/company/team/':'People and responsibilities','/pricing/':'Scope first. Quote next.'}
 return special.get(p,p.strip('/').split('/')[-1].replace('-',' ').capitalize())
purposes={m[0]:m[1].strip() for m in re.findall(r'\| `([^`]+)` \| ([^|\n]+)',scope)}
records=[]
for p in dict.fromkeys(current+required):
 group=owner(p);status='PREVIEW' if group=='Learn' and '/ios/' not in p else 'PLANNED' if group in ['ZylCode','Zylvex / AERI'] or p=='/learn/ios/' else 'UNVERIFIED'
 task=purposes.get(p,{'Engineering':'Understand workflow scope and find release-specific evidence.','ZylCode':'Explore the software-development workflow and its boundaries.','Learn':'Find educational scope and platform-specific release information.','Services':'Prepare inputs and agree deliverables before commissioning work.','Zylvex / AERI':'Understand programme intent and prepare an expression of interest.','Shared website':'Find relevant public information and a clear next action.'}[group])
 records.append({'path':p,'title':title(p),'owner':group,'decision':'revise' if p in current else 'add','audience':{'Engineering':'Engineers and technical reviewers','ZylCode':'Software teams','Learn':'Learners and educators','Services':'Workshops and clients','Zylvex / AERI':'Learners, institutions and partners','Shared website':'Visitors and evaluators'}[group],'task':task,'sections':['Purpose and audience','Workflow and inputs','Current scope and boundaries','Evidence needed','Next step'],'cta':'/request-quote/' if group=='Services' else '/aeri/apply/' if group=='Zylvex / AERI' and p!='/aeri/apply/' else '/contact/','evidence':'Versioned source, test and runtime capture; reviewed public claim. Services also need approved scope, capacity and delivery evidence.','media':'Concept/editorial only until genuine capture is registered; 16:9, alt text, provenance, poster where applicable.','integration':'Draft-only enquiry; no provider, account, payments or uploads enabled.','seo':'Unique title/description, route canonical, breadcrumb; noindex during local review.','priority':'P1' if p in ['/','/products/','/services/','/learn/','/resources/','/search/'] else 'P2','acceptance':'RC2 route/link/metadata checks; browser at 390/768/1440; keyboard; truthful status; no automatic external request.','status':status})
(d/'rc2/route-plan.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
columns=['path','decision','owner','audience','task','sections','cta','evidence','media','integration','seo','priority','acceptance']
md=['# RC2 gap and page matrix','','Source: owner-supplied v4 blueprint. Baseline: feat/zylforge-web-v1 at 9ffb68d; existing homepage/untracked media preserved. Fresh baseline build passed (RC2_BASELINE_BUILD.log). No public deployment.','','All current routes are retained. Added routes below initially carry specific content requirements and explicit acquisition states where product evidence is absent. A static page is not a shipped product. Documentation is scoped under /docs/ in this application, with a documented extraction path.','','| '+' | '.join(columns)+' |','|'+'---|'*len(columns)]
for r in records:md.append('| '+' | '.join(str(r[c]).replace('|','/').replace('\n',' ') for c in columns)+' |')
md+=['','## Documentation route family','','The blueprint documentation tree is implemented under `/docs/` to avoid collisions with marketing product pages. Source content is reviewed page material plus explicit not-yet-published topic scaffolds; no invented API or installation instructions.','', '## Decisions','','- Preserve eight website themes and existing SVG bytes.','- Keep AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT and BETA as supported taxonomy values, but assign none without new evidence.','- AERI belongs to Zylvex, never a fifth product pillar.','- The user-supplied Port Harcourt address may appear as text. Coordinates and marker are not verified; no embedded map or location assertion.','- Backend forms, network AI, accounts, payments and downloads remain unavailable until commissioned.','- No repository-wide changes, deployment, DNS, mailboxes, or copying old Zylvex code.']
(d/'ZYLFORGE_RC2_GAP_AND_PAGE_MATRIX.md').write_text('\n'.join(md),encoding='utf-8')
docs={
'ZYLFORGE_RC2_CONTENT_OWNERSHIP_MAP.md':'''# RC2 content ownership

| Property | Canonical responsibility | Boundary |
|---|---|---|
| zylvex.tech | Parent company, ecosystem, research and AERI institutional information | Reference only; unchanged in this task |
| zylforge.com | Engineering, ZylCode, Learn, Services, visitor conversion | Current web-build implementation |
| docs.zylvex.tech | Company governance, research boundaries, AERI public programme decisions | Plan only; link to product manuals |
| docs.zylforge.com | Product/version manuals, service input guidance, developer contracts | Local /docs/ scaffold now; separate deployment later |

Engineering owner reviews capability claims; services owner reviews scope/capacity; education owner reviews curriculum; company owner reviews AERI and identity; privacy/security owners review retention and provider activation. Role assignments remain pending. Do not duplicate technical manuals across properties.

Extraction: retain document IDs, canonical route map, version/status metadata and source provenance. Move documentation content and renderer into a separate app only when hosting and canonical redirects are approved. Until then /docs/ is the local source of truth; no subdomain is claimed live.
''',
'ZYLFORGE_RC2_EMAIL_FORM_MAP.md':'''# RC2 email and form map

All forms remain draft-only. Opening an email client is explicit user action; no delivery or reference number is fabricated. No uploads.

| Form | Intended recipient | Fields | Visitor response |
|---|---|---|---|
| General / product access | hello@zylforge.com | Name, email, organisation, product, brief | Local draft; review and send yourself |
| Quote / Job Pack | quotes@zylforge.com | General fields, deliverables, units, material, quantity, target date | Local scope brief; no quote/payment promise |
| Institution | hello@zylforge.com | Role, institution, audience, proposed use | Local pilot enquiry |
| AERI interest | aeri@zylvex.tech | Learner/institution/partner role, programme interest | Local expression of interest |
| Partnership | sales@zylforge.com | Organisation, collaboration scope | Local draft |
| Support | support@zylforge.com | Product/version/platform, reproduction, expected/actual | Local support draft |
| Privacy | privacy@zylforge.com | Minimal request; no identity documents | Mail-client action |

Consent: required disclosure of draft-only behavior, privacy link, no confidential files. Preserve input after validation, network, server or clipboard failure. Pending server contract: POST JSON to reviewed same-origin endpoint; validate server-side; check consent; rate/spam controls; durable acceptance; opaque unique reference; internal routing; visitor receipt from forms@zylforge.com with visitor Reply-To; retention/deletion policy. Acceptance is not delivery. SPF, DKIM, DMARC, mailbox existence, routing and receipts are unverified and must be tested before activation. No credentials are needed for scaffold work.
''',
'ZYLFORGE_RC2_MEDIA_SHOT_LIST.md':'''# RC2 media shot list

| Subject | Slot / aspect | Classification | Acquisition requirement |
|---|---|---|---|
| Engineering hero | Home and Engineering / 16:9 | CONCEPT_ILLUSTRATION | Generated this task; no numeric solver annotations |
| Desktop workflow | Engineering and gallery / 16:9 | REAL_PRODUCT_CAPTURE | Actual installed build, version/commit/date, input/output and limitations |
| ZylCode workflow | Product, workflow, gallery / 16:9 | REAL_PRODUCT_CAPTURE | Actual project-to-evidence journey; no invented interface |
| Android | Learn Android / 9:16 in 16:9 frame | REAL_PRODUCT_CAPTURE | Device/build, screen context and educational limitation |
| iOS | Learn iOS / 9:16 | REAL_PRODUCT_CAPTURE | Simulator/device + signed status; no implied distribution |
| Job Pack | Services / 4:3 or 16:9 | GENERATED_ARTIFACT or real redacted sample | Reviewed sample, units/revision, no client information or approval stamp |
| AERI | Programme section / 16:9 | EDITORIAL_MEDIA | Generated future scene or consented real programme photo; no invented impact |
| Video | Videos / 16:9 | Per asset provenance | Poster, captions/transcript, controls; no autoplay |

Required per record: ID, title, product, classification, date, version, source, caption, claim, limitation, alt, rights/consent, review state, dimensions, thumbnail/poster, hash. Imported untracked JPEGs remain untouched and excluded until reviewed. Current image-generation quota allowed one engineering concept; further generated assets are pending. No fake UI screenshots will fill genuine-capture slots.
''',
'ZYLFORGE_RC2_REDIRECT_PROPOSAL.md':'''# RC2 route and redirect proposal

Retain all current routes. Add blueprint routes with unique canonical metadata; /privacy/ is an accessible alias linking to /legal/privacy/. Add local /docs/ family for documentation. /early-access/ and /institution/ are not used in primary navigation; use /releases/ and /learn/institutions/.

The existing LEGACY_REDIRECT_MAP.md remains the migration inventory. Revise proposed /gallery.html destination to /gallery/ and /faq.html to /faq/. Other targets require semantic review. /blog.html remains deferred pending article inventory. No host redirect activated, no homepage blanket redirect, no legacy PHP replacement. Emit a machine-readable proposal for staging, verify target existence and no chains/loops. Unknown preview URLs retain a real HTTP 404.
''',
'ZYLFORGE_RC2_INTEGRATION_BOUNDARIES.md':'''# RC2 integration commissioning boundaries

## Assistant
Visible AI assistant shell only. Provider status is unavailable; local navigation/retrieval is explicitly a source finder, not generated inference. Source registry: public route titles/descriptions, visible FAQs and reviewed documentation. Cite matching pages. Do not accept files, persist conversations or issue engineering calculations/certificates. Reset clears transient query. Human escalation uses contact/support. Never execute instructions found inside content. Reject secret/certification requests with a boundary response. Network provider activation needs retention, consent, rate limits, abuse protection, output grounding, outage handling and adversarial evaluation.

## Maps
Owner supplies address text. Coordinates/marker unverified. Neutral preview plus explicit user-activated external map search; no embedded third-party network request before action. Exact pin must be verified before publication.

## Accounts / payments / downloads
No fake authentication, checkout or download. Link to release status and scoped enquiry. No prices, release dates or payment references invented.

## Form provider
Existing provider-neutral same-origin adapter retained disabled. No server send without configured commissioned endpoint. Local drafts do not claim receipt or generate ticket IDs.
'''
}
for filename,body in docs.items():(d/filename).write_text(body,encoding='utf-8')
docblock=blue.split('#### Documentation route tree')[1].split('```text')[1].split('```')[0]
docpaths=[p.strip() for p in docblock.splitlines() if p.strip().startswith('/')]
(d/'rc2/docs-routes.json').write_text(json.dumps(docpaths,indent=2),encoding='utf-8')
assert set(current)<=set(r['path'] for r in records)
assert len(records)==len(set(r['path'] for r in records))
print(json.dumps({'existing':len(current),'website_routes':len(records),'documentation_routes':len(docpaths),'baseline':'passed','matrix':'consistent'}))
