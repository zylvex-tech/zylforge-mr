//! Regeneration-ready planning.
//!
//! This module turns a model into an ordered, executable work list WITHOUT
//! executing anything. It maps each ordered, non-suppressed, non-blocked feature to
//! an [`ExecutionIntent`] expressed in the kernel's operation vocabulary
//! ([`crate::plan::PlannedOperation`]). Actual geometry execution is the job of
//! F2/F3/F4; this module only prepares the deterministic plan.
//!
//! Suppressed features are excluded. Features that transitively depend on a
//! suppressed feature are marked `blocked` (they cannot be evaluated) and are not
//! given an intent.

use crate::model::graph::depends_on_any;
use crate::model::parameter::{
    resolve_boolean_role, resolve_edge_set_role, resolve_feature_ref_role, resolve_profile_role,
    resolve_role,
};
use crate::model::{
    Feature, FeatureId, FeatureKind, Model, ModelError, ModelResult, ParameterValue,
};
use crate::plan::PlannedOperation;
use std::collections::HashSet;

/// What a regeneration step should do for one feature.
#[derive(Debug, Clone, PartialEq)]
pub enum ExecutionIntent {
    /// Execute a kernel operation (box / cylinder / translate).
    Operation(PlannedOperation),
    /// Re-import a source STEP file (no operation hash; recoverable event).
    ImportStep { path: String },
}

/// The deterministic regeneration plan for a model.
#[derive(Debug, Clone)]
pub struct RegenerationPlan {
    /// Ordered, executable feature ids (suppressed/blocked excluded).
    pub order: Vec<FeatureId>,
    /// Feature ids excluded because they transitively depend on a suppressed feature.
    pub blocked: Vec<FeatureId>,
    /// (feature_id, intent) in execution order.
    pub intents: Vec<(FeatureId, ExecutionIntent)>,
}

/// Build the regeneration plan for `model`.
pub fn build_plan(model: &Model) -> ModelResult<RegenerationPlan> {
    let suppressed: HashSet<FeatureId> = model
        .features
        .iter()
        .filter(|f| f.suppressed)
        .map(|f| f.id.clone())
        .collect();

    // Features blocked because they depend (transitively) on a suppressed feature.
    let mut blocked = Vec::new();
    for f in &model.features {
        if !f.suppressed && depends_on_any(model, &f.id, &suppressed) {
            blocked.push(f.id.clone());
        }
    }
    let blocked_set: HashSet<FeatureId> = blocked.iter().cloned().collect();

    // Order only the evaluable features (not suppressed, not blocked).
    let evaluable: Vec<Feature> = model
        .features
        .iter()
        .filter(|f| !f.suppressed && !blocked_set.contains(&f.id))
        .cloned()
        .collect();
    let sub_model = Model {
        id: model.id.clone(),
        parameters: model.parameters.clone(),
        features: evaluable,
        imports: model.imports.clone(),
    };
    let order = crate::model::graph::deterministic_order(&sub_model)?;

    let mut intents = Vec::new();
    for fid in &order {
        let feature = model
            .features
            .iter()
            .find(|f| &f.id == fid)
            .expect("ordered id exists in model");
        let intent = feature_intent(model, feature)?;
        intents.push((fid.clone(), intent));
    }

    Ok(RegenerationPlan {
        order,
        blocked,
        intents,
    })
}

