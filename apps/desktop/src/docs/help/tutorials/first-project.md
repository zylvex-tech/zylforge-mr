# Your First Project

This tutorial walks through creating and measuring a part in ZylForge.

## Create a part

1. Open the **Engineering Workbench** from the Engineering section.
2. Use **Plan operation** to request a primitive by dimensions — for example a
   box `100 × 50 × 20 mm`.
3. Review the plan, then **Approve & build**. The kernel verifies the approval
   token and executes the operation in an isolated OCCT worker.
4. The confirmed mesh is rendered in the viewport with its provenance record.

> Approval is deliberate by design: nothing is built until you approve, and
> every executed operation is bound to the exact plan you approved.

## Inspect the result

- Use the **model tree** to list faces and edges.
- Select a face or edge to see measured values from the kernel.
- The status panel reports volume, area, and shell validation (watertightness).

## Modify the body

- Request a **translation** to move the active body by a vector.
- Request a **new primitive** to replace the active body in the document.

## Export

- Set an export path and choose **Export STEP** to write a real `.step` file.
- The export is written by the kernel; the interface never pretends an export
  happened that did not.
