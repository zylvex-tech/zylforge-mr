# AI-Assisted Validation

This guide covers how the AI assistant can help with geometry validation: constraint
checking, measurement verification, and error diagnosis.

## Overview

The AI assistant can run validation tools and interpret the results. This is useful
for:

- Quick validation checks without navigating the UI.
- Understanding validation failures.
- Suggesting fixes for failed constraints.

## Running Validation via AI

Ask the AI to validate:

```text
Check if this geometry is watertight.
```

```text
What is the volume of the current body?
```

```text
Validate this geometry against the assignment constraints.
```

The AI invokes the appropriate tools and reports the results.

## Interpreting Results

The AI explains validation results in plain language:

```text
The geometry is watertight (✓) with a volume of 125,000 mm³. All constraints pass.
```

Or:

```text
The geometry is NOT watertight. There are 3 free edges on the bottom face.
This is likely caused by the boolean subtract operation creating a gap.
Try moving the cylinder 0.1 mm further into the base plate.
```

## Error Diagnosis

When validation fails, the AI can help diagnose the issue:

```text
User: Why is the watertight check failing?
AI: Let me inspect the geometry. There are free edges on the bottom face.
    This usually means the boolean subtract didn't fully penetrate the base.
    Try making the cylinder 1 mm taller.
```

## Suggested Fixes

The AI can suggest fixes:

```text
User: The fillet is failing.
AI: The fillet radius (10 mm) is too large for the shortest edge (8 mm).
    Try reducing the radius to 4 mm, or use a chamfer instead.
```

## Batch Validation

Ask the AI to validate all bodies:

```text
Validate all bodies in this document.
```

## Constraint Explanation

Ask the AI to explain constraints:

```text
What does the watertight constraint mean?
```

## Limitations

- The AI relies on engineering facts (volume, topology).
- It cannot "see" the 3D geometry visually.
- Complex spatial issues may require manual inspection.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [AI Actions](/help/ai-guide/actions)
- [Validation](/help/user-guide/validation)

## Media Placeholders

- `ai-validation-check.png` — AI validation check
- `ai-validation-diagnosis.png` — Error diagnosis
- `ai-validation-fix.png` — Suggested fix
