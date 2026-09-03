# AI Guide: Introduction

The AI Engineer is a Socratic gatekeeper. It does not build geometry directly;
it turns intent into a precise, executable plan that you approve.

## Why a gate?

Engineering intent is often vague ("make this stronger") and under-specified
("make a bracket"). The gate asks one clarifying question at a time, surfaces
missing parameters, and keeps every requirement numeric with units — so the
kernel never guesses.

## Tool calling

When your intent is a concrete buildable geometry, the model can request a
kernel tool:

- `create_primitive_box` — box of `dx × dy × dz` mm.
- `create_primitive_cylinder` — cylinder of radius `r` mm and height `h` mm.
- `translate_geometry` — rigid move of the active body by a vector.

Each tool call is rendered as an **approval card** with its exact arguments.

## Honesty rules

- The interface may observe and propose; the kernel decides what is true.
- No shape is presented as built unless the kernel executed it under a verified
  approval token.
- Provider provenance is recorded: model, provider, derived-from-model,
  template — so template output is never labelled as model reasoning.

## Next steps

- [Validation basics](/help/concepts/validation-basics) — how the kernel checks
  geometry and results deterministically.
- [Using the assistant](/help/tutorials/ai-assistant) — the step-by-step flow.