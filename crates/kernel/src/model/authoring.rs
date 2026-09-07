//! Authoring features into a persisted student model.
//!
//! This is the N3 capture point. Everything before it — `FeatureOrigin`,
//! `ProvenanceSummary`, assist tiers, `SubmissionAttestation` — could record,
//! evaluate, sign and verify authorship, but **nothing wrote it**. Features were
//! executed as one-off approved operations and the authorship machinery sat idle.
//!
//! The rule that makes the record trustworthy: **origin is stamped by the code path
//! that knows how the feature came to exist, not chosen freely by the caller.** A
//! student can pick "human authored" for work the assistant proposed — that is an
//! honesty question, and no software can adjudicate it. But the DISTINCTION between
//! "the human typed the parameters" and "the assistant proposed and the human
//! accepted" is not a matter of opinion: the application knows which happened, so it
//! stamps it, and the student is never given the chance to mislabel that part.
//!
//! The supported entry point is [`author_feature`]: given a model, an operation, and
//! how it came to be authored, it appends a well-formed feature with a stable id, a
//! deterministic authored index, provenance from the origin witness, and (for
//! booleans) a validated tool reference.

use crate::model::geometry_value::{BooleanKind, EdgeSetValue, ProfileValue};
use crate::model::provenance::FeatureOrigin;
use crate::model::{
    Feature, FeatureId, FeatureKind, Model, ModelError, ModelResult, ParameterValue,
};
use crate::plan::PlannedOperation;

/// Witness to how a feature came to exist. Constructed by the code path that
/// observed the authorship, never parsed from user input.
///
/// `Unrecorded` is deliberately not constructible here: a feature that reaches the
/// model through this module always carries a definite origin, and the only way to
/// get `Unrecorded` into a document is to bypass authoring entirely — which the
/// evaluation layer already treats as non-compliant.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OriginWitness {
    /// A human supplied the parameters directly in the authoring UI.
    HumanAuthored,
    /// An assistant proposed the parameters and the human accepted them unchanged.
    AiProposedAccepted,
    /// An assistant proposed and the human then changed at least one parameter.
    AiProposedEdited,
    /// The feature arrived with an imported file.
    Imported,
}

impl OriginWitness {
    /// The origin this witness records.
    pub fn origin(self) -> FeatureOrigin {
        match self {
            OriginWitness::HumanAuthored => FeatureOrigin::HumanAuthored,
            OriginWitness::AiProposedAccepted => FeatureOrigin::AiProposedAccepted,
            OriginWitness::AiProposedEdited => FeatureOrigin::AiProposedEdited,
            OriginWitness::Imported => FeatureOrigin::Imported,
        }
    }

    /// A short human-readable provenance string stored on the feature.
    fn label(self) -> &'static str {
        match self {
            OriginWitness::HumanAuthored => "authored in the modelling workspace by the student",
            OriginWitness::AiProposedAccepted => {
                "proposed by the assistant and accepted unchanged"
            }
            OriginWitness::AiProposedEdited => {
                "proposed by the assistant, then edited by the student"
            }
            OriginWitness::Imported => "arrived with an imported model file",
        }
    }
}

/// The parameters a feature carries, as authored. Built from a planned operation so
/// the SAME parameters that were approved for execution are persisted as the
/// definition — an approval that does not match the stored feature is a defect this
/// construction makes impossible.
#[derive(Debug, Clone, PartialEq)]
pub enum AuthoredParameters {
    Extrude {
        profile: ProfileValue,
        vector_mm: [f64; 3],
    },
    Cylinder {
        r_mm: f64,
        h_mm: f64,
    },
    Box {
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    },
    Translate {
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    },
    Boolean {
        kind: BooleanKind,
        tool_feature: String,
    },
    Fillet {
        radius_mm: f64,
        edges: EdgeSetValue,
    },
    Chamfer {
        distance_mm: f64,
        edges: EdgeSetValue,
    },
    Loft {
        sections: Vec<ProfileValue>,
        ruled: bool,
    },
    Sweep {
        profile: ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
    },
}

impl AuthoredParameters {
    /// The feature kind these parameters produce.
    pub fn kind(&self) -> FeatureKind {
        match self {
            AuthoredParameters::Extrude { .. } => FeatureKind::ExtrudeProfile,
            AuthoredParameters::Cylinder { .. } => FeatureKind::PrimitiveCylinder,
            AuthoredParameters::Box { .. } => FeatureKind::PrimitiveBox,
            AuthoredParameters::Translate { .. } => FeatureKind::TranslateBody,
            AuthoredParameters::Boolean { .. } => FeatureKind::BooleanBody,
            AuthoredParameters::Fillet { .. } => FeatureKind::FilletEdges,
            AuthoredParameters::Chamfer { .. } => FeatureKind::ChamferEdges,
            AuthoredParameters::Loft { .. } => FeatureKind::LoftSections,
            AuthoredParameters::Sweep { .. } => FeatureKind::SweepPath,
        }
    }

