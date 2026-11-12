import glob, re, os
base = os.path.join(os.environ['LOCALAPPDATA'], r'com.zylforge.desktop\EBWebView\Default\Local Storage\leveldb')
hits=0
for f in sorted(glob.glob(os.path.join(base,'*'))):
    if not f.lower().endswith(('.ldb','.log')): continue
    if os.path.basename(f) in ('000310.log',): pass
    data=open(f,'rb').read()
    for pat in (rb'HTTP 400', rb'Provider returned', rb'AI_PROVIDER_UNAVAILABLE', rb'AI_AUTH_REJECTED'):
        for m in re.finditer(pat, data):
            s=max(0,m.start()-260); e=min(len(data),m.end()+260)
            txt=''.join(chr(b) if 32<=b<127 else ' ' for b in data[s:e])
            print(os.path.basename(f), pat.decode(), '::', ' '.join(txt.split()))
            print('---'); hits+=1
print('hits',hits)
