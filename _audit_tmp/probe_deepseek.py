"""READ-ONLY diagnostic: reproduce zylForge's DeepSeek connection test.

Reads the key from Windows Credential Manager target zylforge/openai-compatible/default
(the same path zylForge's credential.rs uses). NEVER prints the key.
Writes only status codes + response bodies (key redacted) to stdout.
"""
import ctypes
import ctypes.wintypes as wt
import json
import sys
import urllib.error
import urllib.request

TARGET = "zylforge/openai-compatible/default"
CRED_TYPE_GENERIC = 1


class CREDENTIALW(ctypes.Structure):
    _fields_ = [
        ("Flags", wt.DWORD),
        ("Type", wt.DWORD),
        ("TargetName", wt.LPWSTR),
        ("Comment", wt.LPWSTR),
        ("LastWritten", wt.FILETIME),
        ("CredentialBlobSize", wt.DWORD),
        ("CredentialBlob", ctypes.POINTER(ctypes.c_ubyte)),
        ("Persist", wt.DWORD),
        ("AttributeCount", wt.DWORD),
        ("Attributes", ctypes.c_void_p),
        ("TargetAlias", wt.LPWSTR),
        ("UserName", wt.LPWSTR),
    ]


def read_secret(target: str):
    advapi32 = ctypes.windll.advapi32
    cred_ptr = ctypes.POINTER(CREDENTIALW)()
    ok = advapi32.CredReadW(ctypes.c_wchar_p(target), CRED_TYPE_GENERIC, 0, ctypes.byref(cred_ptr))
    if not ok:
        return None, ctypes.get_last_error()
    try:
        cred = cred_ptr.contents
        raw = ctypes.string_at(cred.CredentialBlob, cred.CredentialBlobSize)
        return raw.decode("utf-8", "replace"), 0
    finally:
        ctypes.windll.advapi32.CredFree(cred_ptr)


def mask(secret: str) -> str:
    if len(secret) <= 8:
        return "*" * len(secret)
    return secret[:3] + "****" + secret[-4:]


def post(url: str, key: str, payload: dict, timeout=90.0):
    body = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=body, method="POST")
    req.add_header("content-type", "application/json")
    req.add_header("authorization", "Bearer " + key)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:  # network/timeout
        return None, f"{type(e).__name__}: {e}"


def get(url: str, key: str, timeout=30.0):
    req = urllib.request.Request(url, method="GET")
    req.add_header("authorization", "Bearer " + key)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return None, f"{type(e).__name__}: {e}"


def redact(text: str, key: str) -> str:
    return text.replace(key, mask(key)) if key else text


def show(label, status, body, key):
    clean = redact(body, key)
    print(f"\n=== {label} ===")
    print(f"HTTP {status}")
    print(clean[:1200])


def main():
    secret, err = read_secret(TARGET)
    if secret is None:
        print(f"No credential read (GetLastError={err})")
        return 1

    print(f"credential target : {TARGET}")
    print(f"length            : {len(secret)}")
    print(f"masked            : {mask(secret)}")
    print(f"leading/trailing whitespace : {secret != secret.strip()}")
    print(f"starts with quote : {secret[:1] in ('\"', chr(39))}")
    print(f"ends with quote   : {secret[-1:] in ('\"', chr(39))}")
    print(f"contains newline  : {chr(10) in secret or chr(13) in secret}")
    print(f"starts with 'sk-' : {secret.startswith('sk-')}")

    # 0. Which models does the key actually see? Decisive for 'Model Not Exist'.
    status, body = get("https://api.deepseek.com/models", secret)
    show("GET https://api.deepseek.com/models (key validity + valid model ids)", status, body, secret)

    system_prompt = "Return only a valid engineering intent JSON object."
    user_prompt = "connection test: return a minimal valid engineering intent JSON"

    # 1. EXACT payload zylForge builds (cloud.rs build_request, lines 87-107),
    #    with the exact saved model from the active WebView2 localStorage log.
    zf_payload = {
        "model": "deepseek-v4.1-flash 1017",
        "temperature": 0.7,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "response_format": {"type": "json_object"},
    }
    status, body = post("https://api.deepseek.com/v1/chat/completions", secret, zf_payload)
    show("A. zylForge exact payload, saved model 'deepseek-v4.1-flash 1017' (endpoint /v1)", status, body, secret)

    status, body = post("https://api.deepseek.com/chat/completions", secret, zf_payload)
    show("B. same, endpoint without /v1 (preset endpoint)", status, body, secret)

    # 2. Isolate: is it the model, or the response_format?
    same_model_no_rf = {k: v for k, v in zf_payload.items() if k != "response_format"}
    status, body = post("https://api.deepseek.com/v1/chat/completions", secret, same_model_no_rf)
    show("C. same model, response_format REMOVED", status, body, secret)

    good_model = dict(zf_payload, model="deepseek-chat")
    status, body = post("https://api.deepseek.com/v1/chat/completions", secret, good_model)
    show("D. valid model 'deepseek-chat', full zylForge payload (response_format kept)", status, body, secret)

    minimal = {
        "model": "deepseek-chat",
        "messages": [{"role": "user", "content": "Say OK"}],
    }
    status, body = post("https://api.deepseek.com/v1/chat/completions", secret, minimal)
    show("E. minimal known-good request ('deepseek-chat', one user message)", status, body, secret)

    reasoner = dict(zf_payload, model="deepseek-reasoner")
    status, body = post("https://api.deepseek.com/v1/chat/completions", secret, reasoner)
    show("F. model 'deepseek-reasoner' with zylForge payload", status, body, secret)

    return 0


if __name__ == "__main__":
    sys.exit(main())
