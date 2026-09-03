# Working with the AI Assistant

The AI Engineer turns a natural-language engineering goal into a precise,
approval-gated geometry operation.

## The flow

1. **Describe the goal** — for example, "create a box 100 x 50 x 20 mm" or
   "create a cylinder with radius 50 mm and height 200 mm".
2. **The model proposes a tool call** — the AI requests a kernel tool such as
   `create_primitive_box`, `create_primitive_cylinder`, or `translate_geometry`
   with concrete parameters.
3. **You approve** — the tool call card shows the exact arguments. Approving
   routes the request to the kernel planner.
4. **The kernel executes** — the plan is bound to an HMAC approval token,
   re-verified on execute, and run in the isolated OCCT worker.
5. **The viewport shows real geometry** — measured, provenance-stamped, not a
   mock.

## Principles

- The AI **proposes**; the kernel **decides**.
- Nothing is built without your explicit approval.
- The AI never claims a shape was built — only the executed kernel result is
  shown as confirmed.

## Translating the active body

After a body exists, you can ask to move it: "translate the active body 100 mm
up". The AI proposes `translate_geometry({dx_mm: 0, dy_mm: 0, dz_mm: 100})`.
On approval, the kernel translates the document's active body in a fresh
isolated worker.

## Next steps

- See [validation basics](/help/concepts/validation-basics) for how kernel
  results are checked deterministically.
- Read [AI guide](/help/ai-guide/introduction) for the full model.