/// Map a single feature to its execution intent, resolving its parameters.
fn feature_intent(model: &Model, feature: &Feature) -> ModelResult<ExecutionIntent> {
    match &feature.kind {
        FeatureKind::ImportStep { path } => Ok(ExecutionIntent::ImportStep { path: path.clone() }),
        FeatureKind::PrimitiveBox => {
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateBox {
                dx_mm: dx,
                dy_mm: dy,
                dz_mm: dz,
            }))
        }
        FeatureKind::PrimitiveCylinder => {
            let r = resolve_role(model, &feature.id, &feature.parameters, "r_mm")?;
            let h = resolve_role(model, &feature.id, &feature.parameters, "h_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateCylinder {
                r_mm: r,
                h_mm: h,
            }))
        }
        FeatureKind::TranslateBody => {
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::TranslateActive {
                dx_mm: dx,
                dy_mm: dy,
                dz_mm: dz,
            }))
        }

        // Modelling operations. These resolve to real planned operations, so a saved
        // document can be reopened, re-planned, and HMAC-approved with its
        // parameters fully bound. Execution routing is the remaining step and is
        // named explicitly by `plan::modelling_needs_session`.
        FeatureKind::ExtrudeProfile => {
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::ExtrudeProfile {
                    profile,
                    vector_mm: [dx, dy, dz],
                },
            ))
        }
        FeatureKind::BooleanBody => {
            let kind = resolve_boolean_role(&feature.id, &feature.parameters, "kind")?;
            let tool = resolve_feature_ref_role(model, &feature.id, &feature.parameters, "tool")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::BooleanActive {
                    kind,
                    tool_feature: tool.0,
                },
            ))
        }
        FeatureKind::FilletEdges => {
            let radius = resolve_role(model, &feature.id, &feature.parameters, "radius_mm")?;
            let edges = resolve_edge_set_role(&feature.id, &feature.parameters, "edges")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::FilletActive {
                radius_mm: radius,
                edges,
            }))
        }
        FeatureKind::ChamferEdges => {
            let distance = resolve_role(model, &feature.id, &feature.parameters, "distance_mm")?;
            let edges = resolve_edge_set_role(&feature.id, &feature.parameters, "edges")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::ChamferActive {
                distance_mm: distance,
                edges,
            }))
        }
        FeatureKind::LoftSections => {
            // Loft sections are stored as section_0, section_1, etc.
            let mut sections = Vec::new();
            let mut i = 0;
            loop {
                let role = format!("section_{i}");
                match resolve_profile_role(&feature.id, &feature.parameters, &role) {
                    Ok(profile) => sections.push(profile),
                    Err(_) => break,
                }
                i += 1;
            }
            let ruled = resolve_role(model, &feature.id, &feature.parameters, "ruled")
                .map(|v: f64| v > 0.5)
                .unwrap_or(false);
            Ok(ExecutionIntent::Operation(PlannedOperation::LoftActive {
                sections,
                ruled,
            }))
        }
        FeatureKind::SweepPath => {
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            // Spine points stored as spine_0_x, spine_0_y, spine_0_z, etc.
            let mut spine_points = Vec::new();
            let mut i = 0;
            loop {
                let x_role = format!("spine_{i}_x");
                let y_role = format!("spine_{i}_y");
                let z_role = format!("spine_{i}_z");
                match (
                    resolve_role(model, &feature.id, &feature.parameters, &x_role),
                    resolve_role(model, &feature.id, &feature.parameters, &y_role),
                    resolve_role(model, &feature.id, &feature.parameters, &z_role),
                ) {
                    (Ok(x), Ok(y), Ok(z)) => spine_points.push([x, y, z]),
                    _ => break,
                }
                i += 1;
            }
            Ok(ExecutionIntent::Operation(PlannedOperation::SweepActive {
                profile,
                spine_points_mm: spine_points,
            }))
        }
    }
}

/// Reject a `ParameterValue` that is non-finite (used by callers wanting an early
/// typed error before building an intent). Kept here so the regeneration boundary
/// shares the same finite-number discipline as F9. Non-scalar values validate
/// themselves, which includes their own finiteness checks.
pub fn require_finite(value: &ParameterValue) -> ModelResult<()> {
    match value {
        ParameterValue::Literal { number } => {
            if !number.is_finite() {
                Err(ModelError::NotFinite)
            } else {
                Ok(())
            }
        }
        ParameterValue::Alias { .. } => Ok(()),
        ParameterValue::Profile { value } => value.validate(),
        ParameterValue::EdgeSet { value } => value.validate(),
        ParameterValue::Boolean { .. } | ParameterValue::FeatureRef { .. } => Ok(()),
    }
}
