#!/usr/bin/env python3
"""Generate ZylForge negative-test STEP fixtures by mechanical transformation
of the verified-good committed fixture `assets/models/box_10x20x30.step`.

The committed box is the independent oracle fixture (closed-form V=6000 mm^3).
Every output here is a DOCUMENTED mechanical edit of it — expected values and
failure classes are reasoned about, then verified empirically against the real
kernel (zylforge-step-parser), never taken on faith.

Outputs (all committed under assets/models/):
  1. invalid_mixed_orientation.step
     - All 3D points translated by (-5,-10,-15): box centered at origin.
     - The three faces on the +x/+y/+z sides have their outer bounds flipped
       (loop order reversed, ORIENTED_EDGE sense toggled).
     - Signed volume contributions cancel to ~0 -> kernel derived-validity
       failure ("Non-manifold or degenerate solid"). A real-world class:
       mixed winding from a bad exporter.
  2. malformed_no_pcurves.step
     - Every EDGE_CURVE re-referenced to its bare 3D LINE geometry; the
       SURFACE_CURVE/PCURVE wrappers are dropped from the edges.
     - Documented crash class: OCCT raises an unrecoverable access violation
       (0xC0000005) during transfer (see GEOMETRY_TEST_FIXTURES.md §4).
       Used ONLY via the isolated-process parser, never in-process.

Usage:
  python scripts/gen_invalid_fixtures.py [--verify]

With --verify, the script spawns zylforge-step-parser on the generated files
and prints the observed exit code / output. Without it, it only writes files.
"""

import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "assets" / "models" / "box_10x20x30.step"
OUT_MIXED = REPO / "assets" / "models" / "invalid_mixed_orientation.step"
OUT_NOPCURVE = REPO / "assets" / "models" / "malformed_no_pcurves.step"


def rid(ref):
    """'#68' -> 68."""
    return int(ref[1:])


def split_top(raw_args):
    """Split top-level comma args (nested parens kept whole)."""
    depth = 0
    parts = []
    cur = ""
    for ch in raw_args:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    return parts


def load_entities(path: Path):
    """id:int -> (kind:str, raw_args:str). All entities are single-line."""
    entities = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"#(\d+)\s*=\s*([A-Z_]+)\s*\((.*)\)\s*;", line.strip())
        if m:
            entities[int(m.group(1))] = (m.group(2), m.group(3))
    return entities


def emit(entities, path: Path):
    lines = [f"#{eid} = {kind}({args});"
             for eid, (kind, args) in sorted(entities.items())]
    text = (
        "ISO-10303-21;\n"
        "HEADER;\n"
        f"FILE_DESCRIPTION(('{path.name} - mechanically derived from "
        f"box_10x20x30.step'),'2;1');\n"
        "FILE_NAME('generated.step','2026-08-15T00:00:00',"
        "('zylforge'),('zylforge'),'','','');\n"
        "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\n"
        "ENDSEC;\n"
        "DATA;\n"
        + "\n".join(lines)
        + "\nENDSEC;\n"
        "END-ISO-10303-21;\n"
    )
    path.write_text(text, encoding="utf-8")
    print(f"wrote {path} ({len(entities)} entities)")


# ---------------------------------------------------------------------------
# Transform 1: mixed orientation (centered box, +x/+y/+z faces flipped)
# ---------------------------------------------------------------------------

