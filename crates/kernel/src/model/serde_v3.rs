//! v3 document (de)serialization — the CAD-01 persistence contract shape.
//!
//! Produces the JSON document defined in `07_PERSISTENCE_AND_MIGRATION.md` §3 so a
//! model can be saved and reopened. This module only (de)serializes the MODEL
//! DEFINITION; the schema-gating, v2→v3 upgrade, and native `MAX_PROJECT_BYTES`
//! enforcement live in the persistence layer (F5/F6). `generated_refs` is persisted
//! only as the derived summary (count + digest); full `EntityRef`s are recomputed
//! on regeneration (ratified X1).

use crate::model::{
    DerivedTopologySummary, EntityRef, EntityRefKind, EntityResolution, Feature, FeatureId,
    FeatureKind, FeatureState, Model, ModelError, ModelResult, Parameter, ParameterValue,
    ProjectId,
};
use serde_json::{json, Map, Value};

/// Build the v3 document JSON for a single model under a project.
pub fn to_v3_document(project_id: &ProjectId, model: &Model) -> Value {
    let fingerprint = crate::model::model_fingerprint(model);
    let imports: Vec<Value> = model
        .imports
        .iter()
        .map(|imp| {
            json!({
                "id": imp.id,
                "path": imp.path,
                "fingerprint": imp.fingerprint,
            })
        })
        .collect();
    json!({
        "schema_version": 3,
        "project_id": project_id.0,
        "model_id": model.id.0,
        "model_fingerprint": fingerprint,
        "imports": imports,
        "parameters": model.parameters.iter().map(parameter_to_value).collect::<Vec<_>>(),
        "features": model.features.iter().map(feature_to_value).collect::<Vec<_>>(),
        "rollback": null,
        "verification": {
            "model_fingerprint": fingerprint,
            "recomputed_on_load": true,
        },
    })
}

fn parameter_to_value(p: &Parameter) -> Value {
    json!({
        "id": p.id.0,
        "name": p.name,
        "unit": p.unit,
        "value": parameter_value_to_value(&p.value),
    })
}

fn parameter_value_to_value(v: &ParameterValue) -> Value {
    match v {
        ParameterValue::Literal { number } => json!({ "type": "literal", "number": number }),
        ParameterValue::Alias { source } => json!({ "type": "alias", "source": source.0 }),
        // Non-scalar values serialize through their own serde derives, so the
        // document shape and the in-memory type can never drift apart.
        ParameterValue::Profile { value } => {
            json!({ "type": "profile", "value": serde_json::to_value(value).unwrap_or(Value::Null) })
        }
        ParameterValue::EdgeSet { value } => {
            json!({ "type": "edge_set", "value": serde_json::to_value(value).unwrap_or(Value::Null) })
        }
        ParameterValue::Boolean { kind } => {
            json!({ "type": "boolean", "kind": serde_json::to_value(kind).unwrap_or(Value::Null) })
        }
        ParameterValue::FeatureRef { feature } => {
            json!({ "type": "feature_ref", "feature": feature.0 })
        }
    }
}

fn feature_to_value(f: &Feature) -> Value {
    let mut params = Map::new();
    for (k, v) in &f.parameters {
        params.insert(k.clone(), parameter_value_to_value(v));
    }
    let source_refs: Vec<Value> = f.source_refs.iter().map(entity_ref_to_value).collect();
    json!({
        "id": f.id.0,
        "kind": feature_kind_to_value(&f.kind),
        "parameters": Value::Object(params),
        "inputs": f.inputs.iter().map(|i| json!({
            "source_feature": i.source_feature.0,
            "slot": i.slot,
        })).collect::<Vec<_>>(),
        "source_refs": source_refs,
        "generated_refs": json!({
            "count": f.generated_refs.count,
            "topology_digest": f.generated_refs.topology_digest,
        }),
        "state": match f.state {
            FeatureState::Authored => "authored",
            FeatureState::Queued => "queued",
            FeatureState::Evaluating => "evaluating",
            FeatureState::Evaluated => "evaluated",
            FeatureState::Failed => "failed",
        },
        "suppressed": f.suppressed,
        "authored_index": f.authored_index,
        // Authorship of record. Persisted with serde(default) on read so documents
        // written before provenance existed still load — as Unrecorded, which the
        // integrity evaluation treats honestly rather than as human work.
        "provenance": json!({
            "origin": f.provenance.origin,
            "at": f.provenance.at,
        }),
    })
}

