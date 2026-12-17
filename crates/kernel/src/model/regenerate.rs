//! Regeneration-ready planning and execution orchestration.
//!
//! This module provides two layers:
//!
//! 1. **Planning** (`build_plan`): turns a model into an ordered, executable work
//!    list WITHOUT executing anything. It maps each ordered, non-suppressed,
//!    non-blocked feature to an [`ExecutionIntent`] expressed in the kernel's
//!    operation vocabulary ([`crate::plan::PlannedOperation`]). Actual geometry
//!    execution is the job of F2/F3/F4; this module only prepares the
//!    deterministic plan.
//!
//! 2. **Orchestration** (`regenerate_model`): consumes a plan, issues
//!    authenticated approvals through the existing native approval gate, and
//!    executes each intent against a fresh [`crate::plan::GeometryDocument`].
//!    This is the production bridge between persisted Model definitions and real
//!    OCCT geometry — the reopen/regeneration path.
//!
//! Suppressed features are excluded. Features that transitively depend on a
//! suppressed feature are marked `blocked` (they cannot be evaluated) and are not
//! given an intent.

use crate::approval::ApprovalAuthority;
use crate::geometry;
use crate::model::graph::depends_on_any;
use crate::model::parameter::{
    resolve_boolean_role, resolve_edge_set_role, resolve_feature_ref_role, resolve_optional_role,
    resolve_profile_role, resolve_role,
};
use crate::model::{
    Feature, FeatureId, FeatureKind, Model, ModelError, ModelResult, ParameterValue,
};
use crate::plan::{
    execute_feature_with_document, ApprovedOperation, DocumentBody, GeometryDocument,
    OperationPlan, PlannedOperation,
};
use crate::{KernelError, KernelResult};
use std::collections::HashSet;
use std::path::Path;

