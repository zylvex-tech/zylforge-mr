import json,urllib.request,urllib.error,ctypes,ctypes.wintypes as wt
TARGET="zylforge/openai-compatible/default"
class C(ctypes.Structure):
    _fields_=[("Flags",wt.DWORD),("Type",wt.DWORD),("TargetName",wt.LPWSTR),("Comment",wt.LPWSTR),("LastWritten",wt.FILETIME),("CredentialBlobSize",wt.DWORD),("CredentialBlob",ctypes.POINTER(ctypes.c_ubyte)),("Persist",wt.DWORD),("AttributeCount",wt.DWORD),("Attributes",ctypes.c_void_p),("TargetAlias",wt.LPWSTR),("UserName",wt.LPWSTR)]
p=ctypes.POINTER(C)(); ok=ctypes.windll.advapi32.CredReadW(ctypes.c_wchar_p(TARGET),1,0,ctypes.byref(p))
c=p.contents; key=ctypes.string_at(c.CredentialBlob,c.CredentialBlobSize).decode(); ctypes.windll.advapi32.CredFree(p)
for url in ["https://api.deepseek.com/v1/audio/transcriptions","https://api.deepseek.com/v1/audio/speech"]:
    req=urllib.request.Request(url,data=b"",method="POST"); req.add_header("authorization","Bearer "+key); req.add_header("content-type","audio/webm")
    try:
        r=urllib.request.urlopen(req,timeout=30); print(url,r.status,r.read()[:200])
    except urllib.error.HTTPError as e:
        print(url,e.code,e.read()[:300])
    except Exception as e:
        print(url,"ERR",type(e).__name__,e)
