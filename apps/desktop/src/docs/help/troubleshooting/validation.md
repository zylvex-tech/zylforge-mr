# Validation Troubleshooting

This guide covers validation issues and their solutions.

## Watertight Check Fails

**Symptom**: `watertight = false`.

**Cause**: The boundary has gaps (free edges).

**Solutions**:

1. Run **Tools → Inspect → Free Edges** to find the gaps.
2. If the gaps are from a boolean operation, adjust the tool body to ensure full
   penetration.
3. If the gaps are from an import, re-import with a different tolerance.
4. Use **Tools → Repair → Close Gaps** for small gaps.

## Volume Mismatch

**Symptom**: Measured volume doesn't match expected.

**Cause**: Geometry is different from expected.

**Solutions**:

1. Check the feature history for errors.
2. Verify each feature's parameters.
3. Check for degenerate geometry (collapsed edges/faces).

## Face Count Wrong

**Symptom**: `face_count` constraint fails.

**Cause**: Fillet/chamfer added unexpected faces.

**Solutions**:

1. Run **Tools → Inspect → Topology Summary**.
2. Check if fillet/chamfer created extra faces.
3. Adjust fillet/chamfer parameters.

## Edge Count Wrong

**Symptom**: `edge_count` constraint fails.

**Cause**: Complex geometry has more edges than expected.

**Solutions**:

1. Run **Tools → Inspect → Topology Summary**.
2. Check for degenerate edges.
3. Simplify the geometry.

## Bounding Box Wrong

**Symptom**: `bbox_*` constraints fail.

**Cause**: Geometry extends beyond expected bounds.

**Solutions**:

1. Run **Tools → Measure → Bounding Box**.
2. Check for geometry extending beyond expected dimensions.
3. Adjust feature parameters.

## Custom Constraint Fails

**Symptom**: A custom constraint expression fails.

**Cause**: The expression doesn't match the actual geometry.

**Solutions**:

1. Check the expression syntax.
2. Verify the engineering facts.
3. Adjust the constraint or geometry.

## Validation Panel Empty

**Symptom**: The Validation Panel shows no results.

**Cause**: No body is selected or no geometry exists.

**Solutions**:

1. Select a body in the viewport or feature panel.
2. Ensure the feature history produces valid geometry.

## Related Articles

- [Installation Troubleshooting](/help/troubleshooting/installation)
- [Performance Troubleshooting](/help/troubleshooting/performance)
- [AI Troubleshooting](/help/troubleshooting/ai)

## Media Placeholders

- `validation-watertight.png` — Watertight check failure
- `validation-volume.png` — Volume mismatch
- `validation-topology.png` — Topology count mismatch
