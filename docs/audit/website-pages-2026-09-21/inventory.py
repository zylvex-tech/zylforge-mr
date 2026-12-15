import json,re,hashlib,csv
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote

DEST=Path(__file__).parent
ROOTS={'zylvex':Path('C:/Projects/zylvex-website'),'mr-web':Path('C:/Projects/zylforge-mr/apps/web'),'web-build':Path('C:/Projects/zylforge-web-build/apps/web')}
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.title='';self.headings=[];self.links=[];self.assets=[];self.ids=set();self.canonical='';self.description='';self.capture=None;self.words=[];self.skip=0;self.images=0;self.noalt=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ('script','style'):self.skip+=1
  if tag in ('title','h1','h2','h3'):self.capture=[tag,'']
  if 'id' in a:self.ids.add(a['id'])
  if tag=='a' and a.get('href'):self.links.append(a['href'])
  if tag in ('img','script','source') and a.get('src'):self.assets.append(a['src'])
  if tag=='img':self.images+=1;self.noalt+=int('alt' not in a)
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href','')
  if tag=='meta' and a.get('name')=='description':self.description=a.get('content','')
 def handle_endtag(self,tag):
  if tag in ('script','style'):self.skip=max(0,self.skip-1)
  if self.capture and tag==self.capture[0]:
   if tag=='title':self.title=self.capture[1].strip()
   else:self.headings.append((tag,self.capture[1].strip()))
   self.capture=None
 def handle_data(self,s):
  if self.capture:self.capture[1]+=s
  if not self.skip:self.words.extend(s.split())

summary={}
for name,root in ROOTS.items():
 out=root/('out' if name=='zylvex' else 'dist'); rows=[]; broken=[];missing=[]
 for f in sorted(out.rglob('*.html')):
  rel=f.relative_to(out).as_posix(); route='/'+rel.removesuffix('index.html') if rel.endswith('index.html') else '/'+rel
  p=Page();p.feed(f.read_text(encoding='utf-8'))
  for href in p.links:
   u=urlsplit(href)
   if u.scheme or u.netloc or not u.path.startswith('/'):continue
   target=out/unquote(u.path).lstrip('/')
   if not target.is_file() and not (target/'index.html').is_file():broken.append({'page':route,'target':href})
  for src in p.assets:
   u=urlsplit(src)
   if not u.scheme and not u.netloc and u.path.startswith('/') and not (out/unquote(u.path).lstrip('/')).is_file():missing.append({'page':route,'asset':src})
  rows.append({'route':route,'title':p.title,'description':p.description,'canonical':p.canonical,'h1':[s for t,s in p.headings if t=='h1'],'outline':[s for t,s in p.headings if t in ('h2','h3')],'words':len(p.words),'images':p.images,'images_without_alt':p.noalt,'bytes':f.stat().st_size})
 (DEST/(name+'-pages.json')).write_text(json.dumps(rows,indent=2),encoding='utf-8')
 with (DEST/(name+'-pages.csv')).open('w',newline='',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fieldnames=['route','title','description','canonical','h1','outline','words','images','images_without_alt','bytes']);w.writeheader();w.writerows(rows)
 summary[name]={'html_count':len(rows),'broken_links':broken,'missing_assets':missing,'no_h1':[x['route'] for x in rows if not x['h1']],'multiple_h1':[x['route'] for x in rows if len(x['h1'])>1],'missing_description':[x['route'] for x in rows if not x['description']],'root_canonical_count':sum(x['canonical'].rstrip('/') in ['https://zylvex.tech','https://www.zylvex.tech'] for x in rows)}
 # Source route inventory, independent of export success.
 if name=='zylvex':
  files=sorted((root/'app').rglob('page.tsx'))
  summary[name]['source_page_count']=len(files)
  summary[name]['source_routes']=['/'+f.parent.relative_to(root/'app').as_posix().replace('.','').strip('/') for f in files]

a=ROOTS['mr-web']/'src';b=ROOTS['web-build']/'src'
paths=set(f.relative_to(a) for f in a.rglob('*') if f.is_file())|set(f.relative_to(b) for f in b.rglob('*') if f.is_file())
summary['source_comparison']={str(p):('mr-only' if not (b/p).exists() else 'web-build-only' if not (a/p).exists() else 'different') for p in sorted(paths) if not (a/p).exists() or not (b/p).exists() or (a/p).read_bytes()!=(b/p).read_bytes()}
(DEST/'inventory-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
print(json.dumps({k:{a:b for a,b in v.items() if a not in ['source_routes','broken_links','missing_assets']} for k,v in summary.items()},indent=2))