def mixed_orientation(entities):
    out = dict(entities)

    # Which CARTESIAN_POINTs are 3D? Those referenced by VERTEX_POINT,
    # AXIS2_PLACEMENT_3D (arg 1), or by a LINE that is itself the curve of a
    # SURFACE_CURVE (arg 1). 2D pcurve points stay untouched.
    surface_curve_lines = set()
    for _eid, (kind, args) in out.items():
        if kind == "SURFACE_CURVE":          # '', #line3d, (#pcurves), pref
            surface_curve_lines.add(rid(split_top(args)[1]))
    line_points = set()
    for eid, (kind, args) in out.items():
        if kind == "LINE" and eid in surface_curve_lines:
            line_points.add(rid(split_top(args)[1]))   # '', #point, #vector

    points3d = set()
    for _eid, (kind, args) in out.items():
        if kind in ("VERTEX_POINT", "AXIS2_PLACEMENT_3D"):
            points3d.add(rid(split_top(args)[1]))
    points3d |= line_points
    points3d.add(12)  # master placement point of the shape representation

    dx, dy, dz = -5.0, -10.0, -15.0
    for pid in sorted(points3d):
        kind, args = out[pid]
        assert kind == "CARTESIAN_POINT", f"#{pid} is {kind}, not CARTESIAN_POINT"
        coords = args[args.index("(") + 1 : args.rindex(")")]
        x, y, z = (float(c) for c in coords.split(","))
        out[pid] = (kind, f"'',({x + dx},{y + dy},{z + dz})")

    # Flip the +x/+y/+z faces: #264 (x=10->5), #271 (y=20->10), #285 (z=30->15).
    for fid in (264, 271, 285):
        kind, args = out[fid]
        assert kind == "ADVANCED_FACE", f"#{fid} is {kind}"
        # ADVANCED_FACE('', (#bound), #surface, .T.)
        bound_ref = rid(split_top(args)[1][1:-1])
        bkind, bargs = out[bound_ref]
        assert bkind == "FACE_BOUND", f"#{bound_ref} is {bkind}"
        loop_ref = rid(split_top(bargs)[1])       # FACE_BOUND('', #loop, .T.)
        lkind, largs = out[loop_ref]
        assert lkind == "EDGE_LOOP", f"#{loop_ref} is {lkind}"
        inner = largs[largs.index("(") + 1 : largs.rindex(")")]
        edges = [int(e) for e in re.findall(r"#(\d+)", inner)]
        edges.reverse()
        for eid_ in edges:
            ekind, eargs = out[eid_]
            assert ekind == "ORIENTED_EDGE", f"#{eid_} is {ekind}"
            parts = split_top(eargs)              # '', *, *, #edge, .T.
            sense = ".F." if parts[4] == ".T." else ".T."
            out[eid_] = (ekind, f"'',*,*,{parts[3]},{sense}")
        out[loop_ref] = (lkind, "'',(" + ",".join(f"#{e}" for e in edges) + ")")

    return out


# ---------------------------------------------------------------------------
# Transform 2: strip SURFACE_CURVE/PCURVE wrappers (bare-LINE edges)
# ---------------------------------------------------------------------------

def no_pcurves(entities):
    out = dict(entities)
    for eid, (kind, args) in list(out.items()):
        if kind != "EDGE_CURVE":
            continue
        parts = split_top(args)          # '', #v1, #v2, #curve, .T.
        sc_ref = rid(parts[3])
        sc_kind, sc_args = out[sc_ref]
        assert sc_kind == "SURFACE_CURVE", f"#{sc_ref} is {sc_kind}"
        line_ref = rid(split_top(sc_args)[1])
        # Reference the bare 3D LINE instead of the SURFACE_CURVE wrapper.
        out[eid] = (kind, f"{parts[0]},{parts[1]},{parts[2]},#{line_ref},{parts[4]}")
    return out


# ---------------------------------------------------------------------------

def verify(path: Path, parser: Path):
    print(f"\n-- verifying {path.name} --")
    r = subprocess.run(
        [str(parser), "--step-parser", str(path)],
        capture_output=True, text=True, timeout=60,
    )
    print(f"exit={r.returncode}")
    if r.stdout.strip():
        print(f"stdout={r.stdout.strip()[:400]}")
    if r.stderr.strip():
        print(f"stderr={r.stderr.strip()[:400]}")


def main():
    entities = load_entities(SRC)
    print(f"source fixture: {SRC.name} ({len(entities)} entities)")

    emit(mixed_orientation(entities), OUT_MIXED)
    emit(no_pcurves(entities), OUT_NOPCURVE)

    if "--verify" in sys.argv:
        parser = None
        for profile in ("debug", "release"):
            cand = REPO / "target" / profile / "zylforge-step-parser.exe"
            if cand.is_file():
                parser = cand
                break
        if parser is None:
            print("zylforge-step-parser.exe not found; build it first "
                  "(cargo build -p zylforge-step-parser)")
            sys.exit(1)
        verify(OUT_MIXED, parser)
        verify(OUT_NOPCURVE, parser)


if __name__ == "__main__":
    main()
