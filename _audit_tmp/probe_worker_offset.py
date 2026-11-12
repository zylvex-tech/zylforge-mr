"""Diagnostic: drive the session worker directly to see why offset_face kills it."""
import json
import subprocess
import sys

EXE = r"C:\Projects\zylforge-mr\target\debug\zylforge-step-parser.exe"

lines = [
    {"type": "hello", "protocol": 2, "client": "audit"},
    {"type": "request", "id": "1", "op": "create_box",
     "params": {"dx_mm": 40.0, "dy_mm": 40.0, "dz_mm": 40.0}},
    {"type": "request", "id": "2", "op": "offset_face",
     "params": {"plane_point_mm": [0.0, 0.0, 40.0],
                "plane_normal_mm": [0.0, 0.0, 1.0],
                "tol_mm": 0.01, "distance_mm": 10.0}},
]

payload = "\n".join(json.dumps(x) for x in lines) + "\n"
proc = subprocess.run([EXE, "--session"], input=payload.encode(),
                      stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
print("exit:", proc.returncode)
print("--- stdout (summarised) ---")
for line in proc.stdout.decode("utf-8", "replace").splitlines():
    try:
        msg = json.loads(line)
    except json.JSONDecodeError:
        print(line[:200])
        continue
    if msg.get("type") == "result":
        d = msg.get("data", {})
        print(msg.get("id"), "volume", d.get("volume_mm3"), "watertight", d.get("is_watertight"),
              "faces", d.get("face_count"))
    else:
        print(line[:300])
print("--- stderr ---")
print(proc.stderr.decode("utf-8", "replace")[:4000])
