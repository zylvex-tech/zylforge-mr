//! Engineering gate (Socratic gatekeeper) and typed constraint evaluation.

use tauri::State;
use zylforge_kernel::{constraint, eim, gate};

use crate::AppState;

#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct GateEvaluateRequest {
    goal: String,
    proposal: gate::GateProposal,
}

/// Evaluate an engineering proposal with the deterministic Socratic gate.
#[tauri::command]
pub fn gate_evaluate(request: serde_json::Value) -> Result<String, String> {
    let request: GateEvaluateRequest =
        serde_json::from_value(request).map_err(|e| format!("GATE_BAD_REQUEST: {e}"))?;
    let result = gate::evaluate(&request.goal, &request.proposal);
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct ConstraintEvaluateRequest {
    constraints: Vec<eim::Constraint>,
    facts: Vec<constraint::EngineeringFact>,
}

/// Evaluate typed engineering constraints deterministically against a set of
/// engineering facts.
#[tauri::command]
pub fn constraint_evaluate(request: serde_json::Value) -> Result<String, String> {
    let request: ConstraintEvaluateRequest =
        serde_json::from_value(request).map_err(|e| format!("CONSTRAINT_BAD_REQUEST: {e}"))?;
    let set = constraint::ConstraintEvaluator::evaluate(&request.constraints, &request.facts);
    serde_json::to_string(&set).map_err(|e| e.to_string())
}

#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct MeasureConstraintsRequest {
    constraints: Vec<eim::Constraint>,
    #[serde(default)]
    material: Option<String>,
}

/// Evaluate typed constraints against engineering facts derived from the real
/// loaded geometry and the embedded material catalog.
#[tauri::command]
pub fn measure_constraints(
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let request: MeasureConstraintsRequest =
        serde_json::from_value(request).map_err(|e| format!("CONSTRAINT_BAD_REQUEST: {e}"))?;
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded; load a shape or execute an operation first".to_string())?;
    let facts = gate::facts_from_shape(shape, request.material.as_deref());
    let set = constraint::ConstraintEvaluator::evaluate(&request.constraints, &facts);
    serde_json::to_string(&set).map_err(|e| e.to_string())
}
