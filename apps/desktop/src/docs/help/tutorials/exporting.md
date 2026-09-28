# Exporting Tutorial

This tutorial covers exporting geometry from ZylForge: STEP export, release
certificates with Ed25519 signing, batch export, and verifying exported files.

## Overview

ZylForge exports geometry in STEP AP214 format — the industry standard for exchanging
3D geometry between CAD systems. Every export goes through the kernel, which
serialises the B-Rep body into a STEP file. The exported file is self-contained and
can be opened in any CAD application that supports STEP.

For regulated environments, ZylForge also supports **release certificates** — signed
exports that include an Ed25519 digital signature and a QR code containing the release
metadata. A release certificate proves that the geometry was validated, approved, and
signed by an authorised person at a specific point in time.

## Prerequisites

- ZylForge installed and running.
- A project with at least one body.
- For release certificates: an Ed25519 key pair (ZylForge can generate one for you).

## STEP Export Basics

To export the current geometry as a STEP file:

1. Click **File → Export STEP** or press `Ctrl+E`.
2. Choose a filename and location.
3. Click **Save**.

ZylForge writes an AP214-compliant STEP file. The file includes:

- All geometry from the active body.
- Units (millimeters).
- Colours (if set).
- Names (feature labels).

The exported file is typically 10–100× larger than the document file because it
contains the full B-Rep geometry, not just the feature parameters.

### Export Options

The export dialog has several options:

| Option              | Description                                      | Default  |
|---------------------|--------------------------------------------------|----------|
| `format`            | STEP format version                              | AP214    |
| `units`             | Length units                                      | mm       |
| `include_colours`   | Include face/edge colours                        | true     |
| `include_names`     | Include feature names                            | true     |
| `precision`         | Floating-point precision                         | 6 digits |
| `body_selection`    | Which body to export (active, all, or specific)  | active   |

## AP214 Format

ZylForge uses the AP214 (Application Protocol 214) STEP format. AP214 is the most
widely supported STEP format for mechanical engineering. It supports:

- Solid geometry (B-Rep).
- Surface geometry.
- Wireframe geometry.
- Units and tolerances.
- Colours and visual properties.
- Assembly structure (for multi-body exports).

AP214 is preferred over AP203 (the older format) because it includes visual properties
and assembly structure. Most modern CAD applications support AP214.

### AP214 vs AP242

AP242 is a newer STEP format that adds support for:

- GD&T (Geometric Dimensioning and Tolerancing).
- PMI (Product Manufacturing Information).
- Tessellated geometry.

ZylForge does not currently support AP242 export. If you need AP242, export as AP214
and convert using a third-party tool.

## Release Certificates

A release certificate is a signed export that proves the geometry was validated,
approved, and signed at a specific point in time. It is used in regulated environments
where traceability is required.

### Creating a Release Certificate

To create a release certificate:

1. Validate the geometry (see [Validation Tutorial](/help/tutorials/validation)).
2. Ensure all constraints pass.
3. Go to **File → Create Release Certificate**.
4. Fill in the release metadata:
   - **Part number**: A unique identifier for the part.
   - **Revision**: The revision letter or number.
   - **Author**: The person who created the geometry.
   - **Approver**: The person who approved the release.
   - **Notes**: Any additional notes.
5. Click **Sign and Export**.

ZylForge:

1. Runs validation one more time to ensure all constraints pass.
2. Computes the SHA-256 topology digest of the geometry.
3. Creates a release payload with the metadata, validation results, and topology
   digest.
4. Signs the payload with the Ed25519 private key.
5. Embeds the signature in the STEP file as a comment.
6. Generates a QR code containing the release payload.
7. Exports the signed STEP file and the QR code image.

### Verifying a Release Certificate

To verify a release certificate:

1. Open the signed STEP file in ZylForge.
2. Go to **File → Verify Release Certificate**.
3. ZylForge extracts the signature and payload from the STEP file.
4. It verifies the signature using the Ed25519 public key.
5. It recomputes the topology digest and compares it against the payload.
6. The verification result appears:
   - **VALID**: The signature is correct and the geometry has not been modified.
   - **INVALID**: The signature does not match (geometry was modified or signature
     is wrong).
   - **UNVERIFIABLE**: The public key is not available.

You can also verify a release certificate using the standalone `zylforge-verify`
command-line tool (it needs the certificate file too — QR text files work):

```bash
zylforge-verify --key release.pub --certificate cert.json --step signed-part.stp
```

Exit codes (stable, machine-gateable):