fn feature_kind_to_value(k: &FeatureKind) -> Value {
    match k {
        FeatureKind::ImportStep { path } => json!({ "kind": "import_step", "path": path }),
        FeatureKind::PrimitiveBox => json!({ "kind": "primitive_box" }),
        FeatureKind::PrimitiveCylinder => json!({ "kind": "primitive_cylinder" }),
        FeatureKind::TranslateBody => json!({ "kind": "translate_body" }),
        FeatureKind::ExtrudeProfile => json!({ "kind": "extrude_profile" }),
        FeatureKind::BooleanBody => json!({ "kind": "boolean_body" }),
        FeatureKind::CutExtrude => json!({ "kind": "cut_extrude" }),
        FeatureKind::FilletEdges => json!({ "kind": "fillet_edges" }),
        FeatureKind::ChamferEdges => json!({ "kind": "chamfer_edges" }),
        FeatureKind::LoftSections => json!({ "kind": "loft_sections" }),
        FeatureKind::SweepPath => json!({ "kind": "sweep_path" }),
        FeatureKind::OffsetFacePlanar => json!({ "kind": "offset_face_planar" }),
        FeatureKind::BsplineTube => json!({ "kind": "bspline_tube" }),
        FeatureKind::RevolvePath => json!({ "kind": "revolve_path" }),
        FeatureKind::RevolveCutPath => json!({ "kind": "revolve_cut_path" }),
        FeatureKind::WedgeBody => json!({ "kind": "wedge_body" }),
        FeatureKind::NacaAirfoil => json!({ "kind": "naca_airfoil" }),
        FeatureKind::Naca5DigitAirfoil => json!({ "kind": "naca5_airfoil" }),
        FeatureKind::SweepCutPath => json!({ "kind": "sweep_cut_path" }),
        FeatureKind::LoftCutSections => json!({ "kind": "loft_cut_sections" }),
        FeatureKind::HelicalThreadRidge => json!({ "kind": "helical_thread_ridge" }),
        FeatureKind::SplitBody => json!({ "kind": "split_body" }),
        FeatureKind::PathPattern => json!({ "kind": "path_pattern" }),
        FeatureKind::RibBody => json!({ "kind": "rib_body" }),
        FeatureKind::WebNetwork => json!({ "kind": "web_network" }),
        FeatureKind::HoleBody => json!({ "kind": "hole_body" }),
        FeatureKind::ShellBody => json!({ "kind": "shell_body" }),
        FeatureKind::DraftAngle => json!({ "kind": "draft_angle" }),
        FeatureKind::RectPattern => json!({ "kind": "rect_pattern" }),
        FeatureKind::CircPattern => json!({ "kind": "circ_pattern" }),
        FeatureKind::MirrorBody => json!({ "kind": "mirror_body" }),
        FeatureKind::WorkPlane => json!({ "kind": "work_plane" }),
        FeatureKind::WorkAxis => json!({ "kind": "work_axis" }),
        FeatureKind::PrimitiveSphere => json!({ "kind": "primitive_sphere" }),
        FeatureKind::PrimitiveCone => json!({ "kind": "primitive_cone" }),
        FeatureKind::PrimitiveTorus => json!({ "kind": "primitive_torus" }),
        FeatureKind::ScaleBody => json!({ "kind": "scale_body" }),
        FeatureKind::RotateBody => json!({ "kind": "rotate_body" }),
        FeatureKind::OffsetBody => json!({ "kind": "offset_body" }),
        FeatureKind::SewBody => json!({ "kind": "sew_body" }),
        FeatureKind::CleanBody => json!({ "kind": "clean_body" }),
        FeatureKind::InsertComponent { feature_id } => {
            json!({ "kind": "insert_component", "feature_id": feature_id })
        }
        FeatureKind::MateCoincident { face_a, face_b } => json!({
            "kind": "mate_coincident",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
        }),
        FeatureKind::MateParallel { face_a, face_b } => json!({
            "kind": "mate_parallel",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
        }),
        FeatureKind::MatePerpendicular { face_a, face_b } => json!({
            "kind": "mate_perpendicular",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
        }),
        FeatureKind::MateDistance {
            face_a,
            face_b,
            distance_mm,
        } => json!({
            "kind": "mate_distance",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
            "distance_mm": distance_mm,
        }),
        FeatureKind::MateAngle {
            face_a,
            face_b,
            angle_rad,
        } => json!({
            "kind": "mate_angle",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
            "angle_rad": angle_rad,
        }),
        FeatureKind::MateFixed { component } => json!({
            "kind": "mate_fixed",
            "component": component,
        }),
        FeatureKind::MateLock {
            face_a,
            face_b,
            offset_mm,
        } => json!({
            "kind": "mate_lock",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
            "offset_mm": offset_mm,
        }),
        FeatureKind::MateConcentric { face_a, face_b } => json!({
            "kind": "mate_concentric",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
        }),
        FeatureKind::MateSymmetric {
            face_a,
            face_b,
            plane,
        } => json!({
            "kind": "mate_symmetric",
            "face_a": face_ref_to_value(face_a),
            "face_b": face_ref_to_value(face_b),
            "plane": face_ref_to_value(plane),
        }),
        FeatureKind::MateWidth {
            tab_a,
            tab_b,
            center,
        } => json!({
            "kind": "mate_width",
            "tab_a": face_ref_to_value(tab_a),
            "tab_b": face_ref_to_value(tab_b),
            "center": face_ref_to_value(center),
        }),
    }
}

