import json,re
from pathlib import Path
D=Path(__file__).parent
z=Path('C:/Projects/zylvex-website');m=Path('C:/Projects/zylforge-mr');w=Path('C:/Projects/zylforge-web-build')
refs=[
('W01/W03',z/'next.config.ts',"output:"),
('W01',z/'components/forms/LeadCaptureForm.tsx',"fetch('/api/leads'"),
('W02',z/'app/pricing/page.tsx','action="/api/contact"'),
('W02/W11',z/'app/api/contact/route.ts','req.json()'),
('W03',z/'next.config.ts','ignoreBuildErrors'),
('W05',z/'app/api/ai/route.ts','Maximum stress concentration'),
('W05',z/'app/products/zylforge/ide/page.tsx','CPU: 42%'),
('W05',z/'components/ai/ZylForgeAssistantEngine.ts','Auditing Evidence Graph'),
('W06',z/'services/provenance/proof-generator.ts','function deterministicHash'),
('W07',z/'app/docs/page.tsx','eos-overview'),
('W08',z/'app/layout.tsx','canonical:'),
('W08',z/'app/sitemap.ts','staticRoutes'),
('W10',z/'public/service-worker.js','/products/harmoniaxr'),
('W10',z/'components/PwaRegistry.tsx',"addEventListener('load'"),
('W11',z/'app/api/leads/route.ts','fetch(crmWebhook'),
('W12',z/'package.json','"scripts"'),
('W12',z/'.github/workflows/build.yml','node-style'),
('N01',m/'apps/web/scripts/check-media.mjs','assert'),
('N02',m/'apps/web/src/site/Home.tsx','/early-access/'),
('N02',w/'apps/web/src/site/Home.tsx','GET EARLY ACCESS'),
('N03',w/'apps/web/src/site/Home.tsx','Real screenshots'),
('N03',w/'apps/web/src/content/products.ts','status: "UNVERIFIED"'),
('N03',w/'apps/web/src/components/HoloStage.tsx','SF 2.5'),
('N04',w/'apps/web/src/App.tsx','<Intake'),
('N04',w/'apps/web/src/site/Intake.tsx','endpoint = null'),
('N05',w/'apps/web/scripts/prerender.mjs','noindex,nofollow'),
('D01',m/'apps/desktop/src/App.tsx','engineering/workbench'),
('D01',m/'apps/desktop/src/components/engineering/FeaPanel.tsx','feaRunAnalysis'),
('D01',m/'apps/desktop/src/screens/learn/LearnHome.tsx','function LearnHome'),
('Security',z/'public/send_mail.php','FILTER_VALIDATE_EMAIL'),
]
lines=['','## Source evidence index','','Line references were resolved against the audited working files. Raw build/browser outputs above establish observations separately from source inference.','','| Finding | Source location |','|---|---|']
for tag,p,needle in refs:
 t=p.read_text(encoding='utf-8').splitlines();n=next((i for i,s in enumerate(t,1) if needle in s),None)
 if n is None:raise ValueError(str(p)+' '+needle)
 lines.append(f'| {tag} | [{p.relative_to(z if p.is_relative_to(z) else m if p.is_relative_to(m) else w).as_posix()}:{n}]({p.as_posix()}:{n}) |')
text=(D/'REPORT.md').read_text(encoding='utf-8');text=text.split('\n## Source evidence index')[0];(D/'REPORT.md').write_text(text+'\n'.join(lines)+'\n',encoding='utf-8')
errors=[]
for f in [D/'REPORT.md',D/'PAGES.md']:
 for href in re.findall(r'\]\(([^)]+)\)',f.read_text(encoding='utf-8')):
  if href.startswith('http'):continue
  href=re.sub(r':\d+$','',href)
  p=Path(href);p=p if p.is_absolute() else f.parent/p
  if not p.exists():errors.append(str(p))
print(json.dumps({'report_links_missing':errors,'report_bytes':(D/'REPORT.md').stat().st_size,'pages_bytes':(D/'PAGES.md').stat().st_size}))