/// What a regeneration step should do for one feature.
// `Operation` carries a full `PlannedOperation` (three-FaceRef mates made the
// gap large enough for clippy to notice). Boxing it would ripple through every
// construction site for an enum that only lives on the stack during a
// regeneration plan, so the size is accepted deliberately.
#[allow(clippy::large_enum_variant)]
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
            let vector = [dx, dy, dz];
            // CAD-013: the persisted profile is in MODEL space, but the feature
            // still declares the plane it was drawn on — re-check that it really
            // lies there, so a document edited by hand fails as an inconsistent
            // definition instead of silently keeping stale geometry.
            let plane = crate::model::workplane::plane_of(model, &feature.id, &feature.parameters)?;
            if let Some(id) = &plane {
                crate::model::workplane::validate_profile_on_plane(
                    model, &profile, &vector, &id.0,
                )?;
            }
            let plane_feature = plane.map(|id| id.0);
            Ok(ExecutionIntent::Operation(
                PlannedOperation::ExtrudeProfile {
                    profile,
                    vector_mm: vector,
                    plane_feature,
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
        FeatureKind::CutExtrude => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            let vector = [dx, dy, dz];
            // CAD-013: same contract as an extrude — a persisted cutting profile
            // must still lie on the plane it declares.
            let plane = crate::model::workplane::plane_of(model, &feature.id, &feature.parameters)?;
            if let Some(id) = &plane {
                crate::model::workplane::validate_profile_on_plane(
                    model, &profile, &vector, &id.0,
                )?;
            }
            let plane_feature = plane.map(|id| id.0);
            Ok(ExecutionIntent::Operation(PlannedOperation::CutExtrude {
                target_feature: target.0,
                profile,
                vector_mm: vector,
                plane_feature,
            }))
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
            // D3 (SURF-002): the spine_kind role distinguishes the B-spline
            // spine from polyline segments — regeneration rebuilds the spine
            // kind the user approved, never silently flattening a spline.
            let spine_spline = feature
                .parameters
                .get("spine_kind")
                .map(|binding| {
                    crate::model::parameter::resolve_parameter(model, binding)
                        .map(|v| v == 1.0)
                        .unwrap_or(false)
                })
                .unwrap_or(false);
            let intent = if spine_spline {
                PlannedOperation::SweepSpline {
                    profile,
                    spine_points_mm: spine_points,
                }
            } else {
                PlannedOperation::SweepActive {
                    profile,
                    spine_points_mm: spine_points,
                }
            };
            Ok(ExecutionIntent::Operation(intent))
        }
        FeatureKind::OffsetFacePlanar => {
            let px = resolve_role(model, &feature.id, &feature.parameters, "plane_px")?;
            let py = resolve_role(model, &feature.id, &feature.parameters, "plane_py")?;
            let pz = resolve_role(model, &feature.id, &feature.parameters, "plane_pz")?;
            let nx = resolve_role(model, &feature.id, &feature.parameters, "plane_nx")?;
            let ny = resolve_role(model, &feature.id, &feature.parameters, "plane_ny")?;
            let nz = resolve_role(model, &feature.id, &feature.parameters, "plane_nz")?;
            let tol = resolve_role(model, &feature.id, &feature.parameters, "tol_mm")?;
            let distance = resolve_role(model, &feature.id, &feature.parameters, "distance_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::OffsetFace {
                plane_point_mm: [px, py, pz],
                plane_normal_mm: [nx, ny, nz],
                tol_mm: tol,
                distance_mm: distance,
            }))
        }
        FeatureKind::BsplineTube => {
            let u = resolve_role(model, &feature.id, &feature.parameters, "grid_u")? as u32;
            let v = resolve_role(model, &feature.id, &feature.parameters, "grid_v")? as u32;
            let u_periodic = crate::model::parameter::resolve_parameter(
                model,
                feature.parameters.get("u_periodic").ok_or_else(|| {
                    ModelError::UnresolvedParameter(feature.id.clone(), "u_periodic".into())
                })?,
            )
            .map(|x| x == 1.0)
            .unwrap_or(false);
            let mut points = Vec::with_capacity((u * v) as usize);
            for i in 0..(u as usize * v as usize) {
                let x = resolve_role(
                    model,
                    &feature.id,
                    &feature.parameters,
                    &format!("pt_{i}_x"),
                )?;
                let y = resolve_role(
                    model,
                    &feature.id,
                    &feature.parameters,
                    &format!("pt_{i}_y"),
                )?;
                let z = resolve_role(
                    model,
                    &feature.id,
                    &feature.parameters,
                    &format!("pt_{i}_z"),
                )?;
                points.push([x, y, z]);
            }
            Ok(ExecutionIntent::Operation(PlannedOperation::BsplineSolid {
                u,
                v,
                u_periodic,
                points_mm: points,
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
        FeatureKind::RevolveCutPath => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            let ox = resolve_role(model, &feature.id, &feature.parameters, "axis_ox")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "axis_oy")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "axis_oz")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "axis_dx")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "axis_dy")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "axis_dz")?;
            let angle = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::RevolveCut {
                target_feature: target.0,
                profile,
                axis_origin: [ox, oy, oz],
                axis_direction: [dx, dy, dz],
                angle_rad: angle,
            }))
        }
        FeatureKind::NacaAirfoil => {
            let thickness_pct =
                resolve_role(model, &feature.id, &feature.parameters, "thickness_pct")?;
            let camber_pct = resolve_role(model, &feature.id, &feature.parameters, "camber_pct")?;
            let camber_position_pct = resolve_role(
                model,
                &feature.id,
                &feature.parameters,
                "camber_position_pct",
            )?;
            let chord_mm = resolve_role(model, &feature.id, &feature.parameters, "chord_mm")?;
            let span_mm = resolve_role(model, &feature.id, &feature.parameters, "span_mm")?;
            let points_per_surface = resolve_role(
                model,
                &feature.id,
                &feature.parameters,
                "points_per_surface",
            )?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateNacaAirfoil {
                    thickness_pct,
                    camber_pct,
                    camber_position_pct,
                    chord_mm,
                    span_mm,
                    points_per_surface: points_per_surface.round().max(0.0) as u32,
                },
            ))
        }
        FeatureKind::Naca5DigitAirfoil => {
            let design_lift_coefficient = resolve_role(
                model,
                &feature.id,
                &feature.parameters,
                "design_lift_coefficient",
            )?;
            let camber_position_pct = resolve_role(
                model,
                &feature.id,
                &feature.parameters,
                "camber_position_pct",
            )?;
            let thickness_pct =
                resolve_role(model, &feature.id, &feature.parameters, "thickness_pct")?;
            let chord_mm = resolve_role(model, &feature.id, &feature.parameters, "chord_mm")?;
            let span_mm = resolve_role(model, &feature.id, &feature.parameters, "span_mm")?;
            let points_per_surface = resolve_role(
                model,
                &feature.id,
                &feature.parameters,
                "points_per_surface",
            )?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateNaca5DigitAirfoil {
                    design_lift_coefficient,
                    camber_position_pct,
                    thickness_pct,
                    chord_mm,
                    span_mm,
                    points_per_surface: points_per_surface.round().max(0.0) as u32,
                },
            ))
        }
        FeatureKind::WedgeBody => {
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dx_mm")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dy_mm")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dz_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::CreateWedge {
                dx_mm: dx,
                dy_mm: dy,
                dz_mm: dz,
            }))
        }
        FeatureKind::SweepCutPath => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            // Spine points stored as spine_0_x/y/z, spine_1_x/y/z, ...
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
            if spine_points.len() < 2 {
                return Err(ModelError::V3Schema(format!(
                    "SWEEP_CUT_SPINE_MISSING: feature {} has fewer than two spine points",
                    feature.id.0
                )));
            }
            Ok(ExecutionIntent::Operation(PlannedOperation::SweepCut {
                target_feature: target.0,
                profile,
                spine_points_mm: spine_points,
            }))
        }
        FeatureKind::LoftCutSections => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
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
            Ok(ExecutionIntent::Operation(PlannedOperation::LoftCut {
                target_feature: target.0,
                sections,
                ruled,
            }))
        }
        FeatureKind::RibBody => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let profile = resolve_profile_role(&feature.id, &feature.parameters, "profile")?;
            let vx = resolve_role(model, &feature.id, &feature.parameters, "vec_x")?;
            let vy = resolve_role(model, &feature.id, &feature.parameters, "vec_y")?;
            let vz = resolve_role(model, &feature.id, &feature.parameters, "vec_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::RibActive {
                target_feature: target.0,
                profile,
                vector_mm: [vx, vy, vz],
            }))
        }
        FeatureKind::WebNetwork => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let mut profiles = Vec::new();
            let mut i = 0;
            loop {
                let role = format!("profile_{i}");
                match resolve_profile_role(&feature.id, &feature.parameters, &role) {
                    Ok(profile) => profiles.push(profile),
                    Err(_) => break,
                }
                i += 1;
            }
            let vx = resolve_role(model, &feature.id, &feature.parameters, "vec_x")?;
            let vy = resolve_role(model, &feature.id, &feature.parameters, "vec_y")?;
            let vz = resolve_role(model, &feature.id, &feature.parameters, "vec_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::WebActive {
                target_feature: target.0,
                profiles,
                vector_mm: [vx, vy, vz],
            }))
        }
        FeatureKind::HelicalThreadRidge => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let radius = resolve_role(model, &feature.id, &feature.parameters, "radius_mm")?;
            let pitch = resolve_role(model, &feature.id, &feature.parameters, "pitch_mm")?;
            let height = resolve_role(model, &feature.id, &feature.parameters, "height_mm")?;
            let depth = resolve_role(model, &feature.id, &feature.parameters, "ridge_depth_mm")?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::HelicalThread {
                    target_feature: target.0,
                    radius_mm: radius,
                    pitch_mm: pitch,
                    height_mm: height,
                    ridge_depth_mm: depth,
                },
            ))
        }
        FeatureKind::SplitBody => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let ox = resolve_role(model, &feature.id, &feature.parameters, "plane_origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "plane_origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "plane_origin_z")?;
            let nx = resolve_role(model, &feature.id, &feature.parameters, "plane_normal_x")?;
            let ny = resolve_role(model, &feature.id, &feature.parameters, "plane_normal_y")?;
            let nz = resolve_role(model, &feature.id, &feature.parameters, "plane_normal_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::SplitBody {
                target_feature: target.0,
                plane_origin: [ox, oy, oz],
                plane_normal: [nx, ny, nz],
            }))
        }
        FeatureKind::PathPattern => {
            let target =
                resolve_feature_ref_role(model, &feature.id, &feature.parameters, "target")?;
            let mut points = Vec::new();
            let mut index = 0;
            loop {
                let rx = format!("path_{index}_x");
                let ry = format!("path_{index}_y");
                let rz = format!("path_{index}_z");
                match (
                    resolve_optional_role(model, &feature.id, &feature.parameters, &rx),
                    resolve_optional_role(model, &feature.id, &feature.parameters, &ry),
                    resolve_optional_role(model, &feature.id, &feature.parameters, &rz),
                ) {
                    (Ok(Some(x)), Ok(Some(y)), Ok(Some(z))) => {
                        points.push([x, y, z]);
                        index += 1;
                    }
                    _ => break,
                }
            }
            Ok(ExecutionIntent::Operation(
                PlannedOperation::PathPatternActive {
                    target_feature: target.0,
                    path_points_mm: points,
                },
            ))
        }
        // Assembly operations
        FeatureKind::InsertComponent { feature_id } => Ok(ExecutionIntent::Operation(
            PlannedOperation::InsertComponent {
                feature_id: feature_id.clone(),
                placement: None,
                fixed: false,
            },
        )),

        // A mate's faces are stored on the kind itself. Rebuilding them from
        // the feature id and its parameters used to invent two component ids
        // that no assembly contained, so re-generation mated the wrong parts.
        FeatureKind::MateCoincident { face_a, face_b } => Ok(ExecutionIntent::Operation(
            PlannedOperation::MateCoincident {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
        )),
        FeatureKind::MateParallel { face_a, face_b } => {
            Ok(ExecutionIntent::Operation(PlannedOperation::MateParallel {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            }))
        }
        FeatureKind::MatePerpendicular { face_a, face_b } => Ok(ExecutionIntent::Operation(
            PlannedOperation::MatePerpendicular {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
        )),
        FeatureKind::MateDistance { face_a, face_b, .. } => {
            let distance_mm = resolve_role(model, &feature.id, &feature.parameters, "distance_mm")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::MateDistance {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                distance_mm,
            }))
        }
        FeatureKind::MateAngle { face_a, face_b, .. } => {
            let angle_rad = resolve_role(model, &feature.id, &feature.parameters, "angle_rad")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::MateAngle {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                angle_rad,
            }))
        }
        // Phase 1 mates. Face refs (and the plane/tabs/center) live on the
        // kind, exactly like the original five - resolving them from
        // parameters once mated the wrong parts when ids shifted.
        FeatureKind::MateFixed { component } => {
            Ok(ExecutionIntent::Operation(PlannedOperation::MateFixed {
                component: component.clone(),
            }))
        }
        FeatureKind::MateLock { face_a, face_b, .. } => {
            // The offset is re-read from the parameter roles, exactly like
            // MateDistance re-reads distance_mm: the role binding is what a
            // user edit changes, so regeneration follows it.
            let x = resolve_role(model, &feature.id, &feature.parameters, "offset_x")?;
            let y = resolve_role(model, &feature.id, &feature.parameters, "offset_y")?;
            let z = resolve_role(model, &feature.id, &feature.parameters, "offset_z")?;
            Ok(ExecutionIntent::Operation(PlannedOperation::MateLock {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                offset_mm: [x, y, z],
            }))
        }
        FeatureKind::MateConcentric { face_a, face_b } => Ok(ExecutionIntent::Operation(
            PlannedOperation::MateConcentric {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
        )),
        FeatureKind::MateSymmetric {
            face_a,
            face_b,
            plane,
        } => Ok(ExecutionIntent::Operation(
            PlannedOperation::MateSymmetric {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                plane: plane.clone(),
            },
        )),
        FeatureKind::MateWidth {
            tab_a,
            tab_b,
            center,
        } => Ok(ExecutionIntent::Operation(PlannedOperation::MateWidth {
            tab_a: tab_a.clone(),
            tab_b: tab_b.clone(),
            center: center.clone(),
        })),
        FeatureKind::HoleBody => {
            let px = resolve_role(model, &feature.id, &feature.parameters, "pos_x")?;
            let py = resolve_role(model, &feature.id, &feature.parameters, "pos_y")?;
            let pz = resolve_role(model, &feature.id, &feature.parameters, "pos_z")?;
            let dx = resolve_role(model, &feature.id, &feature.parameters, "dir_x")?;
            let dy = resolve_role(model, &feature.id, &feature.parameters, "dir_y")?;
            let dz = resolve_role(model, &feature.id, &feature.parameters, "dir_z")?;
            let radius = resolve_role(model, &feature.id, &feature.parameters, "radius_mm")?;
            let depth = resolve_role(model, &feature.id, &feature.parameters, "depth_mm")?;
            let through_all = matches!(
                resolve_optional_role(model, &feature.id, &feature.parameters, "through_all"),
                Ok(Some(v)) if v != 0.0
            );
            Ok(ExecutionIntent::Operation(PlannedOperation::HoleActive {
                position: [px, py, pz],
                direction: [dx, dy, dz],
                radius_mm: radius,
                depth_mm: depth,
                through_all,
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
            // CAD-013: a mirror that names a work plane must still mirror
            // across THAT plane's frame — a hand-edited origin/normal is
            // refused instead of mirrored.
            let plane = crate::model::workplane::plane_of(model, &feature.id, &feature.parameters)?;
            if let Some(id) = &plane {
                crate::model::workplane::verify_mirror_on_plane(
                    model,
                    [ox, oy, oz],
                    [nx, ny, nz],
                    &id.0,
                )?;
            }
            Ok(ExecutionIntent::Operation(PlannedOperation::MirrorActive {
                plane_origin: [ox, oy, oz],
                plane_normal: [nx, ny, nz],
                plane_feature: plane.map(|p| p.0),
            }))
        }
        FeatureKind::WorkPlane => {
            let ox = resolve_role(model, &feature.id, &feature.parameters, "origin_x")?;
            let oy = resolve_role(model, &feature.id, &feature.parameters, "origin_y")?;
            let oz = resolve_role(model, &feature.id, &feature.parameters, "origin_z")?;
            let nx = resolve_role(model, &feature.id, &feature.parameters, "normal_x")?;
            let ny = resolve_role(model, &feature.id, &feature.parameters, "normal_y")?;
            let nz = resolve_role(model, &feature.id, &feature.parameters, "normal_z")?;
            // CAD-013: if this plane declares an offset derivation, re-derive it
            // and prove the persisted origin/normal still agree. A document whose
            // plane was edited by hand is an inconsistent definition, and an
            // inconsistent definition must not regenerate into geometry.
            crate::model::workplane::verify_work_plane(model, &feature.id)?;
            let offset_mm =
                crate::model::workplane::offset_of(model, &feature.id, &feature.parameters)?;
            let support_plane =
                crate::model::workplane::support_of(model, &feature.id, &feature.parameters)?;
            Ok(ExecutionIntent::Operation(
                PlannedOperation::CreateWorkPlane {
                    origin: [ox, oy, oz],
                    normal: [nx, ny, nz],
                    offset_mm,
                    support_plane,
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

// ===========================================================================
// Regeneration orchestration
// ===========================================================================

/// The result of a successful model regeneration.
#[derive(Debug)]
pub struct RegenerationResult {
    /// The regenerated geometry document with all bodies and active body set.
    pub document: GeometryDocument,
}

/// Regenerate a full [`GeometryDocument`] from a persisted [`Model`].
///
/// This is the production reopen path: deserialise a v3 document into a Model,
/// then call this function to obtain real OCCT geometry with feature attribution
/// preserved. Every execution step goes through the authenticated approval gate
/// — no bypass is possible.
///
/// **Fail-closed**: if ANY required feature fails — missing import file,
/// approval rejection, geometry execution error, or inconsistent model
/// state — the entire regeneration returns `Err`. Callers must never
/// receive a partially regenerated [`GeometryDocument`] as a success.
///
/// # Arguments
///
/// * `model` — the persisted model definition (typically from `from_v3_document`).
/// * `authority` — the native process-local approval authority.
///
/// # Returns
///
/// `Ok(RegenerationResult)` only when every intent in the plan executed
/// successfully. `Err(KernelError)` with the failing feature ID and context.
pub fn regenerate_model(
    model: &Model,
    authority: &ApprovalAuthority,
) -> KernelResult<RegenerationResult> {
    let plan = build_plan(model).map_err(|e| KernelError::Planning(e.to_string()))?;
    let mut doc = GeometryDocument::default();

    for (feature_id, intent) in &plan.intents {
        let feature = model
            .features
            .iter()
            .find(|f| &f.id == feature_id)
            .ok_or_else(|| {
                KernelError::Planning(format!(
                "regeneration: plan references feature {feature_id} which is absent from the model \
                 — corrupted or inconsistent persisted state"
            ))
            })?;

        match intent {
            ExecutionIntent::ImportStep { path } => {
                let body = execute_import_step(feature_id, path, feature)?;
                doc.set_active(body);
            }
            ExecutionIntent::Operation(operation) => {
                match &operation {
                    // WorkPlane and WorkAxis are metadata-only: no geometry produced.
                    PlannedOperation::CreateWorkPlane { .. }
                    | PlannedOperation::CreateWorkAxis { .. } => {}
                    _ => {
                        // A boolean's target is the document's ACTIVE body, but
                        // creating the tool body steals activation — in the
                        // natural authoring order (target, tool, boolean) the
                        // active body IS the tool, so the operation would
                        // execute as a self-op: self-Subtract yields no solid,
                        // self-Union/self-Intersect return the tool unchanged
                        // (G1-02 run-1 evidence: 0 solids / 8000 / 8000 mm³).
                        // The op-level tests switch `active_body_id` by hand for
                        // exactly this reason (plan/mod.rs boolean tests); the
                        // model path must do it deterministically instead of
                        // trusting authoring order.
                        if let PlannedOperation::BooleanActive { tool_feature, .. } = &operation {
                            retarget_active_body_off_tool(&mut doc, tool_feature);
                        }
                        if let Err(error) =
                            execute_operation_intent(feature_id, operation, authority, &mut doc)
                        {
                            // A downstream failure (boolean, sweep, worker)
                            // must still name the FEATURE it belongs to — the
                            // feature history shows ids, and an unnamed
                            // geometry error gives the user nothing to act on.
                            let message = error.to_string();
                            if message.contains(&feature_id.0) {
                                return Err(error);
                            }
                            return Err(KernelError::Planning(format!(
                                "feature {feature_id} failed to regenerate: {message}"
                            )));
                        }
                    }
                }
            }
        }
    }

    Ok(RegenerationResult { document: doc })
}

/// Switch the active body off the boolean's own tool feature.
///
/// If the active body is the tool (it was just created, or just re-attributed
/// to the tool feature by a stateful operation), retarget to the most recently
/// created non-tool body so the boolean executes against the intended target.
/// Both authoring orders — tool-first `[tool, target, boolean]` (active already
/// the target, no switch) and natural `[target, tool, boolean]` (active is the
/// tool, switch) — then replay the same geometry. Self-only chains are left
/// untouched: there is no other body to target, so behavior matches the
/// previous code.
fn retarget_active_body_off_tool(doc: &mut GeometryDocument, tool_feature: &str) {
    let active_is_tool = doc
        .active_body_id
        .as_ref()
        .and_then(|id| doc.bodies.iter().find(|b| &b.id == id))
        .and_then(|b| b.feature_id.as_deref())
        == Some(tool_feature);
    if !active_is_tool {
        return;
    }
    if let Some(target) = doc
        .bodies
        .iter()
        .rev()
        .find(|b| b.feature_id.as_deref() != Some(tool_feature))
    {
        doc.active_body_id = Some(target.id.clone());
    }
}

/// Load a STEP file and produce a [`DocumentBody`] with feature attribution.
fn execute_import_step(
    feature_id: &FeatureId,
    path: &str,
    _feature: &Feature,
) -> KernelResult<DocumentBody> {
    let step_path = Path::new(path);
    // Read the raw STEP bytes from disk.
    let step_bytes = std::fs::read(step_path).map_err(|e| {
        KernelError::Planning(format!(
            "import step for feature {feature_id}: cannot read {path}: {e}"
        ))
    })?;
    // Parse through the isolated OCCT worker — validates the STEP and measures geometry.
    let shape = geometry::isolated_parser::parse_step_isolated(step_path)?;
    let topo = geometry::topology_summary(&shape);
    Ok(DocumentBody {
        id: format!("import-{feature_id}"),
        label: format!("Import {path}"),
        step_bytes,
        topology_digest: topo.topology_digest,
        body_key: String::new(),
        produced_by_role: None,
        shape,
        feature_id: Some(feature_id.0.clone()),
    })
}

/// Execute a single operation intent through the authenticated approval gate.
fn execute_operation_intent(
    feature_id: &FeatureId,
    operation: &PlannedOperation,
    authority: &ApprovalAuthority,
    doc: &mut GeometryDocument,
) -> KernelResult<()> {
    let request = format!("regenerate feature {feature_id}: {}", operation.summary());
    let plan = OperationPlan::for_operation(operation.clone(), request);
    let token = authority.issue(
        &plan.plan_id,
        &plan.source_intent_hash,
        &plan.geometry_params_hash,
    )?;
    let mut approved = ApprovedOperation::from(&plan);
    approved.approval_token = Some(token);
    execute_feature_with_document(&approved, authority, doc, &feature_id.0)?;
    Ok(())
}