/// A mate's face reference is identity, not decoration: without both faces a
/// reopened document would name a mate it cannot re-apply. The transient
/// `face_id` is written too so a same-process reopen can still resolve it, and
/// the stable key plus normal carry the meaning across processes.
fn face_ref_to_value(face: &crate::assembly::FaceRef) -> Value {
    json!({
        "component": face.component.0,
        "face_id": face.face_id,
        "face_key": face.face_key,
        "normal": face.normal.map(|n| n.to_vec()),
    })
}

fn face_ref_from_value(v: &Value) -> ModelResult<crate::assembly::FaceRef> {
    let component = v
        .get("component")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("face reference missing component".into()))?;
    let face_id = v
        .get("face_id")
        .and_then(|x| x.as_u64())
        .ok_or_else(|| ModelError::V3Schema("face reference missing face_id".into()))?;
    let face_key = v
        .get("face_key")
        .and_then(|x| x.as_str())
        .map(str::to_string);
    let normal = match v.get("normal") {
        None | Some(Value::Null) => None,
        Some(Value::Array(values)) => {
            let mut axes = [0.0; 3];
            if values.len() != 3 {
                return Err(ModelError::V3Schema(
                    "face normal must have three components".into(),
                ));
            }
            for (slot, value) in axes.iter_mut().zip(values) {
                *slot = value.as_f64().ok_or_else(|| {
                    ModelError::V3Schema("face normal component is not a number".into())
                })?;
            }
            Some(axes)
        }
        Some(_) => {
            return Err(ModelError::V3Schema(
                "face normal must be an array or null".into(),
            ))
        }
    };
    Ok(crate::assembly::FaceRef {
        component: crate::assembly::ComponentId::new(component),
        face_id,
        face_key,
        normal,
    })
}

fn entity_ref_to_value(r: &EntityRef) -> Value {
    let origin = match &r.origin {
        crate::model::Origin::Generated {
            feature,
            role,
            slot,
        } => json!({
            "origin": "generated",
            "feature": feature.0,
            "role": role,
            "slot": slot,
        }),
        crate::model::Origin::Imported { import, slot } => json!({
            "origin": "imported",
            "import": import,
            "slot": slot,
        }),
    };
    let resolution = match &r.resolution {
        crate::model::EntityResolution::Resolved => json!("resolved"),
        crate::model::EntityResolution::Invalidated { reason } => {
            json!({ "resolution": "invalidated", "reason": reason })
        }
        crate::model::EntityResolution::Ambiguous { reason } => {
            json!({ "resolution": "ambiguous", "reason": reason })
        }
    };
    json!({
        "kind": format!("{:?}", r.kind).to_lowercase(),
        "origin": origin,
        "descriptor": r.descriptor,
        "resolution": resolution,
    })
}