- `0`: authentic — safe to machine.
- `10`: signed by an untrusted key.
- `11`: signature invalid (certificate altered).
- `12`: certificate genuine, wrong STEP file.
- `13`: unsupported certificate version.
- `14`: malformed certificate or key.
- `2`: usage error (nothing was verified).

Anything other than `0` means **do not machine**.

### QR Code

The QR code carries the release certificate itself — the exact payload the
kernel's `qr_payload()` / `parse_qr_payload()` round-trip (same data as the
certificate JSON file):

```json
{
  "version": 1,
  "certificate_id": "…",
  "project_id": "…",
  "model_fingerprint": "…",
  "step_bytes": 123456,
  "approver": { "user_id": "…", "role": "…" },
  "constraints": [{ "quantity": "…", "verdict": "…", "value": null, "unit": null }],
  "issued_at": 1757169000,
  "public_key": "…",
  "signature": "…"
}
```

The QR code can be printed on the manufacturing drawing, attached to the physical
part, or included in an email. Anyone with the ZylForge Verify app or a standard
QR code reader can scan it to verify the release.

## Batch Export

To export all bodies in a document:

1. Go to **File → Export All** or press `Ctrl+Shift+E`.
2. Choose an output directory.
3. ZylForge exports each body as a separate STEP file.

The files are named using the pattern `{document-name}_{body-index}.stp`.

### Export with Release Certificates

To create release certificates for all bodies:

1. Go to **File → Release All**.
2. Fill in the shared metadata (part number, revision, author, approver).
3. Click **Sign and Export All**.

ZylForge creates a signed STEP file and QR code for each body.

## Export Validation

ZylForge validates the exported STEP file by re-importing it and comparing the
geometry:

1. The exported STEP file is re-imported into a temporary session.
2. The re-imported geometry is compared against the original geometry.
3. If the geometries match (same topology digest, same volume within tolerance),
   the export is considered valid.
4. If the geometries do not match, a warning is displayed.

This round-trip validation catches STEP export bugs in the kernel.

## Manufacturing Export

When exporting for manufacturing, consider:

- **CNC machining**: Export as STEP AP214. The CNC software will import the STEP file
  and generate toolpaths.
- **3D printing**: Export as STEP AP214, then convert to STL using a slicer. ZylForge
  can also export STL directly (see below).
- **Sheet metal**: Export as STEP AP214. The sheet metal software will unfold the
  geometry.

### STL Export

For 3D printing, ZylForge can export tessellated geometry in STL format:

1. Go to **File → Export STL**.
2. Choose the tessellation quality (coarse, medium, fine).
3. Click **Export**.

The tessellation quality controls the number of triangles:

| Quality  | Approximate Triangle Count | File Size |
|----------|---------------------------|-----------|
| Coarse   | 1,000–5,000               | 50–250 KB |
| Medium   | 5,000–50,000              | 250 KB–2 MB |
| Fine     | 50,000–500,000            | 2–20 MB   |

## Sharing Export

When sharing geometry with colleagues or customers:

1. Export as STEP AP214 (the most widely supported format).
2. Include the QR code image for verification.
3. If the recipient uses ZylForge, share the project file
   (`*.zylforge.json`) as well so they can see the feature history.

## Verifying Files

To verify an exported STEP file:

1. Open the file in a different CAD application (for example, FreeCAD, SolidWorks,
   CATIA).
2. Check that the geometry looks correct.
3. Measure a few key dimensions to verify they match.

If you have a release certificate, use the verification process described above.

## Export Metadata

The exported STEP file includes metadata in the STEP header:

```text
ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ZylForge Export'),'2;1');
FILE_NAME('bracket-v001.stp','2026-09-06T14:30:00',('Jane Doe'),(''),'ZylForge','','');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));
ENDSEC;
```

This metadata includes:

- The export timestamp.
- The author name.
- The application name (ZylForge).

## Education Exports

In the education context, exports are used for:

- **Student submissions**: Students export their work as STEP files for grading.
- **Portfolio showcase**: Students include exported geometry in their portfolios.
- **Instructor review**: Instructors open exported files to review student work.
- **Provenance tracking**: The export includes the student's provenance attestation.

See the [Student Assignments](/help/education/student-assignments) article for
details.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Validation Tutorial](/help/tutorials/validation)
- [Release Certificate Reference](/help/documentation/engineering)
- [User Guide: CAD](/help/user-guide/cad)
- [Troubleshooting: Validation](/help/troubleshooting/validation)
