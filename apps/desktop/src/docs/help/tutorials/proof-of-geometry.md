# Proof of Geometry: Kernel-Signed Records You Can Verify

How to issue and verify Ed25519-signed Proof-of-Geometry records for your
model — and why the kernel, not the UI, is the root of trust.

## Overview

Every number a CAD system shows you — volume, area, watertightness — is a
claim. Conventional systems render those claims in a UI and leave it at
that. ZylForge takes a different position, which we call **Truth OS**: the
geometry kernel is the root of trust, and its measurements can be bound
into **cryptographically signed records** that anyone can re-verify
independently.

A Proof-of-Geometry (PoG) record is:

- **Kernel-measured** — the volume, watertightness, face count and edge
  count are computed by the same OCCT code path that validates every
  import and operation. The UI never supplies the numbers.
- **Ed25519-signed** — the record carries a signature over its content
  (domain-separated: `zylforge.proof-of-geometry.v1`). Ed25519 is a
  modern signature scheme with fast verification and small signatures.
- **Tamper-evident** — change one bit of the claimed value and
  verification fails with an explicit `TAMPED` verdict.
- **Free-text-free** — claims are a typed enum (`volume_exact_mm3`,
  `watertight`, `face_count`, `edge_count`), not prose. A record cannot
  say anything the kernel did not measure.

## Where to find it

Engineering Workbench → **Proof of Geometry** section:

- **Prove this model** — issues one record per claim for the active body,
  bound to the session model fingerprint.
- The **tamper demo** — edit the claimed value in the record box and hit
  verify: the panel shows the verification failing. This demonstrates the
  anti-fraud property live, on your own machine.

## What a record contains

```
{
  "pog_version": 1,
  "subject":   { "type": "model", "id": "f-mvqnuw85-h29n" },
  "claim":     { "kind": "volume_exact_mm3", "value": 9424.77796076938, "tolerance": 1e-9 },
  "model_fingerprint": "970E39CE…",
  "evidence_chain": [ … ],
  "recorded_at": "2026-10-28T17:12:00Z",
  "signature": "…"
}
```

Reading it:

- **claim.kind** is from the fixed enum — no free text, ever.
- **claim.tolerance** states how tightly the value is bound. An exact
  volume claim carries kernel-exact precision (for a Ø20 × 30 cylinder
  that is π·10²·30 = 9424.77796076938 mm³).
- **model_fingerprint** binds the record to the exact model state; a
  different model verifies against a different fingerprint and fails.
- **evidence_chain** names the kernel operations that produced the
  measured state, so the record is traceable to how the geometry came to
  be.

## Worked example: proving a cylinder

1. Build the cylinder (radius 10, height 30). Metrics show
   9424.777961 mm³.
2. Click **Prove this model**. Four records appear — volume, watertight,
   faces, edges — each signed on issue.
3. Click **Verify** on the volume record: the panel re-checks the
   signature and the claim. Verdict: verified.
4. Now edit the value inside the record box — change `9424.77…` to
   `9424.78…` — and verify again. The verdict flips to **TAMPED**: the
   signature no longer matches the content. This is the whole point: a
   forged number is detectable, by anyone, forever.

## Why this matters

- **Fabrication passports.** Regulatory regimes (e.g. the EU's ESPR
  moving toward digital product passports) increasingly demand provable
  statements about physical artefacts. A PoG record is a provable
  statement about the *geometry* of an artefact, signed at the source.
- **Supply-chain trust.** A supplier can hand a customer a signed record
  instead of a promise; the customer verifies without trusting either.
- **Independent re-verification.** The signature scheme is public. Any
  verifier with the public key and the record can re-check it — the
  original app is not required to trust the numbers.

## Honest boundaries

- A PoG record proves **geometry**: the claimed measurements of the
  model at signing time. It does not certify material, process, or
  intent — those are different attestations.
- Verification requires the signer's public key. The panel obtains it
  from the app; an external verifier uses the same key distributed
  out-of-band.
- Records are local-first. Nothing is uploaded; the chain of custody is
  the record itself plus your file hygiene.

## Related pages

- [Geometry validation](/help/tutorials/geometry-validation)
- [Release certificates](/help/user-guide/release-certificates)
- [Inspecting geometry](/help/tutorials/inspecting-geometry)
