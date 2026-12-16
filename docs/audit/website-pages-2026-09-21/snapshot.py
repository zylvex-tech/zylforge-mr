import subprocess,json,re,hashlib
from pathlib import Path
D=Path(__file__).parent
roots=[Path('C:/Projects/zylvex-website'),Path('C:/Projects/zylforge-mr'),Path('C:/Projects/zylforge-web-build')]
result={}
for r in roots:
 def git(*args):return subprocess.run(['git','-C',str(r),*args],capture_output=True,text=True).stdout.strip()
 c=Path(git('rev-parse','--git-path','config'))
 if not c.is_absolute():c=r/c
 text=c.read_text() if c.exists() else ''
 tracked=git('ls-files').splitlines()
 result[r.name]={'head':git('rev-parse','HEAD'),'status':git('status','--short'),'remote_embedded_credentials':bool(re.search(r'https?://[^\s/]+:[^\s/]+@',text)),'tracked_env_files':[f for f in tracked if Path(f).name in ['.env','.env.local','.env.production']],'tracked_unzip_helpers':[f for f in tracked if Path(f).name in ['unzip.php','unzip_clean.php']]}
a=roots[1]/'apps/web/src';b=roots[2]/'apps/web/src'
diff={}
for p in sorted(set(f.relative_to(a) for f in a.rglob('*') if f.is_file())|set(f.relative_to(b) for f in b.rglob('*') if f.is_file())):
 if not (a/p).exists():diff[str(p)]='web-build-only'
 elif not (b/p).exists():diff[str(p)]='mr-only'
 elif (a/p).read_text(encoding='utf-8')!=(b/p).read_text(encoding='utf-8'):diff[str(p)]='different (line endings normalized)'
result['normalized_web_source_difference']=diff
(D/'repository-snapshot.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps({k:{x:y for x,y in v.items() if x!='status'} for k,v in result.items()},indent=2))
