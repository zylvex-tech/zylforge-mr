import glob, re, os
base = os.path.join(os.environ['LOCALAPPDATA'], r'com.zylforge.desktop\EBWebView\Default\Local Storage\leveldb')
for f in glob.glob(os.path.join(base, '*')):
    if not f.lower().endswith(('.ldb','.log')): continue
    data = open(f,'rb').read()
    for key in (b'zylforge-ai-providers', b'deepseek'):
        for m in re.finditer(key, data, re.I):
            s=max(0,m.start()-120); e=min(len(data), m.end()+420)
            chunk=data[s:e]
            txt=''.join(chr(b) if 32<=b<127 else ('\n' if b==0 else '.') for b in chunk)
            print('FILE', os.path.basename(f), 'KEY', key.decode())
            print(txt)
            print('---')
