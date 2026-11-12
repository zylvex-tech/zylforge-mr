import glob, re, os, json
base = os.path.join(os.environ['LOCALAPPDATA'], r'com.zylforge.desktop\EBWebView\Default\Local Storage\leveldb')
for f in sorted(glob.glob(os.path.join(base, '*'))):
    if not f.lower().endswith(('.ldb','.log')): continue
    data = open(f,'rb').read()
    for m in re.finditer(rb'\[\{"id":"template-offline".*?\}\]', data, re.S):
        raw = m.group(0)
        txt = raw.decode('utf-8','replace')
        # leveldb may interleave compression bytes; try to show printable
        print('FILE', os.path.basename(f), 'OFFSET', m.start())
        print(txt[:600])
        print('---')
print('mtime of leveldb files:')
for f in sorted(glob.glob(os.path.join(base,'*'))):
    print(os.path.basename(f), os.path.getmtime(f))
