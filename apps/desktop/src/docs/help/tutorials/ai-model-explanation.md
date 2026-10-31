# AI Model Explanation and the Approval Gate

How the AI Engineer explains your current model — with the kernel as the
only source of geometric truth — and why the AI can never touch your
geometry directly.

## Overview

ZylForge's AI Engineer has a deliberately narrow channel to your model.
It can **read** kernel-measured state (through the explanation pipeline)
and it can **propose** operations — but it can never execute geometry
changes on its own. Every proposed operation passes through the same
human approval + cryptographic gate as a click in the toolbar. This is an
architectural rule, not a prompt: the AI has no code path that mutates
geometry without an approval.

Two features make this real:

1. **Model explanation** (`explain_model`) — a local-LLM-powered
   narration of the current model state, grounded in kernel facts.
2. **The plan → approve → execute loop** — every operation, from any
   source (toolbar, AI, MCP), becomes a *planned operation* with a
   canonical byte encoding; execution requires an approval bound to the
   exact plan bytes.

## Model explanation

### What it does

`explain_model` takes the kernel-measured state of the current model —
body count, volumes, face/edge counts, feature history, capability graph
(which operations are available right now) — and produces a plain-language
explanation via your configured local model provider (e.g. Ollama on
`http://localhost:11434`).

The key property: **the LLM narrates; the kernel measures.** The prompt
hands the model only kernel-derived facts, so the explanation cannot
invent a volume or hallucinate a feature that is not in the history. If
the provider is unreachable, the feature fails honestly rather than
producing a canned paragraph.

### Worked example

1. Build a cylinder (Ø20 × 30). Metrics: 9424.777961 mm³, watertight.
2. Open the AI Engineer panel and ask for a model explanation.
3. The response is grounded in what the kernel reported: one body, that
   volume, those faces, the available operations (e.g. fillet, shell,
   thread — whatever the capability graph currently gates on).

Ask a follow-up that contradicts the kernel ("I have three bodies") and
the grounded prompt prevents agreement — the model only knows what the
kernel said.

### Provider setup

Explanation runs on the providers configured in Settings → AI (an Ollama
local endpoint needs no key; cloud providers use the keys stored in the
OS credential vault). Explanation is read-only — it never needs, and
never receives, write access.

## The approval gate: how every operation runs

Whether you click a button or the AI proposes an operation, the pipeline
is identical:

1. **Plan.** The requested operation is compiled into a canonical byte
   encoding (versioned, length-prefixed, bit-exact f64 parameters). The
   same plan bytes hash identically in the Rust kernel and the
   TypeScript tooling — a cross-language hash-vector test pins this.
2. **Approve.** Execution requires an HMAC approval bound to the exact
   plan bytes. Approval expires. A modified plan invalidates its
   approval — the gate fails closed.
3. **Execute.** The kernel replays the approved plan in the isolated
   worker and re-measures the result.
4. **Attribute.** The result becomes a named feature in the document,
   with provenance the Proof-of-Geometry system can chain to.

The AI sits in front of step 1 only. It can draft plans; it cannot
approve them.

## Why this design

- **Accountability.** A signed approval per operation means the history
  is a chain of custody, not a log of guesses.
- **Safety.** An AI that proposes but cannot execute cannot destroy a
  model — the worst case is a rejected plan.
- **Determinism.** Canonical plan bytes mean the same request replays
  identically across sessions and machines — the foundation for save/
  reopen regeneration and reproducibility.
- **Honesty in scope.** Auto-mode levels (Manual / Assisted /
  Autonomous) change how *plans are drafted*, never whether they are
  approved. Institution and education contexts stay pinned to Manual.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Explanation says the provider is unreachable | Local endpoint down | Start Ollama / check the endpoint in Settings → AI |
| Explanation missing features | The model history is what it is — check the feature panel | Nothing to fix; the kernel truth is authoritative |
| `approval_required` envelope from an MCP tool | By design — MCP proposals execute in-app after approval | Approve in the app and re-run |
| Plan refuses with an unknown-op tag | The plan referenced an operation the kernel does not advertise | Re-plan; the capability graph lists what is available |

## Related pages

- [AI guide](/help/user-guide/ai)
- [Proof of Geometry](/help/tutorials/proof-of-geometry)
- [Modelling operations](/help/user-guide/modelling-operations)