    /// The role→binding map the feature persists.
    fn parameters(self) -> Vec<(String, ParameterValue)> {
        let lit = |v: f64| ParameterValue::literal(v);
        match self {
            AuthoredParameters::Extrude {
                profile,
                vector_mm,
            } => vec![
                ("profile".into(), ParameterValue::profile(profile)),
                ("dx_mm".into(), lit(vector_mm[0])),
                ("dy_mm".into(), lit(vector_mm[1])),
                ("dz_mm".into(), lit(vector_mm[2])),
            ],
            AuthoredParameters::Cylinder { r_mm, h_mm } => {
                vec![("r_mm".into(), lit(r_mm)), ("h_mm".into(), lit(h_mm))]
            }
            AuthoredParameters::Box {
                dx_mm,
                dy_mm,
                dz_mm,
            } => vec![
                ("dx_mm".into(), lit(dx_mm)),
                ("dy_mm".into(), lit(dy_mm)),
                ("dz_mm".into(), lit(dz_mm)),
            ],
            AuthoredParameters::Translate {
                dx_mm,
                dy_mm,
                dz_mm,
            } => vec![
                ("dx_mm".into(), lit(dx_mm)),
                ("dy_mm".into(), lit(dy_mm)),
                ("dz_mm".into(), lit(dz_mm)),
            ],
            AuthoredParameters::Boolean { kind, tool_feature } => vec![
                ("kind".into(), ParameterValue::boolean(kind)),
                (
                    "tool".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(tool_feature)),
                ),
            ],
            AuthoredParameters::Fillet { radius_mm, edges } => vec![
                ("radius_mm".into(), lit(radius_mm)),
                ("edges".into(), ParameterValue::edge_set(edges)),
            ],
            AuthoredParameters::Chamfer {
                distance_mm,
                edges,
            } => vec![
                ("distance_mm".into(), lit(distance_mm)),
                ("edges".into(), ParameterValue::edge_set(edges)),
            ],
            AuthoredParameters::Loft { sections, ruled } => {
                let mut params = Vec::new();
                for (i, section) in sections.into_iter().enumerate() {
                    params.push((format!("section_{i}"), ParameterValue::profile(section)));
                }
                params.push(("ruled".into(), lit(if ruled { 1.0 } else { 0.0 })));
                params
            }
            AuthoredParameters::Sweep {
                profile,
                spine_points_mm,
            } => {
                let mut params = vec![("profile".into(), ParameterValue::profile(profile))];
                for (i, point) in spine_points_mm.into_iter().enumerate() {
                    params.push((format!("spine_{i}_x"), lit(point[0])));
                    params.push((format!("spine_{i}_y"), lit(point[1])));
                    params.push((format!("spine_{i}_z"), lit(point[2])));
                }
                params
            }
        }
    }

    /// A one-line summary for the model tree, naming what will be built. Volume is
    /// deliberately absent — only the kernel measures, and anything else would be a
    /// guess presented as a fact.
    pub fn label(&self) -> String {
        match self {
            AuthoredParameters::Extrude { profile, vector_mm } => {
                let distance = (vector_mm[0] * vector_mm[0]
                    + vector_mm[1] * vector_mm[1]
                    + vector_mm[2] * vector_mm[2])
                    .sqrt();
                match profile {
                    ProfileValue::Polygon { points_mm } => {
                        format!("Extrude a {}-point profile {} mm", points_mm.len(), distance)
                    }
                    ProfileValue::Circle { r_mm, .. } => {
                        format!("Extrude a {} mm circle {} mm", r_mm, distance)
                    }
                }
            }
            AuthoredParameters::Cylinder { r_mm, h_mm } => {
                format!("Cylinder r{r_mm} × {h_mm} mm")
            }
            AuthoredParameters::Box {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!("Box {dx_mm}×{dy_mm}×{dz_mm} mm"),
            AuthoredParameters::Translate {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!("Move by ({dx_mm}, {dy_mm}, {dz_mm}) mm"),
            AuthoredParameters::Boolean { kind, tool_feature } => {
                let verb = match kind {
                    BooleanKind::Union => "Join with",
                    BooleanKind::Subtract => "Cut with",
                    BooleanKind::Intersect => "Intersect with",
                };
                format!("{verb} {tool_feature}")
            }
            AuthoredParameters::Fillet { radius_mm, .. } => {
                format!("Fillet {radius_mm} mm")
            }
            AuthoredParameters::Chamfer { distance_mm, .. } => {
                format!("Chamfer {distance_mm} mm")
            }
            AuthoredParameters::Loft { sections, ruled } => {
                let mode = if *ruled { "ruled" } else { "smooth" };
                format!("Loft {} sections ({mode})", sections.len())
            }
            AuthoredParameters::Sweep {
                profile,
                spine_points_mm,
            } => {
                let desc = match profile {
                    ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    ProfileValue::Circle { r_mm, .. } => format!("r={r_mm}mm circle"),
                };
                format!("Sweep {desc} along {}-point path", spine_points_mm.len())
            }
        }
    }
}

/// Append an authored feature to a model, stamping its provenance.
///
/// * The feature id is caller-chosen so the rest of the document can reference it
///   (a boolean names its tool by feature). Duplicate ids are refused — a model with
///   two `f-drill`s is ambiguous in a way that must fail here rather than at
///   execution.
/// * `authored_index` is derived as `max(existing) + 1`, so the authoring order is
///   the deterministic tie-break the model layer already relies on.
/// * Timestamps are deliberately absent from what this writes: `provenance.at` is
///   definition-unstable and the canonicalizer strips it anyway, so it carries the
///   provenance LABEL (how the feature came to exist) rather than a clock reading.
pub fn author_feature(
    model: &mut Model,
    feature_id: impl Into<String>,
    parameters: AuthoredParameters,
    witness: OriginWitness,
) -> ModelResult<FeatureId> {
    let feature_id = feature_id.into();
    if feature_id.trim().is_empty() {
        return Err(ModelError::V3Schema(
            "FEATURE_ID_REQUIRED: a feature must have a non-empty id".into(),
        ));
    }
    if model.features.iter().any(|f| f.id.0 == feature_id) {
        return Err(ModelError::V3Schema(format!(
            "FEATURE_ID_DUPLICATE: {feature_id} already exists in this model"
        )));
    }

    // A boolean's tool must exist in THIS model at authoring time. Checking here
    // means a dangling reference can never enter a saved document; the regeneration
    // layer re-checks at plan time, but that failure mode (a document that only
    // breaks when re-planned) is far worse to debug than an immediate refusal.
    if let AuthoredParameters::Boolean { tool_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == tool_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "feature {tool_feature} does not exist in this model yet; author the tool \
                 body before the boolean that uses it"
            )));
        }
    }

    let next_index = model
        .features
        .iter()
        .map(|f| f.authored_index)
        .max()
        .map_or(0, |max| max + 1);

    let mut feature = Feature::new(FeatureId::from_string(feature_id.clone()), parameters.kind());
    feature.authored_index = next_index;
    for (role, value) in parameters.parameters() {
        feature.parameters.insert(role, value);
    }
    feature.provenance.origin = witness.origin().as_str().to_string();
    feature.provenance.at = witness.label().to_string();
    model.features.push(feature);
    Ok(FeatureId::from_string(feature_id))
}

