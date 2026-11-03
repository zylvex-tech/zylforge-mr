# THIRD-PARTY LICENSES

**Status:** CURRENT — verified against sources on 2026-08-15
**Scope:** License and redistribution obligations for third-party software linked into ZylForge. This document records *technical facts and obligations only*; it is not legal advice. Distribution policy decisions rest with product/legal (see §5).

---

## 1. Summary Table

| Component | Version | License | Form linked | Relink path | Verification |
|---|---|---|---|---|---|
| `cadrum` (Rust crate) | 0.8.16 (pinned `=0.8.16`) | MIT | Source (Rust) | n/a (permissive) | `LICENSE` file verified in crate source |
| Open CASCADE Technology (OCCT) | 8.0.0 (`V8_0_0`, build rev `rev4`) | LGPL-2.1 **+ Open CASCADE LGPL Exception v1.0** | Statically linked (`libocct-8_0_0_rev4-x86_64_pc_windows_msvc-cadrum-0_8_16.a/.lib`) | `cadrum --features source` rebuild from OCCT source | `LICENSE_LGPL_21.txt` + `OCCT_LGPL_EXCEPTION.txt` verified inside the prebuilt tarball |
| Microsoft VC++ runtime | MSVCP140.dll, VCRUNTIME140.dll, VCRUNTIME140_1.dll, api-ms-win-crt-* | Microsoft proprietary redistributable | Dynamic (app `cadrum-spike.exe` imports these) | n/a (standard Windows app requirement) | `dumpbin /DEPENDENTS` on release exe |
| Windows SDK / system DLLs | (kernel32, user32, etc.) | OS component | Dynamic | n/a | `dumpbin /DEPENDENTS` on release exe |

---

## 2. `cadrum` — MIT

Source: `~/.cargo/registry/.../cadrum-0.8.16/LICENSE`

- **License:** MIT License
- **Copyright:** Copyright (c) 2026 cadrum Contributors
- **Obligations:** include the copyright + permission notice in all copies or substantial portions of the Software (satisfied by retaining this document and the notice below).
- **Local modifications:** this repository vendors 0.8.16 and applies one
  source patch (DIRECT-002 planar `offset_face_planes`). MIT permits
  modification; the upstream notice below is retained unchanged. Every patch is
  documented in `vendor/cadrum-0.8.16/PATCH_NOTES.md`.

### MIT notice (retain)

