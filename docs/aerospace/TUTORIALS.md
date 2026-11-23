# ZylForge Aerospace Tutorials — Airfoil & Wing

These tutorials are written for offline use. Every step runs on the local kernel; no
network, account or cloud service is involved. Measures are **geometric facts**
(section area, thickness, camber, closed trailing edge), not aerodynamic predictions.

---

## Tutorial 1 — Generate and inspect a NACA 2412 section

**Goal:** produce a watertight wing segment and read its real dimensions.

1. Open the Modelling panel and choose **Airfoil**.
2. Enter thickness `12`, camber `2`, camber position `40`, chord `150`, span `600`,
   points per surface `60`.
3. Press **Plan**, review the summary, then **Approve & execute**.
4. Select the new feature in **Feature history**. The editor shows the airfoil
   parameters — thickness, camber, camber position, chord, span, points.
5. Change thickness to `15` and press **Apply & regenerate**. The volume grows; the
   feature is still an airfoil, not a frozen polygon.

**What to expect**

- The section is ≈ 12% thick and ≈ 2% cambered at 40% chord.
- The trailing edge is closed (the four-digit polynomial ends at zero thickness).
- The volume equals section area × span; the kernel measures it after execution.

---

## Tutorial 2 — Compare a symmetric and a cambered section

1. Build `NACA 0012` (camber `0`) with chord `100`, span `40`.
2. Author a second airfoil with camber `2` and position `40`, same chord and span.
3. Open **Feature history** and compare the two volumes.

**What to expect:** the cambered section is slightly larger in area, but its maximum
thickness is still 12% of chord. Camber shifts the section, it does not thicken it.

---

## Tutorial 3 — Five-digit section (NACA 23012)

**Goal:** use the published standard five-digit camber line.

1. Choose **Airfoil 5**.
2. Design lift coefficient `0.3`, camber station `15%`, thickness `12`, chord `150`,
   span `600`.
3. Plan and execute.

**What to expect:** designation `NACA 23012`. Only the published 5/10/15/20/25%
camber stations are accepted; a station such as 12.5% is refused instead of
approximated. Reflexed camber (`Q = 1`) is not implemented.

---

## Tutorial 4 — Build a tapered wing

**Goal:** loft two different sections into a real wing solid.

1. Choose **Wing**.
2. Root: thickness `12`, camber `2` at `40%`, chord `300`.
3. Tip: thickness `9`, camber `0`, chord `180`.
4. Span `900`, points `60`, **Ruled loft** on.
5. Plan and execute.

**What to expect:** a lofted solid whose root and tip sections differ in chord and
thickness. The expected volume is the prismatoid estimate
`span/6 × (A_root + 4·A_mid + A_tip)`; the kernel reports the measured value.

---

## Tutorial 5 — Export and re-import a section file

1. With an airfoil selected, use the section panel to **Export .dat**. The file uses
   the Selig format (upper surface trailing edge → leading edge, then lower surface
   leading edge → trailing edge) in millimetres.
2. Edit the file in any text editor if you wish.
3. **Import .dat** parses Selig or Lednicer data into a closed polygon. Malformed
   points, duplicate points and non-finite coordinates are refused with a named
   reason.

**What to expect:** importing the exported file reproduces the same section area
within 1%.

---

## Tutorial 6 — Manufacturing checks

The section panel reports advisory checks:

- **Thin trailing edge** — a closed trailing edge is a real sharp edge. Many
  manufacturing processes need it thickened; that is a design decision, not a bug.
- **Minimum thickness** — compare the section's maximum thickness with the stock or
  process limit you enter.

These checks are configurable warnings. They are **not** a manufacturing release or
a certification.

---

## Honest limits

- Geometry only: no lift, drag, moment or structural analysis is claimed.
- Four-digit and standard five-digit families only. Six-series, reflexed five-digit
  and arbitrary coordinate sections are not implemented.
- Chord runs along +X, thickness along +Y, span along +Z. Angle of attack, twist,
  sweep and dihedral are not yet modelled.