fn entity_ref_from_value(v: &Value) -> ModelResult<EntityRef> {
    let kind_str = v
        .get("kind")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("entity ref missing kind".into()))?;
    let kind = match kind_str {
        "vertex" => EntityRefKind::Vertex,
        "edge" => EntityRefKind::Edge,
        "face" => EntityRefKind::Face,
        "body" => EntityRefKind::Body,
        "sketch" => EntityRefKind::Sketch,
        other => {
            return Err(ModelError::V3Schema(format!(
                "unknown entity ref kind: {other}"
            )))
        }
    };
    let origin_obj = v
        .get("origin")
        .and_then(|x| x.as_object())
        .ok_or_else(|| ModelError::V3Schema("entity ref missing origin object".into()))?;
    let origin = match origin_obj
        .get("origin")
        .and_then(|x| x.as_str())
        .unwrap_or("generated")
    {
        "generated" => crate::model::Origin::Generated {
            feature: crate::model::FeatureId::from_string(
                origin_obj
                    .get("feature")
                    .and_then(|x| x.as_str())
                    .ok_or_else(|| ModelError::V3Schema("generated origin missing feature".into()))?
                    .to_string(),
            ),
            role: origin_obj
                .get("role")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            slot: origin_obj.get("slot").and_then(|x| x.as_u64()).unwrap_or(0) as usize,
        },
        "imported" => crate::model::Origin::Imported {
            import: origin_obj
                .get("import")
                .and_then(|x| x.as_str())
                .ok_or_else(|| ModelError::V3Schema("imported origin missing import".into()))?
                .to_string(),
            slot: origin_obj.get("slot").and_then(|x| x.as_u64()).unwrap_or(0) as usize,
        },
        other => {
            return Err(ModelError::V3Schema(format!(
                "unknown origin type: {other}"
            )))
        }
    };
    let descriptor = v
        .get("descriptor")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("entity ref missing descriptor".into()))?
        .to_string();
    let resolution = match v.get("resolution") {
        Some(r) if r.is_string() && r.as_str() == Some("resolved") => EntityResolution::Resolved,
        Some(r) if r.is_object() => {
            if let Some(reason) = r.get("reason").and_then(|x| x.as_str()) {
                if r.get("resolution").and_then(|x| x.as_str()) == Some("invalidated") {
                    EntityResolution::Invalidated {
                        reason: reason.to_string(),
                    }
                } else if r.get("resolution").and_then(|x| x.as_str()) == Some("ambiguous") {
                    EntityResolution::Ambiguous {
                        reason: reason.to_string(),
                    }
                } else {
                    EntityResolution::Resolved
                }
            } else {
                EntityResolution::Resolved
            }
        }
        _ => EntityResolution::Resolved,
    };
    Ok(EntityRef {
        kind,
        origin,
        descriptor,
        resolution,
    })
}

/// Parse a v3 document back into a [`Model`] (definition only; verification is
/// recomputed by the kernel on load).
pub fn from_v3_document(doc: &Value) -> ModelResult<Model> {
    let obj = doc
        .as_object()
        .ok_or_else(|| ModelError::V3Schema("document is not an object".into()))?;
    if obj.get("schema_version").and_then(|v| v.as_u64()) != Some(3) {
        return Err(ModelError::V3Schema(
            "schema_version must be 3 for v3 deserialization".into(),
        ));
    }
    let model_id = obj
        .get("model_id")
        .and_then(|v| v.as_str())
        .ok_or_else(|| ModelError::V3Schema("missing model_id".into()))?
        .to_string();
    let mut model = Model::new(crate::model::ModelId::from_string(model_id));

    if let Some(imports_val) = obj.get("imports") {
        if let Some(imports) = imports_val.as_array() {
            for imp in imports {
                let id = imp
                    .get("id")
                    .and_then(|x| x.as_str())
                    .unwrap_or("")
                    .to_string();
                let path = imp
                    .get("path")
                    .and_then(|x| x.as_str())
                    .unwrap_or("")
                    .to_string();
                let fingerprint = imp.get("fingerprint").cloned();
                model.imports.push(crate::model::ModelImport {
                    id,
                    path,
                    fingerprint,
                });
            }
        } else {
            return Err(ModelError::V3Schema("imports must be an array".into()));
        }
    }
    if let Some(params) = obj.get("parameters").and_then(|v| v.as_array()) {
        for p in params {
            model.parameters.push(parameter_from_value(p)?);
        }
    }
    if let Some(features) = obj.get("features").and_then(|v| v.as_array()) {
        for f in features {
            model.features.push(feature_from_value(f)?);
        }
    }
    Ok(model)
}

