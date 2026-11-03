# Vendored `cadrum` 0.8.16 — local patch notes

**Upstream:** `cadrum` 0.8.16 (`Cargo.toml` pins `=0.8.16`)
**License:** MIT (see `LICENSE` in this directory; retained unchanged)
**Why vendored:** `Cargo.toml` root applies
`[patch.crates-io] cadrum = { path = "vendor/cadrum-0.8.16" }` so the kernel can
call one operation that upstream does not yet expose. Vendoring is source-only;
no upstream file was relicensed.

## Patches applied (audit 2026-11-03, commit `208cd2f`)

### P-1 — `SolidStruct::offset_face_planes` / `builder_offset_face_planes`

Adds a direct-modelling **planar push/pull** (DIRECT-002). The selector is
geometric (plane point + normal + coincidence tolerance), never a transient
`TShape` id, so an approved feature can replay on regenerated topology.

| File | Change |
|---|---|
| `cpp/wrapper.h` | declares `builder_offset_face_planes(...)` |
| `cpp/wrapper.cpp` | implements it: collects planar faces on the named plane (`BRepAdaptor_Surface`), extrudes each along its outward normal (`BRepPrimAPI_MakePrism`), and fuses/cuts with the solid in one `BOPAlgo_CellsBuilder` pass; emits face history in the same `[new_id, old_id, …]` layout as `builder_cells` |
| `src/common/error.rs` | new `Error::OffsetFaceFailed` + `Display` arm |
| `src/occt/ffi.rs` | cxx bridge declaration |
| `src/occt/solid.rs` | `Solid::offset_face_planes(...)` implementation (null → `OffsetFaceFailed`, colormap/history preserved) |
| `src/traits.rs` | trait method + doc contract |

Semantics: `distance_mm > 0` pushes material out, `< 0` pulls it in; `|d| < 1e-9`
is a no-op copy; no matching planar face → typed failure, never a silent
fallback.

**Upstream inputs:** no new third-party library. Uses OCCT headers already
linked by the existing OCCT 8.0.0 build (`BRepGProp_Face.hxx` added to the
include list).

### Not patched — already upstream

`Solid::bspline(u, v, u_periodic, point)` (tensor-product interpolating
B-spline surface used by the D3 `BsplineSolid` operation) already exists in
0.8.16. It was **not** modified; this note records that so a future reader does
not look for a missing patch.

## Build/verification note

`cpp/wrapper.cpp` is compiled by the crate's `build.rs` into the OCCT-linked
static library. A change here requires a clean rebuild of `cadrum` (the prebuilt
library cannot be edited in isolation). Verified with:

```powershell
cargo check -p zylforge-desktop
cargo test --workspace
```

## License impact

None. MIT permits modification and redistribution provided the copyright and
permission notice are retained. `docs/THIRD_PARTY_LICENSES.md` records this
local-modification note alongside the upstream MIT notice.
