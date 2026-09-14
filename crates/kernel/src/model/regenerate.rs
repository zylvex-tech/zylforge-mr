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
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateCylinder { r_mm: r, h_mm: h },
            ))
        }
        FeatureKind::TranslateBody => {
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::TranslateActive {
                    dx_mm: dx,
                    dy_mm: dy,
                    dz_mm: dz,
                },
            ))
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
            Ok(ExecutionIntent::Operation(
                PlannedOperation::ChamferActive {
                    distance_mm: distance,
                    edges,
                },
            ))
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
        FeatureKind::RevolvePath => {
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            let ox = resolve_role(model, &feature.id, &feature.parameters, "axis_ox")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "axis_oy")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "axis_oz")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "axis_dx")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "axis_dy")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "axis_dz")?;
            let angle = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::RevolveActive {
                    profile,
                    axis_origin: [ox, oy, oz],
                    axis_direction: [dx, dy, dz],
                    angle_rad: angle,
                },
            ))
        }
        FeatureKind::HoleBody => {
            let px = resolve_role(model, &feature.id, &feature.parameters, "pos_x")?;
            let py = resolve_role(model, &feature.id, &feature.parameters, "pos_y")?;
            let pz = resolve_role(model, &feature.id, &feature.parameters, "pos_z")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dir_x")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dir_y")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dir_z")?;
            let radius = resolve_role(model, &feature.id, &feature.parameters, "radius_mm")?;
            let depth = resolve_role(model, &feature.id, &feature.parameters, "depth_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::HoleActive {
                position: [px, py, pz],
                direction: [dx, dy, dz],
                radius_mm: radius,
                depth_mm: depth,
            }))
        }
        FeatureKind::ShellBody => {
            let thickness = resolve_role(model, &feature.id, &feature.parameters, "thickness_mm")?;
            let mut open_face_ids = Vec::new();
            let mut i = 0;
            loop {
                let role = format!("face_{i}");
                match resolve_role(model, &feature.id, &feature.parameters, &role) {
                    Ok(id) => open_face_ids.push(id as u64),
                    Err(_) => break,
                }
                i += 1;
            }
            Ok(ExecutionIntent::Operation(PlannedOperation::ShellActive {
                thickness_mm: thickness,
                open_face_ids,
            }))
        }
        FeatureKind::DraftAngle => {
            // Draft angle is now implemented via BRepOffsetAPI_DraftAngle
            // in the cadrum C++ bridge. Extract parameters and build the planned op.
            let face_ids: Vec<u64> = feature
                .parameters
                .iter()
                .filter(|(k, _)| k.starts_with("face_"))
                .filter_map(|(_, v)| {
                    if let ParameterValue::Literal { number } = v {
                        Some(*number as u64)
                    } else {
                        None
                    }
                })
                .collect();
            let angle_rad = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            let pdx = resolve_role(model, &feature.id, &feature.parameters, "pull_dir_x")?;
            let pdy = resolve_role(model, &feature.id, &feature.parameters, "pull_dir_y")?;
            let pdz = resolve_role(model, &feature.id, &feature.parameters, "pull_dir_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::DraftAngle {
                face_ids,
                angle_rad,
                pull_direction: [pdx, pdy, pdz],
            }))
        }
        FeatureKind::RectPattern => {
            let d1x = resolve_role(model, &feature.id, &feature.parameters, "dir1_x")?;
            let d1y = resolve_role(model, &feature.id, &feature.parameters, "dir1_y")?;
            let d1z = resolve_role(model, &feature.id, &feature.parameters, "dir1_z")?;
            let c1 = resolve_role(model, &feature.id, &feature.parameters, "count_1")?;
            let s1 = resolve_role(model, &feature.id, &feature.parameters, "spacing_1")?;
            let direction_2 = match resolve_role(model, &feature.id, &feature.parameters, "dir2_x")
            {
                Ok(x) => {
                    let y = resolve_role(model, &feature.id, &feature.parameters, "dir2_y")?;
                    let z = resolve_role(model, &feature.id, &feature.parameters, "dir2_z")?;
                    Some([x, y, z])
                }
                Err(_) => None,
            };
            let count_2 = resolve_role(model, &feature.id, &feature.parameters, "count_2")
                .ok()
                .map(|v| v as u32);
            let spacing_2 = resolve_role(model, &feature.id, &feature.parameters, "spacing_2").ok();
            Ok(ExecutionIntent::Operation(
                PlannedOperation::RectPatternActive {
                    direction_1: [d1x, d1y, d1z],
                    count_1: c1 as u32,
                    spacing_1_mm: s1,
                    direction_2,
                    count_2,
                    spacing_2_mm: spacing_2,
                },
            ))
        }
        FeatureKind::CircPattern => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "axis_dx")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "axis_dy")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "axis_dz")?;
            let count = resolve_role(model, &feature.id, &feature.parameters, "count")?;
            let angle = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CircPatternActive {
                    axis_origin: [ox, oy, oz],
                    axis_direction: [dx, dy, dz],
                    count: count as u32,
                    angle_rad: angle,
                },
            ))
        }
        FeatureKind::MirrorBody => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let nx = resolve_role(model, &feature.id, &feature.parameters, "normal_x")?;
            let ny = resolve_role(model, &feature.id, &feature.parameters, "normal_y")?;
            let nz = resolve_role(model, &feature.id, &feature.parameters, "normal_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::MirrorActive {
                plane_origin: [ox, oy, oz],
                plane_normal: [nx, ny, nz],
            }))
        }
        FeatureKind::WorkPlane => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let nx = resolve_role(model, &feature.id, &feature.parameters, "normal_x")?;
            let ny = resolve_role(model, &feature.id, &feature.parameters, "normal_y")?;
            let nz = resolve_role(model, &feature.id, &feature.parameters, "normal_z")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateWorkPlane {
                    origin: [ox, oy, oz],
                    normal: [nx, ny, nz],
                },
            ))
        }
        FeatureKind::WorkAxis => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dir_dx")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dir_dy")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dir_dz")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateWorkAxis {
                    origin: [ox, oy, oz],
                    direction: [dx, dy, dz],
                },
            ))
        }
        FeatureKind::PrimitiveSphere => {
            let r_mm = resolve_role(model, &feature.id, &feature.parameters, "r_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateSphere {
                r_mm,
            }))
        }
        FeatureKind::PrimitiveCone => {
            let r1_mm = resolve_role(model, &feature.id, &feature.parameters, "r1_mm")?;
            let r2_mm = resolve_role(model, &feature.id, &feature.parameters, "r2_mm")?;
            let h_mm = resolve_role(model, &feature.id, &feature.parameters, "h_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateCone {
                r1_mm,
                r2_mm,
                h_mm,
            }))
        }
        FeatureKind::PrimitiveTorus => {
            let r_major_mm = resolve_role(model, &feature.id, &feature.parameters, "r_major_mm")?;
            let r_minor_mm = resolve_role(model, &feature.id, &feature.parameters, "r_minor_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateTorus {
                r_major_mm,
                r_minor_mm,
            }))
        }
        FeatureKind::ScaleBody => {
            let factor = resolve_role(model, &feature.id, &feature.parameters, "factor")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::ScaleActive {
                factor,
            }))
        }
        FeatureKind::RotateBody => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "axis_dx")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "axis_dy")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "axis_dz")?;
            let angle_rad = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::RotateActive {
                axis_origin: [ox, oy, oz],
                axis_direction: [dx, dy, dz],
                angle_rad,
            }))
        }
        FeatureKind::OffsetBody => {
            let offset_mm = resolve_role(model, &feature.id, &feature.parameters, "offset_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::OffsetActive {
                offset_mm,
            }))
        }
        FeatureKind::SewBody => {
            let tolerance_mm =
                resolve_role(model, &feature.id, &feature.parameters, "tolerance_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::SewActive {
                tolerance_mm,
            }))
        }
        FeatureKind::CleanBody => Ok(ExecutionIntent::Operation(PlannedOperation::CleanActive)),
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