/// Derive the authored parameters from the operation that was approved and executed.
///
/// This is the bridge that keeps an approval and a stored feature in agreement: the
/// feature is built from the SAME operation the user approved, not re-derived from
/// input. Returns `None` for an import, which is a file-level event rather than an
/// authored feature.
pub fn parameters_of_operation(operation: &PlannedOperation) -> Option<AuthoredParameters> {
    match operation {
        PlannedOperation::ExtrudeProfile {
            profile,
            vector_mm,
        } => Some(AuthoredParameters::Extrude {
            profile: profile.clone(),
            vector_mm: *vector_mm,
        }),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => Some(AuthoredParameters::Cylinder {
            r_mm: *r_mm,
            h_mm: *h_mm,
        }),
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => Some(AuthoredParameters::Box {
            dx_mm: *dx_mm,
            dy_mm: *dy_mm,
            dz_mm: *dz_mm,
        }),
        PlannedOperation::TranslateActive {
            dx_mm,
            dy_mm,
            dz_mm,
        } => Some(AuthoredParameters::Translate {
            dx_mm: *dx_mm,
            dy_mm: *dy_mm,
            dz_mm: *dz_mm,
        }),
        PlannedOperation::BooleanActive { kind, tool_feature } => {
            Some(AuthoredParameters::Boolean {
                kind: *kind,
                tool_feature: tool_feature.clone(),
            })
        }
        PlannedOperation::FilletActive { radius_mm, edges } => Some(AuthoredParameters::Fillet {
            radius_mm: *radius_mm,
            edges: edges.clone(),
        }),
        PlannedOperation::ChamferActive {
            distance_mm,
            edges,
        } => Some(AuthoredParameters::Chamfer {
            distance_mm: *distance_mm,
            edges: edges.clone(),
        }),
        PlannedOperation::LoftActive { sections, ruled } => Some(AuthoredParameters::Loft {
            sections: sections.clone(),
            ruled: *ruled,
        }),
        PlannedOperation::SweepActive {
            profile,
            spine_points_mm,
        } => Some(AuthoredParameters::Sweep {
            profile: profile.clone(),
            spine_points_mm: spine_points_mm.clone(),
        }),
    }
}

#[cfg(test)]
#[path = "authoring_tests.rs"]
mod tests;
