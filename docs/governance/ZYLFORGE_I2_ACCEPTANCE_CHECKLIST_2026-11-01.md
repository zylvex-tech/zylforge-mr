# ZylForge — Owner Acceptance Checklist (build of 2026-11-01)

Run against the freshly restaged installer (see the wave report for the SHA).
Each item promotes registry rows toward RUNTIME_VERIFIED. Times are generous
first-run estimates.

## 1. Modelling core (from W-1/W-2, still pending)

- [ ] **Thread** (~10 min): Workbench → Modelling Operations → Thread. With the
      cylinder feature present, set radius/pitch/height — the **amber helix
      preview** now draws the exact sweep path over the viewport before you
      approve. Then rebuild a fresh cylinder first (new feature id), run
      Thread, check the volume band moves UP slightly and watertight reads yes.
- [ ] **explain_model via Ollama** (~5 min): start Ollama, Settings → AI →
      local-ollama, ask the AI Engineer to explain the current model. (DeepSeek
      also works now — see §3.)
- [ ] **Badge claim/verify** (~5 min): Learning Studio → complete a sketch
      lesson → **Claim your kernel-witnessed badge**. The issued badge now
      states its evidence kind: sketch lessons witness YOUR validated geometry
      (canonical document state is inside the signature); modelling lessons
      honestly say "lesson completion record". Verify offline.
- [ ] **Save/reopen** (~10 min): build → save → close → reopen → regenerate.

## 2. Wave I-1 features (conversion, drawings, proof, learning)

- [ ] **Conversion** (~10 min): Workbench → Format Conversion & Drawing DXF →
      convert a STEP to IGES and to STL; check the report line (volume must
      equal the source's measured volume) and the files on disk.
- [ ] **Drawing DXF** (~5 min): same panel → Drawing → DXF; open the output in
      any 2D CAD; check the FRONT/TOP/RIGHT/ISO/SECTIONS layers.
- [ ] **Proof of Geometry** (~5 min): load a model → Prove this model → verify;
      then Verify a tampered copy (must read `tampered`).
- [ ] **Learning Studio (new picker)** (~10 min): Education → the Learning
      Studio section now lists ALL FOUR lessons with your progress. Open
      edu-002/003/004 — each routes to its own studio; complete one and
      re-check the picker shows Completed.
- [ ] **Mesh intake (new)** (~5 min): any .stl or .obj on disk → Workbench →
      Load STL/OBJ. The metrics report kernel-verified triangle facts
      (volume/area/watertight). An open mesh is reported NOT watertight —
      that is the honest verdict, not a bug.

## 3. Plan/approve + DeepSeek (new)

- [ ] **Offline plan→approve→build** (~5 min): Workbench → AI & Geometry →
      type `cylinder radius 10 height 30` → Plan operation (no provider
      needed) → review the plan → Approve & build. Kernel-measured volume
      should read ≈ 9,424.78 mm³.
- [ ] **DeepSeek** (~5 min): Settings → AI providers → OpenAI-compatible →
      **Use DeepSeek preset** → paste your API key → Set credential → Test
      connection (verified live against api.deepseek.com during the build).
      With a provider configured, the AI Engineer and any LLM-assisted flows
      use it; the deterministic planner never needs it.

## 4. What to expect (honest limits)

- Lessons 2–4 validate by step progression (no sketch solver) — their badges
  say so on the credential.
- Thread is expensive by nature (one boolean union per turn).
- Mesh intake renders and measures; it does not create B-rep features.
- DWG remains absent (ODA licensing); DXF is the open path.
