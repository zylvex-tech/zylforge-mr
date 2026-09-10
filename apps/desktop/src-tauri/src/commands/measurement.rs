//! Provenance-bound measurements. Values are the kernel's own measured facts
//! (volume/area/bbox/edge length) plus deterministic vector math on real
//! coordinates (point distance, straight-edge angle). Every result carries its
//! kernel, method, unit, tolerance, and validation status.

use tauri::State;
use zylforge_kernel::{
    geometry::{EdgeData, ShapeHandle},
    measurement,
};

use crate::AppState;

pub fn solid_measurements(shape: &ShapeHandle) -> Vec<measurement::MeasurementResult> {
    let mut out = vec![
        measurement::solid_volume(shape.volume_mm3, None),
        measurement::surface_area(shape.area_mm2, None),
        measurement::bounding_dimensions(shape.bounding_box_mm, None),
    ];
    out.extend(
        shape
            .edges
            .iter()
            .map(|edge| measurement::edge_length(edge, None)),
    );
    out.extend(
        shape
            .faces
            .iter()
            .map(|face| measurement::face_boundary_edges(face.id, face.edge_ids.len(), None)),
    );
    out
}

fn loaded_edge<'a>(shape: &'a ShapeHandle, id: &str) -> Result<&'a EdgeData, String> {
    let parsed = id
        .parse::<u64>()
        .map_err(|_| format!("invalid edge id: {id}"))?;
    shape
        .edges
        .iter()
        .find(|edge| edge.id == parsed)
        .ok_or_else(|| format!("edge {id} is not present in the loaded shape"))
}

#[tauri::command]
pub fn measure_loaded_solid(state: State<'_, AppState>) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded".to_string())?;
    serde_json::to_string(&solid_measurements(shape)).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn measure_point_distance(a: [f64; 3], b: [f64; 3]) -> Result<String, String> {
    match measurement::point_to_point_distance(a, b) {
        Ok(result) => serde_json::to_string(&result).map_err(|e| e.to_string()),
        Err(error) => Err(serde_json::to_string(&error).unwrap_or(error.message)),
    }
}

#[tauri::command]
pub fn measure_edge_angle(
    state: State<'_, AppState>,
    edge_a: String,
    edge_b: String,
) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded".to_string())?;
    let a = loaded_edge(shape, &edge_a)?;
    let b = loaded_edge(shape, &edge_b)?;
    match measurement::edge_angle(a, b, measurement::LINEAR_EDGE_TOLERANCE_MM) {
        Ok(result) => serde_json::to_string(&result).map_err(|e| e.to_string()),
        Err(error) => Err(serde_json::to_string(&error).unwrap_or(error.message)),
    }
}
