//! Capability graph: which modelling operations are available given the current model state.
//!
//! This is NOT the dependency graph (that handles ordering for regeneration). This
//! answers "what can the user do NEXT?" by checking preconditions on the model's
//! current feature set. The ModellingPanel uses this to filter its operation dropdown.

use crate::model::{FeatureKind, Model};

/// Evaluate which `FeatureKind` variants are valid next operations given the
/// current model state.
///
/// Stateless operations (those whose parameters are self-contained) are always
/// available. Stateful operations (those that require an existing body to act
/// on) are gated by the model's feature count.
#[allow(clippy::vec_init_then_push)]
pub fn available_operations(model: &Model) -> Vec<FeatureKind> {
    let non_import_count = model
        .features
        .iter()
        .filter(|f| !matches!(f.kind, FeatureKind::ImportStep { .. }))
        .count();

    let has_body = non_import_count > 0;
    let has_multiple_bodies = non_import_count >= 2;

    let mut ops = Vec::new();

    // Always available: primitives and profile-based operations create new
    // geometry from scratch — they don't need an existing body. Reference
    // geometry (work plane/axis) is also stateless.
    ops.push(FeatureKind::PrimitiveBox);
    ops.push(FeatureKind::PrimitiveCylinder);
    ops.push(FeatureKind::PrimitiveSphere);
    ops.push(FeatureKind::PrimitiveCone);
    ops.push(FeatureKind::PrimitiveTorus);
    ops.push(FeatureKind::ExtrudeProfile);
    ops.push(FeatureKind::LoftSections);
    ops.push(FeatureKind::SweepPath);
    ops.push(FeatureKind::BsplineTube);
    ops.push(FeatureKind::RevolvePath);
    ops.push(FeatureKind::WorkPlane);
    ops.push(FeatureKind::WorkAxis);

    // Requires at least one existing body to act upon.
    if has_body {
        ops.push(FeatureKind::OffsetFacePlanar);
        ops.push(FeatureKind::TranslateBody);
        // CutExtrude consumes a persisted target feature/body and a closed
        // profile. It is not the generic two-body Boolean operation. RevolveCut
        // is its rotational counterpart and needs the same precondition.
        ops.push(FeatureKind::CutExtrude);
        ops.push(FeatureKind::RevolveCutPath);
        // PART-013/015: sweep cut and loft cut consume a target feature the
        // same way RevolveCut does.
        ops.push(FeatureKind::SweepCutPath);
        ops.push(FeatureKind::LoftCutSections);
        // PART-022/023: ribs and webs reinforce a target feature by union.
        ops.push(FeatureKind::RibBody);
        ops.push(FeatureKind::WebNetwork);
        // PART-017: the helical thread ridge is a representation feature.
        ops.push(FeatureKind::HelicalThreadRidge);
        // PART-028 (D2-E): split a named body into two addressable pieces.
        ops.push(FeatureKind::SplitBody);
        // PART-036 (D2-F): pattern a named body along a 3D path.
        ops.push(FeatureKind::PathPattern);
        ops.push(FeatureKind::FilletEdges);
        ops.push(FeatureKind::ChamferEdges);
        ops.push(FeatureKind::HoleBody);
        ops.push(FeatureKind::ShellBody);
        ops.push(FeatureKind::DraftAngle);
        ops.push(FeatureKind::RectPattern);
        ops.push(FeatureKind::CircPattern);
        ops.push(FeatureKind::MirrorBody);
        ops.push(FeatureKind::ScaleBody);
        ops.push(FeatureKind::RotateBody);
        ops.push(FeatureKind::OffsetBody);
        ops.push(FeatureKind::SewBody);
        ops.push(FeatureKind::CleanBody);
    }

    // Requires at least two bodies: the active body and a tool body.
    if has_multiple_bodies {
        ops.push(FeatureKind::BooleanBody);
    }

    ops
}