fn parameter_from_value(v: &Value) -> ModelResult<Parameter> {
    let id = v
        .get("id")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("parameter missing id".into()))?
        .to_string();
    let name = v
        .get("name")
        .and_then(|x| x.as_str())
        .unwrap_or("")
        .to_string();
    let unit = v
        .get("unit")
        .and_then(|x| x.as_str())
        .unwrap_or("mm")
        .to_string();
    let value = parameter_value_from_value(
        v.get("value")
            .ok_or_else(|| ModelError::V3Schema("parameter missing value".into()))?,
    )?;
    Ok(Parameter {
        id: crate::model::ParameterId::from_string(id),
        name,
        unit,
        value,
    })
}

fn parameter_value_from_value(v: &Value) -> ModelResult<ParameterValue> {
    let t = v
        .get("type")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("parameter value missing type".into()))?;
    match t {
        "literal" => {
            let n = v
                .get("number")
                .and_then(|x| x.as_f64())
                .ok_or_else(|| ModelError::V3Schema("literal missing number".into()))?;
            Ok(ParameterValue::Literal { number: n })
        }
        "alias" => {
            let s = v
                .get("source")
                .and_then(|x| x.as_str())
                .ok_or_else(|| ModelError::V3Schema("alias missing source".into()))?
                .to_string();
            Ok(ParameterValue::Alias {
                source: crate::model::ParameterId::from_string(s),
            })
        }
        // Non-scalar values deserialize through their own serde derives and are
        // VALIDATED on read: a document carrying an impossible profile fails at
        // open, not silently at regeneration time years later.
        "profile" => {
            let value: crate::model::ProfileValue = serde_json::from_value(
                v.get("value")
                    .cloned()
                    .ok_or_else(|| ModelError::V3Schema("profile missing value".into()))?,
            )
            .map_err(|e| ModelError::V3Schema(format!("invalid profile: {e}")))?;
            value.validate()?;
            Ok(ParameterValue::Profile { value })
        }
        "edge_set" => {
            let value: crate::model::EdgeSetValue = serde_json::from_value(
                v.get("value")
                    .cloned()
                    .ok_or_else(|| ModelError::V3Schema("edge_set missing value".into()))?,
            )
            .map_err(|e| ModelError::V3Schema(format!("invalid edge set: {e}")))?;
            value.validate()?;
            Ok(ParameterValue::EdgeSet { value })
        }
        "boolean" => {
            let kind: crate::model::BooleanKind = serde_json::from_value(
                v.get("kind")
                    .cloned()
                    .ok_or_else(|| ModelError::V3Schema("boolean missing kind".into()))?,
            )
            .map_err(|e| ModelError::V3Schema(format!("invalid boolean kind: {e}")))?;
            Ok(ParameterValue::Boolean { kind })
        }
        "feature_ref" => {
            let s = v
                .get("feature")
                .and_then(|x| x.as_str())
                .ok_or_else(|| ModelError::V3Schema("feature_ref missing feature".into()))?
                .to_string();
            Ok(ParameterValue::FeatureRef {
                feature: crate::model::FeatureId::from_string(s),
            })
        }
        other => Err(ModelError::V3Schema(format!(
            "unknown parameter value type {other:?}"
        ))),
    }
}

