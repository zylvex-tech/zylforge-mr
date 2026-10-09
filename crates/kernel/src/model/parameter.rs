//! Parameter resolution: literals, aliases, and typed non-scalar values.
//!
//! Scalars resolve through alias chains with cycle detection. Non-scalar values
//! (profiles, edge sets, boolean kinds, feature references) do not participate in
//! alias chains — they are authored directly — so each has its own resolver that
//! reports a precise type error rather than failing somewhere inside the scalar
//! path.

use crate::model::geometry_value::{BooleanKind, EdgeSetValue, ProfileValue};
use crate::model::{FeatureId, Model, ModelError, ModelResult, ParameterId, ParameterValue};

/// Resolve a [`ParameterValue`] against a model's named parameters to a concrete f64.
///
/// * `Literal { number }` → the number, rejecting non-finite values.
/// * `Alias { source }` → recursively resolves the referenced model parameter.
/// * anything non-scalar → a typed error naming the actual kind.
///
/// Cycles through aliases are detected and reported (no infinite recursion).
pub fn resolve_parameter(model: &Model, value: &ParameterValue) -> ModelResult<f64> {
    let mut seen = std::collections::HashSet::new();
    resolve_inner(model, value, &mut seen)
}

fn resolve_inner(
    model: &Model,
    value: &ParameterValue,
    seen: &mut std::collections::HashSet<ParameterId>,
) -> ModelResult<f64> {
    match value {
        ParameterValue::Literal { number } => {
            if !number.is_finite() {
                return Err(ModelError::NotFinite);
            }
            Ok(*number)
        }
        ParameterValue::Alias { source } => {
            if !seen.insert(source.clone()) {
                return Err(ModelError::AliasCycle(source.clone()));
            }
            let param = model
                .parameter(source)
                .ok_or_else(|| ModelError::ParameterNotFound(source.clone()))?;
            resolve_inner(model, &param.value, seen)
        }
        other => Err(ModelError::V3Schema(format!(
            "PARAMETER_TYPE_MISMATCH: expected a number, found a {} binding",
            other.kind_name()
        ))),
    }
}

/// Resolve a named role binding inside a feature to a concrete f64.
pub fn resolve_role(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<f64> {
    let binding = parameters
        .get(role)
        .ok_or_else(|| ModelError::UnresolvedParameter(feature_id.clone(), role.to_string()))?;
    resolve_parameter(model, binding)
}

/// Fetch a role binding, or a typed "which role is missing" error.
fn binding<'a>(
    feature_id: &FeatureId,
    parameters: &'a std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<&'a ParameterValue> {
    parameters
        .get(role)
        .ok_or_else(|| ModelError::UnresolvedParameter(feature_id.clone(), role.to_string()))
}

fn mismatch(feature_id: &FeatureId, role: &str, expected: &str, found: &str) -> ModelError {
    ModelError::UnresolvedParameter(
        feature_id.clone(),
        format!("role {role:?} must be a {expected} binding, found {found}"),
    )
}

/// Resolve a role bound to a sketch profile. The profile is validated here, so an
/// invalid one cannot reach the geometry kernel or be silently regenerated.
pub fn resolve_profile_role(
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<ProfileValue> {
    match binding(feature_id, parameters, role)? {
        ParameterValue::Profile { value } => {
            value.validate()?;
            Ok(value.clone())
        }
        other => Err(mismatch(feature_id, role, "profile", other.kind_name())),
    }
}

/// Resolve a role bound to an edge set.
pub fn resolve_edge_set_role(
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<EdgeSetValue> {
    match binding(feature_id, parameters, role)? {
        ParameterValue::EdgeSet { value } => {
            value.validate()?;
            Ok(value.clone())
        }
        other => Err(mismatch(feature_id, role, "edge_set", other.kind_name())),
    }
}

/// Resolve a role bound to a boolean kind.
pub fn resolve_boolean_role(
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<BooleanKind> {
    match binding(feature_id, parameters, role)? {
        ParameterValue::Boolean { kind } => Ok(*kind),
        other => Err(mismatch(feature_id, role, "boolean", other.kind_name())),
    }
}

/// Resolve a role bound to a reference to another feature, checking that the
/// referenced feature actually exists in the model. A dangling tool reference is an
/// invalidated reference, not a silent no-op.
pub fn resolve_feature_ref_role(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<FeatureId> {
    match binding(feature_id, parameters, role)? {
        ParameterValue::FeatureRef { feature } => {
            // D1.5: a PRINCIPAL DATUM id (datum-plane-xy, ...) is a valid
            // reference — the datum system is a deterministic virtual layer
            // present in every model, so the reference resolves without a
            // persisted feature. Anything else must exist.
            if !model.features.iter().any(|f| &f.id == feature)
                && !crate::model::datum::is_datum_id(&feature.0)
            {
                return Err(ModelError::ReferenceInvalidated(format!(
                    "feature {feature} referenced by role {role:?} does not exist in this model"
                )));
            }
            Ok(feature.clone())
        }
        other => Err(mismatch(feature_id, role, "feature_ref", other.kind_name())),
    }
}

/// Resolve a scalar role that may legitimately be absent — `None` when nothing
/// is bound. Absence is the ONLY tolerated state: a bound-but-wrong-type role is
/// still a typed error, so a corrupt role can never be read as "no value".
///
/// CAD-013 relies on this for roles whose presence changes a feature's meaning
/// (`offset_mm`, `plane_feature`): old features simply do not bind them.
pub fn resolve_optional_role(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<Option<f64>> {
    match parameters.get(role) {
        None => Ok(None),
        Some(_) => Ok(Some(resolve_parameter(
            model,
            binding(feature_id, parameters, role)?,
        )?)),
    }
}

/// Resolve an optional feature-reference role: `None` when nothing is bound,
/// otherwise the reference — still checked against the model, because a dangling
/// reference is an invalidated reference whether it is optional or not.
pub fn resolve_optional_feature_ref_role(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, ParameterValue>,
    role: &str,
) -> ModelResult<Option<FeatureId>> {
    match parameters.get(role) {
        None => Ok(None),
        Some(ParameterValue::FeatureRef { feature }) => {
            // D1.5: principal datum ids resolve without a persisted feature
            // (see resolve_feature_ref_role).
            if !model.features.iter().any(|f| &f.id == feature)
                && !crate::model::datum::is_datum_id(&feature.0)
            {
                return Err(ModelError::ReferenceInvalidated(format!(
                    "feature {feature} referenced by role {role:?} does not exist in this model"
                )));
            }
            Ok(Some(feature.clone()))
        }
        Some(other) => Err(mismatch(feature_id, role, "feature_ref", other.kind_name())),
    }
}
