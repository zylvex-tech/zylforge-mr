//! Geometry pipeline: entity selection, NL intent, plan/validate modelling operations.
//! Telemetry (SYS-001) — events emitted at every lifecycle boundary.

use tauri::State;
use zylforge_kernel::geometry::{EdgeData, FaceData, ShapeHandle};
use zylforge_kernel::telemetry;
use zylforge_kernel::{Event, EventType};

use crate::AppState;

// ---------------------------------------------------------------------------
// Entity selection
// ---------------------------------------------------------------------------

#[derive(serde::Serialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum SelectedEntity {
    Face { id: String, entity: FaceData },
    Edge { id: String, entity: EdgeData },
}

pub fn select_shape_entity(
    shape: Option<&ShapeHandle>,
    kind: &str,
    id: &str,
) -> Result<String, String> {
    let entity_id = id
        .parse::<u64>()
        .map_err(|_| format!("invalid {kind} entity id: {id}"))?;
    let shape = shape.ok_or_else(|| "no STEP shape is loaded".to_string())?;

    let selected = match kind.to_ascii_lowercase().as_str() {
        "face" => shape
            .faces
            .iter()
            .find(|face| face.id == entity_id)
            .cloned()
            .map(|entity| SelectedEntity::Face {
                id: id.to_string(),
                entity,
            }),
        "edge" => shape
            .edges
            .iter()
            .find(|edge| edge.id == entity_id)
            .cloned()
            .map(|entity| SelectedEntity::Edge {
                id: id.to_string(),
                entity,
            }),
        other => return Err(format!("unsupported entity kind: {other}")),
    }
    .ok_or_else(|| format!("{kind} entity {id} is not present in the loaded shape"))?;

    serde_json::to_string(&selected).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn select_entity(
    state: State<'_, AppState>,
    kind: String,
    id: String,
) -> Result<String, String> {
    let loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    select_shape_entity(loaded_shape.as_ref(), &kind, &id)
}

// ---------------------------------------------------------------------------
// NL intent
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn nl_to_intent(state: State<'_, AppState>, prompt: String) -> Result<String, String> {
    let ai = state.ai.lock().map_err(|e| e.to_string())?;
    ai.nl_to_eim(&prompt).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Geometry operation pipeline
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn plan_geometry_operation(
    state: State<'_, AppState>,
    prompt: String,
) -> Result<String, String> {
    // STAGE A (planning): the kernel resolves and validates the operation but
    // issues NO execution authorization. The proposal is registered in the
    // native ledger as Pending; a human decision is required before execution.
    let plan = zylforge_kernel::plan::plan_geometry_operation_unapproved(&prompt)
        .map_err(|e| e.to_string())?;
    {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger.register(plan.clone()).map_err(|e| e.to_string())?;
    }
    telemetry::emit(Event::new(EventType::IntentReceived));
    telemetry::emit(Event::new(EventType::OperationPlanned));
    serde_json::to_string(&plan).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn plan_modelling_operation(
    state: State<'_, AppState>,
    operation: Option<serde_json::Value>,
) -> Result<String, String> {
    let value = operation.ok_or_else(|| "a modelling operation is required".to_string())?;
    let operation: zylforge_kernel::plan::PlannedOperation =
        serde_json::from_value(value).map_err(|e| format!("MODELLING_OPERATION_INVALID: {e}"))?;

    // CAD-013: resolve the work-plane meaning BEFORE the operation is planned and
    // HMAC-bound, so the approval covers the geometry that will actually run.
    // `resolve_plane_attachment` checks an offset plane against its support and
    // bakes an attached sketch profile from plane-local into model space; either
    // failure surfaces here, before the user is asked to approve anything.
    let operation = {
        let model = state
            .session_model
            .lock()
            .map_err(|e| format!("session model unavailable: {e}"))?;
        let resolved =
            zylforge_kernel::model::workplane::resolve_plane_attachment(&operation, &model)
                .map_err(|e| e.to_string())?;
        // CAD-013 (Wave B): a mirror bound to a work plane resolves its plane
        // coordinates from the plane's persisted frame, so the approval and the
        // executed transform carry the real plane geometry.
        zylforge_kernel::model::workplane::resolve_mirror_plane(&resolved, &model)
            .map_err(|e| e.to_string())?
    };

    // Emit intent-received event so the telemetry sink records the incoming plan.
    telemetry::emit(Event::new(EventType::IntentReceived));

    validate_modelling_operation(&operation).inspect_err(|_| {
        telemetry::emit(Event::new(EventType::OperationRejected));
    })?;

    // Assembly operations are validated against the session assembly BEFORE the
    // plan is bound and shown for approval: a mate naming a missing component,
    // an out-of-range mate index, or a duplicate sub-assembly id is refused here
    // instead of after a human approved work the kernel would never do.
    {
        let assembly = state
            .assembly
            .lock()
            .map_err(|e| format!("session assembly unavailable: {e}"))?;
        zylforge_kernel::plan::assembly::validate::validate_operation(&operation, &assembly)
            .map_err(|error| {
                telemetry::emit(Event::new(EventType::OperationRejected));
                format!("ASSEMBLY_OPERATION_INVALID: {error}")
            })?;
    }

    let plan = zylforge_kernel::plan::OperationPlan::for_operation(
        operation,
        "modelling operation authored in the workspace",
    );
    // STAGE A (planning): resolve and register the proposal only. No token is
    // issued here — approve_operation_plan is the human decision boundary.
    {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger.register(plan.clone()).map_err(|e| e.to_string())?;
    }
    telemetry::emit(Event::new(EventType::OperationPlanned));
    serde_json::to_string(&plan).map_err(|e| e.to_string())
}

/// STAGE B (human decision): approve the exact native plan. Returns the same
/// plan with the execution token attached. Only a Pending, unexpired, unchanged
/// plan can be approved.
#[tauri::command]
pub fn approve_operation_plan(
    state: State<'_, AppState>,
    plan_id: String,
) -> Result<String, String> {
    let approved = {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger
            .approve(&plan_id, &state.approval_authority)
            .map_err(|e| e.to_string())?
    };
    // Human approval and the authorization it produces are distinct facts.
    telemetry::emit(Event::new(EventType::HumanApproved));
    telemetry::emit(Event::new(EventType::AuthorizationIssued));
    serde_json::to_string(&approved).map_err(|e| e.to_string())
}

/// STAGE B (human decision): reject the proposal. Terminal — a rejected plan
/// can never be approved or executed, and its pending authorization is cleared.
#[tauri::command]
pub fn reject_operation_plan(
    state: State<'_, AppState>,
    plan_id: String,
) -> Result<String, String> {
    let rejected = {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger.reject(&plan_id).map_err(|e| e.to_string())?
    };
    telemetry::emit(Event::new(EventType::HumanRejected));
    serde_json::to_string(&serde_json::json!({
        "plan_id": plan_id,
        "state": rejected,
    }))
    .map_err(|e| e.to_string())
}

/// Read-only lifecycle status for a native plan (Pending/Approved/Rejected/
/// Consumed), used by the renderer to reflect actual native state.
#[tauri::command]
pub fn operation_plan_status(
    state: State<'_, AppState>,
    plan_id: String,
) -> Result<String, String> {
    let ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
    let state_value = ledger.status(&plan_id);
    serde_json::to_string(&serde_json::json!({
        "plan_id": plan_id,
        "state": state_value,
    }))
    .map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Modelling operation validation
// ---------------------------------------------------------------------------

/// Size guards for direct-modelling / freeform authoring. These bound the
/// renderer-supplied payload before it is hashed into an approval token: a
/// grid larger than this is refused rather than allowed to allocate.
const MAX_BSPLINE_GRID_U: u32 = 64;
const MAX_BSPLINE_GRID_V: u32 = 256;
const MAX_OFFSET_DISTANCE_MM: f64 = 1_000_000.0;
const MAX_COORDINATE_MM: f64 = 1_000_000.0;
const MAX_PLANE_TOLERANCE_MM: f64 = 100.0;

pub fn validate_modelling_operation(
    operation: &zylforge_kernel::plan::PlannedOperation,
) -> Result<(), String> {
    use zylforge_kernel::plan::PlannedOperation as Op;
    match operation {
        Op::ExtrudeProfile { profile, .. } => profile.validate().map_err(|e| e.to_string()),
        Op::CutExtrude {
            target_feature,
            profile,
            vector_mm,
            ..
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "CUT_EXTRUDE_TARGET_MISSING: a cut-extrude must name the target body feature"
                        .into(),
                );
            }
            profile.validate().map_err(|e| e.to_string())?;
            let length_sq = vector_mm[0] * vector_mm[0]
                + vector_mm[1] * vector_mm[1]
                + vector_mm[2] * vector_mm[2];
            if !length_sq.is_finite() || length_sq < 1e-12 {
                return Err(
                    "CUT_EXTRUDE_DEGENERATE_DIRECTION: depth vector must be finite and non-zero"
                        .into(),
                );
            }
            Ok(())
        }
        Op::FilletActive { edges, .. } | Op::ChamferActive { edges, .. } => {
            edges.validate().map_err(|e| e.to_string())
        }
        Op::BooleanActive { tool_feature, .. } => {
            if tool_feature.trim().is_empty() {
                return Err(
                    "BOOLEAN_TOOL_MISSING: a boolean must name the feature supplying its tool body"
                        .into(),
                );
            }
            Ok(())
        }
        Op::LoftActive { sections, .. } => {
            if sections.len() < 2 {
                return Err(
                    "LOFT_REQUIRES_SECTIONS: a loft needs at least 2 cross-sections".into(),
                );
            }
            for (i, profile) in sections.iter().enumerate() {
                profile
                    .validate()
                    .map_err(|e| format!("section {}: {}", i + 1, e))?;
            }
            Ok(())
        }
        Op::SweepActive {
            profile,
            spine_points_mm,
            ..
        } => {
            profile.validate().map_err(|e| e.to_string())?;
            if spine_points_mm.len() < 2 {
                return Err("SWEEP_REQUIRES_SPINE: a sweep needs at least 2 spine points".into());
            }
            Ok(())
        }
        Op::SweepSpline {
            profile,
            spine_points_mm,
            ..
        } => {
            profile.validate().map_err(|e| e.to_string())?;
            if spine_points_mm.len() < 2 {
                return Err(
                    "SWEEP_REQUIRES_SPINE: a spline sweep needs at least 2 spine points".into(),
                );
            }
            Ok(())
        }
        Op::RevolveActive {
            profile,
            axis_direction,
            angle_rad,
            ..
        } => {
            profile.validate().map_err(|e| e.to_string())?;
            let len_sq = axis_direction[0] * axis_direction[0]
                + axis_direction[1] * axis_direction[1]
                + axis_direction[2] * axis_direction[2];
            if len_sq < 1e-6 {
                return Err(
                    "REVOLVE_DEGENERATE_AXIS: axis direction must not be zero-length".into(),
                );
            }
            if !angle_rad.is_finite() || *angle_rad <= 0.0 {
                return Err(
                    "REVOLVE_INVALID_ANGLE: angle must be a positive number in radians".into(),
                );
            }
            Ok(())
        }
        Op::RevolveCut {
            target_feature,
            profile,
            axis_direction,
            angle_rad,
            ..
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "REVOLVE_CUT_TARGET_MISSING: a revolve-cut must name the target body feature"
                        .into(),
                );
            }
            profile.validate().map_err(|e| e.to_string())?;
            let len_sq = axis_direction[0] * axis_direction[0]
                + axis_direction[1] * axis_direction[1]
                + axis_direction[2] * axis_direction[2];
            if len_sq < 1e-6 {
                return Err(
                    "REVOLVE_CUT_DEGENERATE_AXIS: axis direction must not be zero-length".into(),
                );
            }
            if !angle_rad.is_finite() || *angle_rad <= 0.0 {
                return Err(
                    "REVOLVE_CUT_INVALID_ANGLE: angle must be a positive number in radians".into(),
                );
            }
            Ok(())
        }
        Op::CreateWedge {
            dx_mm,
            dy_mm,
            dz_mm,
        } => {
            for (name, v) in [("+x leg", *dx_mm), ("+y leg", *dy_mm), ("height", *dz_mm)] {
                if !v.is_finite() || v <= 0.0 {
                    return Err(format!(
                        "WEDGE_INVALID_DIMENSION: {name} must be a positive finite number"
                    ));
                }
            }
            Ok(())
        }
        Op::SweepCut {
            target_feature,
            profile,
            spine_points_mm,
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "SWEEP_CUT_TARGET_MISSING: a sweep-cut must name the target body feature"
                        .into(),
                );
            }
            profile.validate().map_err(|e| e.to_string())?;
            if spine_points_mm.len() < 2 {
                return Err(
                    "SWEEP_CUT_SPINE_SHORT: a sweep cut needs at least two spine points".into(),
                );
            }
            if spine_points_mm
                .iter()
                .any(|p| p.iter().any(|v| !v.is_finite()))
            {
                return Err(
                    "SWEEP_CUT_SPINE_NONFINITE: every spine coordinate must be finite".into(),
                );
            }
            Ok(())
        }
        Op::LoftCut {
            target_feature,
            sections,
            ..
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "LOFT_CUT_TARGET_MISSING: a loft-cut must name the target body feature".into(),
                );
            }
            if sections.len() < 2 {
                return Err(
                    "LOFT_CUT_REQUIRES_SECTIONS: a loft cut needs at least 2 cross-sections".into(),
                );
            }
            for (i, profile) in sections.iter().enumerate() {
                profile
                    .validate()
                    .map_err(|e| format!("section {}: {}", i + 1, e))?;
            }
            Ok(())
        }
        Op::RibActive {
            target_feature,
            profile,
            vector_mm,
        } => {
            if target_feature.trim().is_empty() {
                return Err("RIB_TARGET_MISSING: a rib must name the target body feature".into());
            }
            profile.validate().map_err(|e| e.to_string())?;
            let length_sq = vector_mm[0] * vector_mm[0]
                + vector_mm[1] * vector_mm[1]
                + vector_mm[2] * vector_mm[2];
            if !length_sq.is_finite() || length_sq < 1e-12 {
                return Err(
                    "RIB_DEGENERATE_THICKNESS: the rib thickness vector must be finite and non-zero"
                        .into(),
                );
            }
            Ok(())
        }
        Op::WebActive {
            target_feature,
            profiles,
            vector_mm,
        } => {
            if target_feature.trim().is_empty() {
                return Err("WEB_TARGET_MISSING: a web must name the target body feature".into());
            }
            if profiles.is_empty() {
                return Err("WEB_REQUIRES_PROFILES: a web needs at least one rib profile".into());
            }
            for (i, profile) in profiles.iter().enumerate() {
                profile
                    .validate()
                    .map_err(|e| format!("profile {}: {}", i + 1, e))?;
            }
            let length_sq = vector_mm[0] * vector_mm[0]
                + vector_mm[1] * vector_mm[1]
                + vector_mm[2] * vector_mm[2];
            if !length_sq.is_finite() || length_sq < 1e-12 {
                return Err(
                    "WEB_DEGENERATE_THICKNESS: the web thickness vector must be finite and non-zero"
                        .into(),
                );
            }
            Ok(())
        }
        Op::HelicalThread {
            target_feature,
            radius_mm,
            pitch_mm,
            height_mm,
            ridge_depth_mm,
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "THREAD_TARGET_MISSING: a thread must name the target body feature".into(),
                );
            }
            for (name, v) in [
                ("radius", *radius_mm),
                ("pitch", *pitch_mm),
                ("height", *height_mm),
            ] {
                if !v.is_finite() || v <= 0.0 {
                    return Err(format!(
                        "THREAD_INVALID_{name}: the thread {name} must be a positive finite number"
                    ));
                }
            }
            if !ridge_depth_mm.is_finite() || *ridge_depth_mm < 0.0 {
                return Err(
                    "THREAD_INVALID_RIDGE: the ridge depth must be a non-negative finite number"
                        .into(),
                );
            }
            Ok(())
        }
        Op::CreateBox { .. } | Op::CreateCylinder { .. } | Op::TranslateActive { .. } => Ok(()),
        Op::CreateNacaAirfoil {
            thickness_pct,
            camber_pct,
            camber_position_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => {
            // The kernel's airfoil generator owns the parameter policy, so the
            // native boundary asks it rather than duplicating the ranges here.
            // Out-of-range values are refused, never clamped — a clamped
            // airfoil is a different wing.
            let foil = zylforge_kernel::aero::NacaAirfoil {
                thickness_pct: *thickness_pct,
                camber_pct: *camber_pct,
                camber_position_pct: *camber_position_pct,
                chord_mm: *chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            foil.validate().map_err(|error| error.to_string())
        }
        Op::CreateNaca5DigitAirfoil {
            design_lift_coefficient,
            camber_position_pct,
            thickness_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => {
            let foil = zylforge_kernel::aero::Naca5DigitAirfoil {
                design_lift_coefficient: *design_lift_coefficient,
                camber_position_pct: *camber_position_pct,
                thickness_pct: *thickness_pct,
                chord_mm: *chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            foil.validate().map_err(|error| error.to_string())
        }
        Op::CreateWing {
            root_thickness_pct,
            root_camber_pct,
            root_camber_position_pct,
            root_chord_mm,
            tip_thickness_pct,
            tip_camber_pct,
            tip_camber_position_pct,
            tip_chord_mm,
            span_mm,
            points_per_surface,
            ..
        } => {
            let root = zylforge_kernel::aero::NacaAirfoil {
                thickness_pct: *root_thickness_pct,
                camber_pct: *root_camber_pct,
                camber_position_pct: *root_camber_position_pct,
                chord_mm: *root_chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            let tip = zylforge_kernel::aero::NacaAirfoil {
                thickness_pct: *tip_thickness_pct,
                camber_pct: *tip_camber_pct,
                camber_position_pct: *tip_camber_position_pct,
                chord_mm: *tip_chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            root.validate().map_err(|error| error.to_string())?;
            tip.validate().map_err(|error| error.to_string())?;
            Ok(())
        }
        Op::HoleActive {
            position,
            direction,
            radius_mm,
            depth_mm,
            through_all,
        } => {
            if !position.iter().all(|v| v.is_finite()) {
                return Err("HOLE_INVALID_POSITION: position must be three finite numbers".into());
            }
            let len_sq = direction[0] * direction[0]
                + direction[1] * direction[1]
                + direction[2] * direction[2];
            if !len_sq.is_finite() || len_sq < 1e-6 {
                return Err("HOLE_DEGENERATE_DIRECTION: direction must not be zero-length".into());
            }
            if !radius_mm.is_finite() || *radius_mm <= 0.0 {
                return Err("HOLE_INVALID_RADIUS: radius must be a positive number".into());
            }
            // Depth is only consumed by a blind hole; a through-all hole derives
            // it from the target body's bounding box on the kernel side.
            if !*through_all && (!depth_mm.is_finite() || *depth_mm <= 0.0) {
                return Err("HOLE_INVALID_DEPTH: depth must be a positive number".into());
            }
            Ok(())
        }
        Op::ShellActive { thickness_mm, .. } => {
            if !thickness_mm.is_finite() || *thickness_mm <= 0.0 {
                return Err("SHELL_INVALID_THICKNESS: thickness must be a positive number".into());
            }
            Ok(())
        }
        Op::RectPatternActive {
            count_1,
            spacing_1_mm,
            ..
        } => {
            if *count_1 < 1 {
                return Err("PATTERN_INVALID_COUNT: count must be at least 1".into());
            }
            if !spacing_1_mm.is_finite() || *spacing_1_mm <= 0.0 {
                return Err("PATTERN_INVALID_SPACING: spacing must be a positive number".into());
            }
            Ok(())
        }
        Op::CircPatternActive {
            count, angle_rad, ..
        } => {
            if *count < 1 {
                return Err("PATTERN_INVALID_COUNT: count must be at least 1".into());
            }
            if !angle_rad.is_finite() || *angle_rad <= 0.0 {
                return Err(
                    "PATTERN_INVALID_ANGLE: angle must be a positive number in radians".into(),
                );
            }
            Ok(())
        }
        Op::MirrorActive { plane_normal, .. } => {
            let len_sq = plane_normal[0] * plane_normal[0]
                + plane_normal[1] * plane_normal[1]
                + plane_normal[2] * plane_normal[2];
            if len_sq < 1e-6 {
                return Err(
                    "MIRROR_DEGENERATE_NORMAL: plane normal must not be zero-length".into(),
                );
            }
            Ok(())
        }
        Op::CreateWorkPlane { normal, .. } => {
            let len_sq = normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2];
            if len_sq < 1e-6 {
                return Err("WORKPLANE_DEGENERATE_NORMAL: normal must not be zero-length".into());
            }
            Ok(())
        }
        Op::CreateWorkAxis { direction, .. } => {
            let len_sq = direction[0] * direction[0]
                + direction[1] * direction[1]
                + direction[2] * direction[2];
            if len_sq < 1e-6 {
                return Err(
                    "WORKAXIS_DEGENERATE_DIRECTION: direction must not be zero-length".into(),
                );
            }
            Ok(())
        }
        // Tier 2
        Op::CreateSphere { r_mm } => {
            if !r_mm.is_finite() || *r_mm < 0.01 {
                return Err("SPHERE_INVALID_RADIUS: radius must be at least 0.01 mm".into());
            }
            Ok(())
        }
        Op::CreateCone { r1_mm, r2_mm, h_mm } => {
            if !r1_mm.is_finite() || *r1_mm < 0.0 {
                return Err("CONE_INVALID_R1: bottom radius must be non-negative".into());
            }
            if !r2_mm.is_finite() || *r2_mm < 0.0 {
                return Err("CONE_INVALID_R2: top radius must be non-negative".into());
            }
            if *r1_mm == 0.0 && *r2_mm == 0.0 {
                return Err("CONE_BOTH_RADII_ZERO: at least one radius must be positive".into());
            }
            if !h_mm.is_finite() || *h_mm < 0.01 {
                return Err("CONE_INVALID_HEIGHT: height must be at least 0.01 mm".into());
            }
            Ok(())
        }
        Op::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => {
            if !r_major_mm.is_finite() || *r_major_mm < 0.01 {
                return Err("TORUS_INVALID_MAJOR: major radius must be at least 0.01 mm".into());
            }
            if !r_minor_mm.is_finite() || *r_minor_mm < 0.01 {
                return Err("TORUS_INVALID_MINOR: minor radius must be at least 0.01 mm".into());
            }
            if *r_major_mm <= *r_minor_mm {
                return Err(
                    "TORUS_MAJOR_NOT_GREATER: major radius must exceed minor radius".into(),
                );
            }
            Ok(())
        }
        Op::ScaleActive { factor } => {
            if !factor.is_finite() || *factor <= 0.0 {
                return Err("SCALE_INVALID_FACTOR: factor must be a finite positive number".into());
            }
            Ok(())
        }
        Op::RotateActive {
            axis_direction,
            angle_rad,
            ..
        } => {
            let len_sq = axis_direction[0] * axis_direction[0]
                + axis_direction[1] * axis_direction[1]
                + axis_direction[2] * axis_direction[2];
            if len_sq < 1e-6 {
                return Err(
                    "ROTATE_DEGENERATE_AXIS: axis direction must not be zero-length".into(),
                );
            }
            if !angle_rad.is_finite() {
                return Err("ROTATE_INVALID_ANGLE: angle must be finite".into());
            }
            Ok(())
        }
        Op::OffsetActive { offset_mm } => {
            if !offset_mm.is_finite() {
                return Err("OFFSET_INVALID: offset must be finite".into());
            }
            Ok(())
        }
        Op::SewActive { tolerance_mm } => {
            if !tolerance_mm.is_finite() || *tolerance_mm <= 0.0 {
                return Err("SEW_INVALID_TOLERANCE: tolerance must be a positive number".into());
            }
            Ok(())
        }
        Op::CleanActive => Ok(()),
        Op::DraftAngle {
            angle_rad,
            pull_direction,
            ..
        } => {
            if !angle_rad.is_finite() || *angle_rad <= 0.0 {
                return Err("DRAFT_INVALID_ANGLE: angle must be a positive number".into());
            }
            let len_sq = pull_direction[0] * pull_direction[0]
                + pull_direction[1] * pull_direction[1]
                + pull_direction[2] * pull_direction[2];
            if len_sq < 1e-6 {
                return Err(
                    "DRAFT_DEGENERATE_DIRECTION: pull direction must not be zero-length".into(),
                );
            }
            Ok(())
        }
        // D2-E (PART-028): the split plane must be finite with a non-zero
        // normal, and the target must be named — an anonymous split cannot be
        // replayed deterministically.
        Op::SplitBody {
            target_feature,
            plane_origin,
            plane_normal,
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "SPLIT_TARGET_MISSING: a split must name the target body feature".into(),
                );
            }
            if !plane_origin.iter().all(|v| v.is_finite())
                || !plane_normal.iter().all(|v| v.is_finite())
            {
                return Err(
                    "SPLIT_PLANE_INVALID: the plane origin and normal must be finite".into(),
                );
            }
            let len_sq = plane_normal[0] * plane_normal[0]
                + plane_normal[1] * plane_normal[1]
                + plane_normal[2] * plane_normal[2];
            if len_sq < 1e-12 {
                return Err("SPLIT_PLANE_INVALID: the plane normal must be non-zero".into());
            }
            Ok(())
        }
        // D2-F (PART-036): a path pattern needs a named target and a >= 2
        // point finite path — disjoint copies are refused at execution by the
        // worker's single-solid rule, which is a typed failure, not a crash.
        Op::PathPatternActive {
            target_feature,
            path_points_mm,
        } => {
            if target_feature.trim().is_empty() {
                return Err(
                    "PATH_PATTERN_TARGET_MISSING: a path pattern must name the target body feature"
                        .into(),
                );
            }
            if path_points_mm.len() < 2 {
                return Err(
                    "PATH_PATTERN_REQUIRES_PATH: a path pattern needs at least 2 path points"
                        .into(),
                );
            }
            if !path_points_mm
                .iter()
                .all(|p| p.iter().all(|v| v.is_finite()))
            {
                return Err("PATH_PATTERN_INVALID: every path point must be finite".into());
            }
            Ok(())
        }
        // DIRECT-002: the plane selector is the operation's durable identity, so
        // it must be a real plane (finite point, non-zero normal) and the offset
        // must be non-zero and bounded. Whether a planar face actually lies on
        // the plane is decided by the kernel at execution (OFFSET_FACE_FAILED);
        // this pre-flight refuses only geometry that can never be valid.
        Op::OffsetFace {
            plane_point_mm,
            plane_normal_mm,
            tol_mm,
            distance_mm,
        } => {
            if !plane_point_mm.iter().all(|v| v.is_finite()) {
                return Err(
                    "OFFSET_FACE_PLANE_INVALID: the plane point must be three finite numbers"
                        .into(),
                );
            }
            if plane_point_mm.iter().any(|v| v.abs() > MAX_COORDINATE_MM) {
                return Err(format!(
                    "OFFSET_FACE_PLANE_OUT_OF_RANGE: plane coordinates must not exceed {MAX_COORDINATE_MM} mm"
                ));
            }
            if !plane_normal_mm.iter().all(|v| v.is_finite()) {
                return Err(
                    "OFFSET_FACE_NORMAL_INVALID: the plane normal must be three finite numbers"
                        .into(),
                );
            }
            let normal_len_sq = plane_normal_mm[0] * plane_normal_mm[0]
                + plane_normal_mm[1] * plane_normal_mm[1]
                + plane_normal_mm[2] * plane_normal_mm[2];
            if !normal_len_sq.is_finite() || normal_len_sq < 1e-12 {
                return Err(
                    "OFFSET_FACE_NORMAL_DEGENERATE: the plane normal must not be zero-length"
                        .into(),
                );
            }
            if !tol_mm.is_finite() || *tol_mm <= 0.0 || *tol_mm > MAX_PLANE_TOLERANCE_MM {
                return Err(format!(
                    "OFFSET_FACE_TOL_INVALID: the plane tolerance must be finite, positive and at most {MAX_PLANE_TOLERANCE_MM} mm"
                ));
            }
            if !distance_mm.is_finite() || distance_mm.abs() <= 1e-9 {
                return Err(
                    "OFFSET_FACE_DISTANCE_INVALID: the offset distance must be a non-zero finite number"
                        .into(),
                );
            }
            if distance_mm.abs() > MAX_OFFSET_DISTANCE_MM {
                return Err(format!(
                    "OFFSET_FACE_DISTANCE_TOO_LARGE: the offset distance must not exceed {MAX_OFFSET_DISTANCE_MM} mm"
                ));
            }
            Ok(())
        }
        // D3 (FREEFORM): the grid shape, point count and size are validated here
        // because they define the approval hash. Degree and knots are chosen by
        // the kernel's interpolating surface (they are not renderer-controlled),
        // so the guards that matter are: a real 2x3+ grid, an exact point count,
        // finite/bounded coordinates, and a non-collapsed row/point set.
        Op::BsplineSolid {
            u,
            v,
            u_periodic,
            points_mm,
        } => {
            if *u < 2 || *v < 3 {
                return Err(format!(
                    "BSPLINE_GRID_INVALID: the grid must be at least 2x3 (u={u}, v={v})"
                ));
            }
            if *u > MAX_BSPLINE_GRID_U || *v > MAX_BSPLINE_GRID_V {
                return Err(format!(
                    "BSPLINE_GRID_TOO_LARGE: u must be <= {MAX_BSPLINE_GRID_U} and v <= {MAX_BSPLINE_GRID_V}"
                ));
            }
            if *u_periodic && *u < 3 {
                return Err(
                    "BSPLINE_PERIODIC_U_TOO_SHORT: a periodic tube needs at least 3 rows".into(),
                );
            }
            let expected = (*u as usize)
                .checked_mul(*v as usize)
                .ok_or_else(|| "BSPLINE_GRID_TOO_LARGE: grid size overflowed usize".to_string())?;
            if points_mm.len() != expected {
                return Err(format!(
                    "BSPLINE_POINT_COUNT_MISMATCH: {} points for a {}x{} grid (expected {expected})",
                    points_mm.len(),
                    u,
                    v
                ));
            }
            if points_mm.iter().any(|p| !p.iter().all(|c| c.is_finite())) {
                return Err(
                    "BSPLINE_POINT_NOT_FINITE: every grid coordinate must be finite".into(),
                );
            }
            if points_mm
                .iter()
                .any(|p| p.iter().any(|c| c.abs() > MAX_COORDINATE_MM))
            {
                return Err(format!(
                    "BSPLINE_POINT_OUT_OF_RANGE: grid coordinates must not exceed {MAX_COORDINATE_MM} mm"
                ));
            }
            let same_point = |a: &[f64; 3], b: &[f64; 3]| -> bool {
                (0..3).all(|k| (a[k] - b[k]).abs() <= 1e-9)
            };
            if points_mm.iter().all(|p| same_point(p, &points_mm[0])) {
                return Err("BSPLINE_GRID_DEGENERATE: all grid points are identical".into());
            }
            let v = *v as usize;
            for row in 0..(*u as usize) {
                let start = row * v;
                let first = &points_mm[start];
                if points_mm[start..start + v]
                    .iter()
                    .all(|p| same_point(p, first))
                {
                    return Err(format!(
                        "BSPLINE_ROW_DEGENERATE: row {row} collapses to a single point"
                    ));
                }
            }
            Ok(())
        }
        // Assembly operations (ASM-001/ASM-004). The only renderer-supplied
        // values are a feature reference and the mate parameters. An insert that
        // names no feature, or a mate carrying a non-finite distance/angle, can
        // never be satisfied — refuse it here rather than binding it into an
        // approval digest.
        Op::InsertComponent { feature_id, .. } => {
            if feature_id.trim().is_empty() {
                return Err(
                    "INSERT_COMPONENT_FEATURE_MISSING: insert must name the feature that supplies the geometry".into(),
                );
            }
            Ok(())
        }
        Op::MateCoincident { .. }
        | Op::MateParallel { .. }
        | Op::MatePerpendicular { .. }
        | Op::MateConcentric { .. } => Ok(()),
        Op::MateDistance { distance_mm, .. } => {
            if !distance_mm.is_finite() {
                return Err(
                    "MATE_DISTANCE_NOT_FINITE: mate distance must be a finite number".into(),
                );
            }
            Ok(())
        }
        Op::MateAngle { angle_rad, .. } => {
            if !angle_rad.is_finite() {
                return Err("MATE_ANGLE_NOT_FINITE: mate angle must be a finite number".into());
            }
            Ok(())
        }
        // Phase 1 mates. Fixed names a component; Lock carries three offsets
        // that would poison the approval digest if non-finite. Symmetric and
        // Width carry no renderer numerics - their face refs are validated
        // against the assembly document by the kernel's plan-time check.
        Op::MateFixed { component } => {
            if component.trim().is_empty() {
                return Err(
                    "MATE_FIXED_COMPONENT_MISSING: a fixed mate must name the component it grounds"
                        .into(),
                );
            }
            Ok(())
        }
        Op::MateLock { offset_mm, .. } => {
            if offset_mm.iter().any(|v| !v.is_finite()) {
                return Err(
                    "MATE_LOCK_OFFSET_NOT_FINITE: lock offsets must be three finite numbers".into(),
                );
            }
            Ok(())
        }
        Op::MateSymmetric { .. } | Op::MateWidth { .. } => Ok(()),
        Op::RemoveComponent { component_id } => {
            if component_id.trim().is_empty() {
                return Err(
                    "REMOVE_COMPONENT_ID_MISSING: remove must name the component it takes out of the assembly".into(),
                );
            }
            Ok(())
        }
        Op::RenameComponentInstance {
            component_id,
            new_name,
        } => {
            if component_id.trim().is_empty() {
                return Err("RENAME_COMPONENT_ID_MISSING: rename must name a component".into());
            }
            if new_name.trim().is_empty() {
                return Err("RENAME_COMPONENT_NAME_MISSING: new name must not be empty".into());
            }
            Ok(())
        }
        Op::RemoveMate { mate_index } => {
            let _ = mate_index;
            Ok(())
        }
        Op::ReplaceComponent {
            component_id,
            feature_id,
        } => {
            if component_id.trim().is_empty() {
                return Err(
                    "REPLACE_COMPONENT_ID_MISSING: replace must name the component whose geometry changes".into(),
                );
            }
            if feature_id.trim().is_empty() {
                return Err(
                    "REPLACE_COMPONENT_FEATURE_MISSING: replacement must name the feature that supplies the geometry".into(),
                );
            }
            Ok(())
        }
        Op::CreateSubAssembly { id, name, .. } => {
            if id.trim().is_empty() {
                return Err("SUBASSEMBLY_ID_MISSING: sub-assembly id must not be empty".into());
            }
            if name.trim().is_empty() {
                return Err("SUBASSEMBLY_NAME_MISSING: sub-assembly name must not be empty".into());
            }
            Ok(())
        }
        Op::AssignComponentToSubAssembly {
            component_id,
            group_id,
        } => {
            if component_id.trim().is_empty() || group_id.trim().is_empty() {
                return Err(
                    "SUBASSEMBLY_ASSIGNMENT_MISSING: assignment must name a component and a group"
                        .into(),
                );
            }
            Ok(())
        }
        Op::SetComponentDensity {
            component_id,
            density_kg_m3,
        } => {
            if component_id.trim().is_empty() {
                return Err("DENSITY_COMPONENT_ID_MISSING: density must name a component".into());
            }
            if let Some(d) = density_kg_m3 {
                if !d.is_finite() || *d <= 0.0 {
                    return Err(
                        "DENSITY_NOT_POSITIVE: density must be a positive finite number".into(),
                    );
                }
            }
            Ok(())
        } // No catch-all: every planned operation is validated above, so a new
          // variant must add its own arm here. The compiler enforces that, which
          // is stronger than a runtime "not yet validated" refusal.
    }
}

// ---------------------------------------------------------------------------
// AI-008: model interrogation — kernel facts, read-only, zero invention
// ---------------------------------------------------------------------------

/// Interrogate the CURRENT session model: every feature (id, kind, state),
/// the active body's kernel measurements, and the definition fingerprint.
/// READ-ONLY — this is the ground truth the AI interrogation tool serves;
/// the AI never invents any of these values, it relays them.
#[tauri::command]
pub fn explain_model_state(state: State<'_, AppState>) -> Result<String, String> {
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let fingerprint = zylforge_kernel::model::model_fingerprint(&model);

    let mut features = Vec::new();
    let mut ordered: Vec<&zylforge_kernel::model::Feature> = model.features.iter().collect();
    ordered.sort_by_key(|f| f.authored_index);
    for f in ordered {
        features.push(serde_json::json!({
            "id": f.id.0,
            "kind": format!("{:?}", f.kind),
            "suppressed": f.suppressed,
            "error": f.error.as_ref().map(|e| format!("{}: {}", e.code, e.message)),
            "authored_index": f.authored_index,
        }));
    }

    let active = doc.active_body().map(|b| {
        serde_json::json!({
            "id": b.id,
            "label": b.label,
            "feature_id": b.feature_id,
            "volume_mm3": b.shape.volume_mm3,
            "area_mm2": b.shape.area_mm2,
            "is_watertight": b.shape.is_watertight,
            "face_count": b.shape.face_count,
            "edge_count": b.shape.edge_count,
            "center_mm": b.shape.center_mm,
            "bounding_box_mm": b.shape.bounding_box_mm,
        })
    });

    let summary = serde_json::json!({
        "fingerprint": fingerprint,
        "feature_count": features.len(),
        "body_count": doc.bodies.len(),
        "features": features,
        "active_body": active,
    });
    serde_json::to_string(&summary).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Analytic curves (SURF-002 foundation)
// ---------------------------------------------------------------------------

/// Sample a deterministic helix polyline from the kernel's ONE shared
/// definition (the same generator the helical-thread feature sweeps).
/// Read-only: pure arithmetic, no geometry execution, no approval.
#[tauri::command]
pub fn curve_helix_points(
    radius_mm: f64,
    pitch_mm: f64,
    height_mm: f64,
    points_per_rev: usize,
) -> Result<String, String> {
    let points = zylforge_kernel::geometry::curves::helix_polyline(
        radius_mm,
        pitch_mm,
        height_mm,
        points_per_rev,
    )
    .map_err(|e| e.to_string())?;
    serde_json::to_string(&points).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Undo / Redo (Gate 5)
// ---------------------------------------------------------------------------

/// Snapshot the current geometry document state before a mutation.
/// Returns the frame ID for the snapshot. Call this BEFORE executing a
/// modelling operation so the user can undo it later.
#[tauri::command]
pub fn undo_snapshot(state: State<'_, AppState>, description: String) -> Result<u64, String> {
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let mut stack = state.undo_stack.lock().map_err(|e| e.to_string())?;
    let frame_id = stack.before_mutation(&description, &doc, &Some(model.clone()));
    Ok(frame_id)
}

/// Undo the last operation, restoring the previous geometry document state.
/// Returns the restored geometry document as JSON, or null if nothing to undo.
#[tauri::command]
pub fn undo_operation(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    undo_operation_state(state.inner())
}

pub fn undo_operation_state(state: &AppState) -> Result<serde_json::Value, String> {
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let mut model = state.session_model.lock().map_err(|e| e.to_string())?;
    let mut stack = state.undo_stack.lock().map_err(|e| e.to_string())?;

    match stack.undo(&doc, &Some(model.clone())) {
        Some((restored_doc, restored_model)) => {
            *doc = restored_doc;
            if let Some(m) = restored_model {
                *model = m;
            }
            Ok(serde_json::json!({
                "restored": true,
                "undo_depth": stack.undo_depth(),
                "redo_depth": stack.redo_depth(),
            }))
        }
        None => Ok(serde_json::json!({
            "restored": false,
            "reason": "nothing to undo",
        })),
    }
}

/// Redo the last undone operation, restoring the next geometry document state.
/// Returns the restored geometry document as JSON, or null if nothing to redo.
#[tauri::command]
pub fn redo_operation(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    redo_operation_state(state.inner())
}

pub fn redo_operation_state(state: &AppState) -> Result<serde_json::Value, String> {
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let mut model = state.session_model.lock().map_err(|e| e.to_string())?;
    let mut stack = state.undo_stack.lock().map_err(|e| e.to_string())?;

    match stack.redo(&doc, &Some(model.clone())) {
        Some((restored_doc, restored_model)) => {
            *doc = restored_doc;
            if let Some(m) = restored_model {
                *model = m;
            }
            Ok(serde_json::json!({
                "restored": true,
                "undo_depth": stack.undo_depth(),
                "redo_depth": stack.redo_depth(),
            }))
        }
        None => Ok(serde_json::json!({
            "restored": false,
            "reason": "nothing to redo",
        })),
    }
}

/// Get the current undo/redo stack summary for UI display.
#[tauri::command]
pub fn undo_redo_summary(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let stack = state.undo_stack.lock().map_err(|e| e.to_string())?;
    let summary = stack.summary();
    serde_json::to_value(&summary).map_err(|e| e.to_string())
}