fn feature_from_value(v: &Value) -> ModelResult<Feature> {
    let id = v
        .get("id")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("feature missing id".into()))?
        .to_string();
    let kind = feature_kind_from_value(
        v.get("kind")
            .ok_or_else(|| ModelError::V3Schema("feature missing kind".into()))?,
    )?;
    let mut feature = Feature::new(crate::model::FeatureId::from_string(id), kind);

    if let Some(params) = v.get("parameters").and_then(|x| x.as_object()) {
        for (k, val) in params {
            feature
                .parameters
                .insert(k.clone(), parameter_value_from_value(val)?);
        }
    }
    if let Some(inputs) = v.get("inputs").and_then(|x| x.as_array()) {
        for i in inputs {
            let source = i
                .get("source_feature")
                .and_then(|x| x.as_str())
                .ok_or_else(|| ModelError::V3Schema("input missing source_feature".into()))?
                .to_string();
            let slot = i
                .get("slot")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string();
            feature.inputs.push(crate::model::FeatureInput {
                source_feature: FeatureId::from_string(source),
                slot,
                body_key: None,
            });
        }
    }
    if let Some(gr) = v.get("generated_refs").and_then(|x| x.as_object()) {
        feature.generated_refs = DerivedTopologySummary {
            count: gr.get("count").and_then(|x| x.as_u64()).unwrap_or(0) as usize,
            topology_digest: gr
                .get("topology_digest")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        };
    }
    feature.suppressed = v
        .get("suppressed")
        .and_then(|x| x.as_bool())
        .unwrap_or(false);
    feature.authored_index = v
        .get("authored_index")
        .and_then(|x| x.as_u64())
        .unwrap_or(0) as usize;
    if let Some(refs_val) = v.get("source_refs") {
        if let Some(refs) = refs_val.as_array() {
            for r in refs {
                feature.source_refs.push(entity_ref_from_value(r)?);
            }
        } else {
            return Err(ModelError::V3Schema("source_refs must be an array".into()));
        }
    }
    if let Some(provenance) = v.get("provenance").and_then(|x| x.as_object()) {
        feature.provenance.origin = provenance
            .get("origin")
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
        feature.provenance.at = provenance
            .get("at")
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
    }
    // No provenance block at all (a pre-provenance document) leaves the defaults in
    // place: empty origin, which FeatureOrigin::parse reads as Unrecorded.
    if let Some(s) = v.get("state").and_then(|x| x.as_str()) {
        feature.state = match s {
            "authored" => FeatureState::Authored,
            "queued" => FeatureState::Queued,
            "evaluating" => FeatureState::Evaluating,
            "evaluated" => FeatureState::Evaluated,
            "failed" => FeatureState::Failed,
            _ => FeatureState::Authored,
        };
    }
    Ok(feature)
}

