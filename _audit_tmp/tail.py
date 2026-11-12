import os
p=os.path.join(os.environ['LOCALAPPDATA'],r'com.zylforge.desktop\EBWebView\Default\Local Storage\leveldb\000310.log')
b=open(p,'rb').read()
print('size',len(b))
t=''.join(chr(c) if 32<=c<127 else ' ' for c in b[-900:])
print(' '.join(t.split()))