/// Human-readable names for each operation, for IPC/UI display.
pub fn operation_name(kind: &FeatureKind) -> &'static str {
    match kind {
        FeatureKind::ImportStep { .. } => "Import STEP",
        FeatureKind::PrimitiveBox => "Box",
        FeatureKind::PrimitiveCylinder => "Cylinder",
        FeatureKind::TranslateBody => "Translate",
        FeatureKind::ExtrudeProfile => "Extrude",
        FeatureKind::BooleanBody => "Boolean",
        FeatureKind::CutExtrude => "Cut Extrude",
        FeatureKind::RevolveCutPath => "Revolve Cut",
        FeatureKind::WedgeBody => "Wedge",
        FeatureKind::NacaAirfoil => "Airfoil",
        FeatureKind::Naca5DigitAirfoil => "Airfoil 5-digit",
        FeatureKind::SweepCutPath => "Sweep Cut",
        FeatureKind::LoftCutSections => "Loft Cut",
        FeatureKind::RibBody => "Rib",
        FeatureKind::WebNetwork => "Web",
        FeatureKind::HelicalThreadRidge => "Helical Thread",
        FeatureKind::SplitBody => "Split Body",
        FeatureKind::PathPattern => "Path Pattern",
        FeatureKind::FilletEdges => "Fillet",
        FeatureKind::ChamferEdges => "Chamfer",
        FeatureKind::LoftSections => "Loft",
        FeatureKind::SweepPath => "Sweep",
        FeatureKind::OffsetFacePlanar => "Offset Face",
        FeatureKind::BsplineTube => "Spline Tube",
        FeatureKind::RevolvePath => "Revolve",
        FeatureKind::HoleBody => "Hole",
        FeatureKind::ShellBody => "Shell",
        FeatureKind::DraftAngle => "Draft",
        FeatureKind::RectPattern => "Rect Pattern",
        FeatureKind::CircPattern => "Circ Pattern",
        FeatureKind::MirrorBody => "Mirror",
        FeatureKind::WorkPlane => "Work Plane",
        FeatureKind::WorkAxis => "Work Axis",
        FeatureKind::PrimitiveSphere => "Sphere",
        FeatureKind::PrimitiveCone => "Cone",
        FeatureKind::PrimitiveTorus => "Torus",
        FeatureKind::ScaleBody => "Scale",
        FeatureKind::RotateBody => "Rotate",
        FeatureKind::OffsetBody => "Offset",
        FeatureKind::SewBody => "Sew",
        FeatureKind::CleanBody => "Clean",
        FeatureKind::InsertComponent { feature_id: _ } => "Insert Component",
        FeatureKind::MateCoincident {
            face_a: _,
            face_b: _,
        } => "Mate Coincident",
        FeatureKind::MateParallel {
            face_a: _,
            face_b: _,
        } => "Mate Parallel",
        FeatureKind::MatePerpendicular {
            face_a: _,
            face_b: _,
        } => "Mate Perpendicular",
        FeatureKind::MateDistance {
            face_a: _,
            face_b: _,
            distance_mm: _,
        } => "Mate Distance",
        FeatureKind::MateAngle {
            face_a: _,
            face_b: _,
            angle_rad: _,
        } => "Mate Angle",
        FeatureKind::MateFixed { .. } => "Mate Fixed",
        FeatureKind::MateLock { .. } => "Mate Lock",
        FeatureKind::MateConcentric { .. } => "Mate Concentric",
        FeatureKind::MateSymmetric { .. } => "Mate Symmetric",
        FeatureKind::MateWidth { .. } => "Mate Width",
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{FeatureId, Model};

    fn empty_model() -> Model {
        Model::new(crate::model::ModelId::from_string("test"))
    }

    fn model_with_feature(kind: FeatureKind) -> Model {
        let mut m = empty_model();
        let id = format!("f{}", m.features.len());
        m.features
            .push(crate::model::Feature::new(FeatureId::from_string(id), kind));
        m
    }

    #[test]
    fn empty_model_has_only_stateless_operations() {
        let m = empty_model();
        let ops = available_operations(&m);
        assert!(!ops.contains(&FeatureKind::TranslateBody));
        assert!(!ops.contains(&FeatureKind::CutExtrude));
        assert!(!ops.contains(&FeatureKind::BooleanBody));
        assert!(!ops.contains(&FeatureKind::FilletEdges));
        assert!(!ops.contains(&FeatureKind::ChamferEdges));
        assert!(ops.contains(&FeatureKind::PrimitiveBox));
        assert!(ops.contains(&FeatureKind::ExtrudeProfile));
        assert!(ops.contains(&FeatureKind::RevolvePath));
        // Reference geometry is always available.
        assert!(ops.contains(&FeatureKind::WorkPlane));
        assert!(ops.contains(&FeatureKind::WorkAxis));
        // Body-dependent operations are NOT available on empty model.
        assert!(!ops.contains(&FeatureKind::HoleBody));
        assert!(!ops.contains(&FeatureKind::ShellBody));
        assert!(!ops.contains(&FeatureKind::RectPattern));
        assert!(!ops.contains(&FeatureKind::CircPattern));
        assert!(!ops.contains(&FeatureKind::MirrorBody));
    }

    #[test]
    fn model_with_one_body_enables_translate_fillet_chamfer() {
        let m = model_with_feature(FeatureKind::PrimitiveBox);
        let ops = available_operations(&m);
        assert!(ops.contains(&FeatureKind::TranslateBody));
        assert!(ops.contains(&FeatureKind::CutExtrude));
        assert!(ops.contains(&FeatureKind::FilletEdges));
        assert!(ops.contains(&FeatureKind::ChamferEdges));
        // Tier 1 body-dependent operations also available with 1 body.
        assert!(ops.contains(&FeatureKind::HoleBody));
        assert!(ops.contains(&FeatureKind::ShellBody));
        assert!(ops.contains(&FeatureKind::DraftAngle));
        assert!(ops.contains(&FeatureKind::RectPattern));
        assert!(ops.contains(&FeatureKind::CircPattern));
        assert!(ops.contains(&FeatureKind::MirrorBody));
        // Still not enough for boolean (needs 2).
        assert!(!ops.contains(&FeatureKind::BooleanBody));
    }

    #[test]
    fn model_with_two_bodies_enables_boolean() {
        let mut m = model_with_feature(FeatureKind::PrimitiveBox);
        m.features.push(crate::model::Feature::new(
            FeatureId::from_string("f1"),
            FeatureKind::PrimitiveCylinder,
        ));
        let ops = available_operations(&m);
        assert!(ops.contains(&FeatureKind::BooleanBody));
    }

    #[test]
    fn import_only_does_not_enable_body_operations() {
        let m = model_with_feature(FeatureKind::ImportStep {
            path: "test.step".into(),
        });
        let ops = available_operations(&m);
        // Imports don't count as "bodies" for the purpose of translate/boolean/fillet.
        assert!(!ops.contains(&FeatureKind::TranslateBody));
        assert!(!ops.contains(&FeatureKind::CutExtrude));
        assert!(!ops.contains(&FeatureKind::BooleanBody));
        assert!(!ops.contains(&FeatureKind::FilletEdges));
        // Tier 1 body-dependent operations also require real bodies.
        assert!(!ops.contains(&FeatureKind::HoleBody));
        assert!(!ops.contains(&FeatureKind::ShellBody));
        assert!(!ops.contains(&FeatureKind::RectPattern));
        assert!(!ops.contains(&FeatureKind::CircPattern));
        assert!(!ops.contains(&FeatureKind::MirrorBody));
        // But reference geometry is always available.
        assert!(ops.contains(&FeatureKind::WorkPlane));
        assert!(ops.contains(&FeatureKind::WorkAxis));
    }

    #[test]
    fn operation_names_are_non_empty() {
        for kind in FeatureKind::all() {
            assert!(
                !operation_name(&kind).is_empty(),
                "operation_name returned empty for {kind:?}"
            );
        }
    }
}