fn feature_kind_from_value(v: &Value) -> ModelResult<FeatureKind> {
    let kind = v
        .get("kind")
        .and_then(|x| x.as_str())
        .ok_or_else(|| ModelError::V3Schema("kind missing kind field".into()))?;
    let k = match kind {
        "import_step" => FeatureKind::ImportStep {
            path: v
                .get("path")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        },
        "primitive_box" => FeatureKind::PrimitiveBox,
        "primitive_cylinder" => FeatureKind::PrimitiveCylinder,
        "translate_body" => FeatureKind::TranslateBody,
        "extrude_profile" => FeatureKind::ExtrudeProfile,
        "boolean_body" => FeatureKind::BooleanBody,
        "cut_extrude" => FeatureKind::CutExtrude,
        "fillet_edges" => FeatureKind::FilletEdges,
        "chamfer_edges" => FeatureKind::ChamferEdges,
        "loft_sections" => FeatureKind::LoftSections,
        "sweep_path" => FeatureKind::SweepPath,
        "offset_face_planar" => FeatureKind::OffsetFacePlanar,
        "bspline_tube" => FeatureKind::BsplineTube,
        "revolve_path" => FeatureKind::RevolvePath,
        "revolve_cut_path" => FeatureKind::RevolveCutPath,
        "wedge_body" => FeatureKind::WedgeBody,
        "naca_airfoil" => FeatureKind::NacaAirfoil,
        "naca5_airfoil" => FeatureKind::Naca5DigitAirfoil,
        "sweep_cut_path" => FeatureKind::SweepCutPath,
        "loft_cut_sections" => FeatureKind::LoftCutSections,
        "helical_thread_ridge" => FeatureKind::HelicalThreadRidge,
        "split_body" => FeatureKind::SplitBody,
        "path_pattern" => FeatureKind::PathPattern,
        "rib_body" => FeatureKind::RibBody,
        "web_network" => FeatureKind::WebNetwork,
        "hole_body" => FeatureKind::HoleBody,
        "shell_body" => FeatureKind::ShellBody,
        "draft_angle" => FeatureKind::DraftAngle,
        "rect_pattern" => FeatureKind::RectPattern,
        "circ_pattern" => FeatureKind::CircPattern,
        "mirror_body" => FeatureKind::MirrorBody,
        "work_plane" => FeatureKind::WorkPlane,
        "work_axis" => FeatureKind::WorkAxis,
        "primitive_sphere" => FeatureKind::PrimitiveSphere,
        "primitive_cone" => FeatureKind::PrimitiveCone,
        "primitive_torus" => FeatureKind::PrimitiveTorus,
        "scale_body" => FeatureKind::ScaleBody,
        "rotate_body" => FeatureKind::RotateBody,
        "offset_body" => FeatureKind::OffsetBody,
        "sew_body" => FeatureKind::SewBody,
        "clean_body" => FeatureKind::CleanBody,
        "insert_component" => FeatureKind::InsertComponent {
            feature_id: v
                .get("feature_id")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        },
        "mate_coincident" => FeatureKind::MateCoincident {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
        },
        "mate_parallel" => FeatureKind::MateParallel {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
        },
        "mate_perpendicular" => FeatureKind::MatePerpendicular {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
        },
        "mate_distance" => FeatureKind::MateDistance {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
            distance_mm: v
                .get("distance_mm")
                .and_then(|x| x.as_f64())
                .ok_or_else(|| ModelError::V3Schema("mate_distance missing distance_mm".into()))?,
        },
        "mate_angle" => FeatureKind::MateAngle {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
            angle_rad: v
                .get("angle_rad")
                .and_then(|x| x.as_f64())
                .ok_or_else(|| ModelError::V3Schema("mate_angle missing angle_rad".into()))?,
        },
        "mate_fixed" => FeatureKind::MateFixed {
            component: v
                .get("component")
                .and_then(|x| x.as_str())
                .ok_or_else(|| ModelError::V3Schema("mate_fixed missing component".into()))?
                .to_string(),
        },
        "mate_lock" => FeatureKind::MateLock {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
            offset_mm: {
                let arr = v
                    .get("offset_mm")
                    .and_then(|x| x.as_array())
                    .ok_or_else(|| ModelError::V3Schema("mate_lock missing offset_mm".into()))?;
                let vals: Option<Vec<f64>> = arr.iter().map(|x| x.as_f64()).collect();
                let vals = vals.ok_or_else(|| {
                    ModelError::V3Schema("mate_lock offset_mm must be three numbers".into())
                })?;
                if vals.len() != 3 {
                    return Err(ModelError::V3Schema(
                        "mate_lock offset_mm must have exactly 3 elements".into(),
                    ));
                }
                [vals[0], vals[1], vals[2]]
            },
        },
        "mate_concentric" => FeatureKind::MateConcentric {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
        },
        "mate_symmetric" => FeatureKind::MateSymmetric {
            face_a: face_ref_from_value(
                v.get("face_a")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_a".into()))?,
            )?,
            face_b: face_ref_from_value(
                v.get("face_b")
                    .ok_or_else(|| ModelError::V3Schema("mate missing face_b".into()))?,
            )?,
            plane: face_ref_from_value(
                v.get("plane")
                    .ok_or_else(|| ModelError::V3Schema("mate_symmetric missing plane".into()))?,
            )?,
        },
        "mate_width" => FeatureKind::MateWidth {
            tab_a: face_ref_from_value(
                v.get("tab_a")
                    .ok_or_else(|| ModelError::V3Schema("mate_width missing tab_a".into()))?,
            )?,
            tab_b: face_ref_from_value(
                v.get("tab_b")
                    .ok_or_else(|| ModelError::V3Schema("mate_width missing tab_b".into()))?,
            )?,
            center: face_ref_from_value(
                v.get("center")
                    .ok_or_else(|| ModelError::V3Schema("mate_width missing center".into()))?,
            )?,
        },
        other => {
            return Err(ModelError::V3Schema(format!(
                "unknown feature kind {other:?}"
            )))
        }
    };
    Ok(k)
}