```
MIT License

Copyright (c) 2026 cadrum Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 3. Open CASCADE Technology 8.0.0 — LGPL-2.1 with Exception

### 3.1 What is embedded and how

- `cadrum` build.rs (`OCCT_VERSION = "V8_0_0"`, `BUILD_REVISION = "rev4"`) downloads a **prebuilt** OCCT tarball named `occt-8_0_0_rev4-x86_64_pc_windows_msvc`.
- The tarball contains the **complete OCCT source tree** plus prebuilt static import libraries (`win64/vc14/lib/*.lib`, 24 libs, ~732 MB) and headers (`inc/`).
- `cadrum` statically links OCCT into the Rust crate (`cargo:rustc-link-lib=static=libocct-8_0_0_rev4-x86_64_pc_windows_msvc-cadrum-0_8_16.a/.lib`), which is then statically linked into the final ZylForge executable.
- **Verified:** the release spike exe (30,575,616 bytes) has **no OCCT DLLs** — `dumpbin /DEPENDENTS` shows only Windows system DLLs + the VC++ runtime.

### 3.2 License files verified in the prebuilt tarball

Verified present at `target/occt-8_0_0_rev4-x86_64_pc_windows_msvc/OCCT-8_0_0/`:

- `LICENSE_LGPL_21.txt` — GNU Lesser General Public License version 2.1 (the OCCT base license).
- `OCCT_LGPL_EXCEPTION.txt` — "Open CASCADE exception (version 1.0) to GNU LGPL version 2.1": object code (not source) of a "work that uses the Library" may incorporate material from OCCT header files and be distributed "under terms of your choice", provided the supporting documentation gives **prominent notice** that the code "makes use of or is based on facilities provided by the Open CASCADE Technology software."

These files ship inside the cache downloaded by `cadrum`'s build script; they are the canonical license texts for the exact OCCT revision in use.

### 3.3 LGPL-2.1 obligations (facts)

- LGPL-2.1 §6 requires that a user of a *linked work* be able to **relink** the work against a modified version of the OCCT library.
- `cadrum`'s stated compliance path is that it builds OCCT **from source** (`--features source` + `OCCT_ROOT` override), giving end users the object files and instructions to rebuild and relink OCCT. `cadrum` build.rs explicitly documents LGPL-2.1 §2 compliance by shipping only patched/modified OCCT source files rather than the full tree.
- Distribution obligations for a proprietary ZylForge build: provide prominent notice (satisfied by §3.4), offer relink capability (documented path in §4), and retain the license texts alongside the product.

### 3.4 Prominent notice (required by the OCCT exception)

To be included in the ZylForge About/Legal UI and/or installer materials:

> This product uses and is based on facilities provided by the Open CASCADE Technology (OCCT) software, version 8.0.0.
> OCCT is Copyright (c) Open CASCADE S.A.S. and is licensed under the GNU Lesser General Public License version 2.1, with the Open CASCADE LGPL exception version 1.0.
> A copy of the license texts and the source used to build the OCCT components of this product are available on request; see THIRD_PARTY_LICENSES.md.

---

## 4. Relink / Compliance Path

| Step | Detail |
|---|---|
| Rebuild OCCT from source | `cadrum` `source` feature builds OCCT 8.0.0 from the upstream source tarball; `OCCT_ROOT` env override points at a locally rebuilt OCCT. |
| Cache location (build-time) | `target/occt-8_0_0_rev4-x86_64_pc_windows_msvc/` — contains full source + libs. |
| Prebuilt URL override | `CADRUM_PREBUILT_URL` (for vendoring/checksums in CI); `CADRUM_BUNDLE_*` for additional bundled artifacts. |
| Verification | Independent hand-authored AP214 fixtures parse correctly through the linked OCCT; see `docs/architecture/GEOMETRY_TEST_FIXTURES.md`. |

---

## 5. Action Items

| Item | Owner | Gate |
|---|---|---|
| Product/legal sign-off on LGPL-2.1 static-linking distribution policy | Product/Legal | Before GA release |
| Ship `LICENSE_LGPL_21.txt` + `OCCT_LGPL_EXCEPTION.txt` + MIT notice with the installer | Engineering | Before GA release |
| Add the OCCT prominent notice to About/Legal UI | Engineering | Before GA release |
| Vendor + checksum the OCCT tarball in CI | Engineering | P0 |
| Document the relink procedure for downstream users | Engineering | Before GA release |

---

## 6. Microsoft VC++ Runtime (packaging fact, not a license obligation)

- The statically-linked OCCT still depends on the **VC++ runtime DLLs** (`MSVCP140.dll`, `VCRUNTIME140.dll`, `VCRUNTIME140_1.dll`, `api-ms-win-crt-*`).
- **Verified** via `dumpbin /DEPENDENTS` on the release spike exe: these are the only non-system imports.
- Implication: ZylForge installers must either (a) install the VC++ Redistributable, or (b) ship those DLLs — on clean (non-developer) machines this is mandatory, so it must be proven in the Tauri/MSI bundle during P0, not assumed.

---

## 7. Documented Limitations

- This document records facts verified from the pinned crate source, the OCCT prebuilt tarball contents, and the linked binary's import table. It is not a legal review.
- Only the licenses of **linked** third-party components are listed; the workspace's own license (currently `Proprietary`) governs ZylForge-authored code and is out of scope here.
