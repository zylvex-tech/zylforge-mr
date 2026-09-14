//! Deterministic, typed engineering-constraint evaluation (Phase 2).
//!
//! The Engineering Intent Model (EIM) stores constraints, but historically
//! their `expression` is an opaque string that `gate` evaluates with text
//! heuristics. This module provides the **typed constraint evaluator**:
//! it parses a constraint's `expression` into a structured `ConstraintBound`
//! and evaluates it against a set of measured/derived `EngineeringFact`s,
//! returning exactly:
//!
//! * [`ConstraintStatus::Satisfied`]  — the facts prove the constraint holds.
//! * [`ConstraintStatus::Violated`]    — the facts prove the constraint fails.
//! * [`ConstraintStatus::Unknown`]     — facts are insufficient (no fact, or the
//!   expression/quantity/unit cannot be interpreted deterministically).
//!
//! The evaluator is pure, deterministic, network-free and LLM-free. It never
//! coerces `UNKNOWN` into `Satisfied` or `Violated`; a missing fact or an
//! uninterpretable bound is an explicit `UNKNOWN` with evidence.
//!
//! This module consumes the **same** [`crate::eim::Constraint`] type as the
//! rest of the EIM — it does not introduce a parallel constraint model.

use serde::{Deserialize, Serialize};

use crate::eim::{Constraint, ConstraintType};

/// A quantity the evaluator can reason over deterministically.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ConstraintQuantity {
    Volume,
    Length,
    Width,
    Height,
    Diameter,
    SurfaceArea,
    Mass,
    Density,
    YieldStrength,
    Load,
    Feature,
    Cost,
    Unknown,
}

/// Comparison operator.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ComparisonOperator {
    Lt,
    Le,
    Gt,
    Ge,
    Eq,
}

impl ComparisonOperator {
    /// Apply the operator to two canonical-unit f64 values.
    pub fn apply(&self, lhs: f64, rhs: f64) -> bool {
        match self {
            ComparisonOperator::Lt => lhs < rhs,
            ComparisonOperator::Le => lhs <= rhs,
            ComparisonOperator::Gt => lhs > rhs,
            ComparisonOperator::Ge => lhs >= rhs,
            ComparisonOperator::Eq => (lhs - rhs).abs() < 1e-9,
        }
    }
}

/// The typed, structured form of a constraint bound, derived by deterministically
/// parsing a `Constraint.expression` string.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConstraintBound {
    pub quantity: ConstraintQuantity,
    pub operator: ComparisonOperator,
    pub value: f64,
    pub unit: String,
}

impl ConstraintBound {
    /// Parse a constraint expression of the documented grammar:
    ///   `quantity <op> number unit`
    /// e.g. `mass < 500g`, `load >= 50 N`, `volume <= 100000 mm3`,
    /// `yield >= 200 MPa`, `density <= 2700 kg/m3`, `length <= 100 mm`.
    ///
    /// Returns `None` when the expression is not deterministically interpretable
    /// (an unknown quantity, missing number/operator, or unknown operator) — the
    /// caller then reports [`ConstraintStatus::Unknown`]. This is deliberately
    /// strict: the evaluator never guesses a quantity it cannot resolve.
    pub fn from_expression(expression: &str) -> Option<ConstraintBound> {
        let s = expression.trim();
        if s.is_empty() {
            return None;
        }

        // Split quantity (leading word) from the remaining comparison+number+unit.
        let (quantity, rest) = split_quantity(s)?;
        let quantity = quantity_keyword(quantity)?;

        // Locate the operator anywhere after the quantity.
        let (op, after_op) = find_operator(rest)?;
        // The operator slice may carry leading whitespace before the number.
        let after_op = after_op.trim_start();

        // Leading number (supports decimals and an optional initial '+' or '-').
        let number = leading_number(after_op)?;
        let unit = after_op[number.len()..].trim().to_string();

        if !number.is_empty() && unit.is_empty() {
            // A bare number with no unit is acceptable only for dimensionless
            // constraints; we treat it as dimensionless and keep the unit blank.
        }

        Some(ConstraintBound {
            quantity,
            operator: op,
            value: number.parse::<f64>().ok()?,
            unit,
        })
    }

    /// True when the bound's quantity requires a fact to evaluate (i.e. not an
    /// unknown quantity). Unknown quantities always evaluate to `Unknown`.
    pub fn is_resolvable(&self) -> bool {
        self.quantity != ConstraintQuantity::Unknown
    }
}

/// (requirement textual quantity, remaining expression)
fn split_quantity(s: &str) -> Option<(&str, &str)> {
    let idx = s.find(|c: char| c.is_whitespace() || is_operator_char(c))?;
    if idx == 0 {
        return None;
    }
    Some((&s[..idx], s[idx..].trim_start()))
}

fn is_operator_char(c: char) -> bool {
    matches!(c, '<' | '>' | '=' | '!' | '~')
}

fn quantity_keyword(s: &str) -> Option<ConstraintQuantity> {
    let q = s.trim().to_ascii_lowercase();
    // Longest/most-specific first.
    let list = [
        ("yield", ConstraintQuantity::YieldStrength),
        ("yield_strength", ConstraintQuantity::YieldStrength),
        ("density", ConstraintQuantity::Density),
        ("volume", ConstraintQuantity::Volume),
        ("diameter", ConstraintQuantity::Diameter),
        ("surface_area", ConstraintQuantity::SurfaceArea),
        ("surface", ConstraintQuantity::SurfaceArea),
        ("length", ConstraintQuantity::Length),
        ("width", ConstraintQuantity::Width),
        ("height", ConstraintQuantity::Height),
        ("mass", ConstraintQuantity::Mass),
        ("load", ConstraintQuantity::Load),
        ("force", ConstraintQuantity::Load),
        ("feature", ConstraintQuantity::Feature),
        ("min_feature", ConstraintQuantity::Feature),
        ("cost", ConstraintQuantity::Cost),
    ];
    for (name, qty) in list {
        if q == name {
            return Some(qty);
        }
    }
    Some(ConstraintQuantity::Unknown)
}

fn find_operator(s: &str) -> Option<(ComparisonOperator, &str)> {
    // Two-char operators first.
    let bytes = s.as_bytes();
    for i in 0..bytes.len() {
        let c = bytes[i] as char;
        match c {
            '<' => {
                if i + 1 < bytes.len() && bytes[i + 1] == b'=' {
                    return Some((ComparisonOperator::Le, &s[i + 2..]));
                }
                return Some((ComparisonOperator::Lt, &s[i + 1..]));
            }
            '>' => {
                if i + 1 < bytes.len() && bytes[i + 1] == b'=' {
                    return Some((ComparisonOperator::Ge, &s[i + 2..]));
                }
                return Some((ComparisonOperator::Gt, &s[i + 1..]));
            }
            '=' => {
                if i + 1 < bytes.len() && bytes[i + 1] == b'=' {
                    return Some((ComparisonOperator::Eq, &s[i + 2..]));
                }
                return Some((ComparisonOperator::Eq, &s[i + 1..]));
            }
            _ => {}
        }
    }
    None
}

/// Leading number (integer or decimal, optional sign) — returns the matched
/// character slice (not just the numeric value) so unit extraction is exact.
/// Accepts a trailing `m3`/`3` unit marker only via the unit field, never here.
fn leading_number(s: &str) -> Option<&str> {
    let mut end = 0;
    let bytes = s.as_bytes();
    if end < bytes.len() && (bytes[end] == b'+' || bytes[end] == b'-') {
        end += 1;
    }
    let mut digits = 0;
    let mut dot = 0;
    while end < bytes.len() {
        let c = bytes[end];
        if c.is_ascii_digit() {
            digits += 1;
            end += 1;
        } else if c == b'.' && dot == 0 {
            dot += 1;
            end += 1;
        } else {
            break;
        }
    }
    if digits == 0 {
        return None;
    }
    Some(&s[..end])
}

/// A measured/derived engineering fact the evaluator compares a bound against.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct EngineeringFact {
    pub quantity: ConstraintQuantity,
    pub value: f64,
    pub unit: String,
    pub source: String,
}

impl EngineeringFact {
    pub fn new(quantity: ConstraintQuantity, value: f64, unit: &str, source: &str) -> Self {
        Self {
            quantity,
            value,
            unit: unit.to_string(),
            source: source.to_string(),
        }
    }
}

/// The verdict for a single constraint.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ConstraintStatus {
    Satisfied,
    Violated,
    Unknown,
}

/// The evaluation of one constraint against the available facts.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConstraintEvaluation {
    pub constraint_id: String,
    pub constraint_type: ConstraintType,
    pub status: ConstraintStatus,
    pub evidence: Vec<String>,
    pub reason: String,
}

/// The evaluation of a whole set of constraints.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvaluationSet {
    pub evaluations: Vec<ConstraintEvaluation>,
    pub overall: ConstraintStatus,
    pub evidence: Vec<String>,
}

impl EvaluationSet {
    /// True when every constraint that could be resolved is satisfied and none
    /// is violated (unknowns are permitted but surfaced).
    pub fn is_satisfied(&self) -> bool {
        self.overall == ConstraintStatus::Satisfied
    }
}

impl ConstraintQuantity {
    /// The canonical unit every fact of this quantity should be expressed in.
    ///
    /// Returns `None` for quantities that have no measurable unit system (e.g.
    /// `Load`, `Feature`, `Cost`) or the `Unknown` sentinel — those are never
    /// compared, so a constraint on them must resolve to `UNKNOWN`.
    pub fn canonical_unit(&self) -> Option<&'static str> {
        match self {
            ConstraintQuantity::Volume => Some("mm3"),
            ConstraintQuantity::Length
            | ConstraintQuantity::Width
            | ConstraintQuantity::Height
            | ConstraintQuantity::Diameter => Some("mm"),
            ConstraintQuantity::SurfaceArea => Some("mm2"),
            ConstraintQuantity::Mass => Some("g"),
            ConstraintQuantity::Density => Some("kg/m3"),
            ConstraintQuantity::YieldStrength => Some("MPa"),
            _ => None,
        }
    }

    /// Convert a `(value, unit)` pair to this quantity's canonical unit.
    ///
    /// Returns `None` when `unit` is not compatible with the quantity (or the
    /// quantity has no unit system). The caller must treat `None` as `UNKNOWN`
    /// and **never** compare against a magnitude in an unknown unit — that is
    /// what previously allowed a `kg` fact to be compared against a `g` bound
    /// and produce a false `SATISFIED`.
    pub fn normalize_to_canonical(&self, value: f64, unit: &str) -> Option<f64> {
        let u = unit.trim().to_ascii_lowercase();
        let factor = match self {
            ConstraintQuantity::Volume => match u.as_str() {
                "" | "mm3" | "mm^3" => 1.0,
                "cm3" | "cm^3" => 1e3,
                "m3" | "m^3" => 1e9,
                "l" => 1e6,
                "ml" => 1e3,
                _ => return None,
            },
            ConstraintQuantity::Length
            | ConstraintQuantity::Width
            | ConstraintQuantity::Height
            | ConstraintQuantity::Diameter => match u.as_str() {
                "" | "mm" => 1.0,
                "cm" => 10.0,
                "m" => 1e3,
                "in" => 25.4,
                "ft" => 304.8,
                _ => return None,
            },
            ConstraintQuantity::SurfaceArea => match u.as_str() {
                "" | "mm2" | "mm^2" => 1.0,
                "cm2" | "cm^2" => 100.0,
                "m2" | "m^2" => 1e6,
                _ => return None,
            },
            ConstraintQuantity::Mass => match u.as_str() {
                "" | "g" => 1.0,
                "kg" => 1e3,
                "mg" => 1e-3,
                "t" => 1e6,
                _ => return None,
            },
            ConstraintQuantity::Density => match u.as_str() {
                "" | "kg/m3" | "kg/m^3" => 1.0,
                "g/cm3" | "g/cm^3" => 1e3,
                _ => return None,
            },
            ConstraintQuantity::YieldStrength => match u.as_str() {
                "" | "mpa" | "n/mm2" | "n/mm^2" => 1.0,
                "gpa" => 1e3,
                _ => return None,
            },
            _ => return None,
        };
        Some(value * factor)
    }
}

/// The typed, deterministic constraint evaluator.
#[derive(Debug, Clone, Default)]
pub struct ConstraintEvaluator;

impl ConstraintEvaluator {
    /// Evaluate a slice of EIM constraints against a set of engineering facts.
    ///
    /// Semantics:
    /// * **Satisfied** — a fact for the bound's quantity exists and satisfies
    ///   the comparison.
    /// * **Violated** — a fact exists and does **not** satisfy the comparison.
    /// * **Unknown** — no fact for the quantity, or the bound is unparseable
    ///   (unknown quantity / missing operator / missing number). Never coerced.
    ///
    /// Aggregation over the set: **VIOLATED** dominates, then **UNKNOWN**, then
    /// **SATISFIED**. A single violated constraint ⇒ overall `Violated`.
    pub fn evaluate(constraints: &[Constraint], facts: &[EngineeringFact]) -> EvaluationSet {
        let mut evaluations = Vec::with_capacity(constraints.len());
        let mut evidence = Vec::new();

        let mut any_violated = false;
        let mut any_unknown = false;

        for constraint in constraints {
            let ev = Self::evaluate_constraint(constraint, facts);
            match ev.status {
                ConstraintStatus::Violated => any_violated = true,
                ConstraintStatus::Unknown => any_unknown = true,
                ConstraintStatus::Satisfied => {}
            }
            evidence.extend(ev.evidence.iter().cloned());
            evaluations.push(ev);
        }

        // Deterministic aggregation: VIOLATED > UNKNOWN > SATISFIED.
        let overall = if any_violated {
            ConstraintStatus::Violated
        } else if any_unknown {
            ConstraintStatus::Unknown
        } else {
            ConstraintStatus::Satisfied
        };

        evidence.dedup();
        EvaluationSet {
            evaluations,
            overall,
            evidence,
        }
    }

    /// Evaluate a single constraint against the facts (also public for targeted
    /// tests / a per-constraint view).
    pub fn evaluate_constraint(
        constraint: &Constraint,
        facts: &[EngineeringFact],
    ) -> ConstraintEvaluation {
        let base_id = constraint.id.clone();

        // 1) Parse the typed bound from the expression. Unparseable ⇒ UNKNOWN.
        let Some(bound) = ConstraintBound::from_expression(&constraint.expression) else {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "expression '{}' is not deterministically interpretable",
                    constraint.expression
                )],
                reason: "Constraint expression cannot be parsed into a typed bound".to_string(),
            };
        };

        if !bound.is_resolvable() {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "quantity in '{}' is not a supported evaluable quantity",
                    constraint.expression
                )],
                reason: "Unknown constraint quantity".to_string(),
            };
        }

        // 2) Find a fact for the quantity (first match wins; facts are deduped by
        //    callers). A missing fact ⇒ UNKNOWN — never assumed satisfied.
        let Some(fact) = facts.iter().find(|f| f.quantity == bound.quantity) else {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "no engineering fact for quantity {:?} (needed to evaluate '{}')",
                    bound.quantity, constraint.expression
                )],
                reason: format!(
                    "Missing engineering fact for {:?}; cannot establish the constraint status",
                    bound.quantity
                ),
            };
        };

        // 3) Compare in canonical unit space. Both the fact and the bound are
        //    normalized to the quantity's canonical unit. An incompatible or
        //    unsupported unit ⇒ UNKNOWN (fail-closed): we never compare magnitudes
        //    across incompatible units, which is what previously let a mass fact
        //    in `kg` be compared against a `g` bound and yield a false `SATISFIED`.
        let Some(canonical_unit) = bound.quantity.canonical_unit() else {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "quantity {:?} has no measurable unit system; cannot evaluate '{}' deterministically",
                    bound.quantity, constraint.expression
                )],
                reason: format!("{:?} has no canonical unit", bound.quantity),
            };
        };
        let Some(fact_value) = bound
            .quantity
            .normalize_to_canonical(fact.value, &fact.unit)
        else {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "fact unit '{}' is incompatible with {:?} (canonical '{}'); cannot evaluate '{}'",
                    fact.unit, bound.quantity, canonical_unit, constraint.expression
                )],
                reason: format!("Fact unit '{}' is not a known {:?} unit", fact.unit, bound.quantity),
            };
        };
        let Some(bound_value) = bound
            .quantity
            .normalize_to_canonical(bound.value, &bound.unit)
        else {
            return ConstraintEvaluation {
                constraint_id: base_id,
                constraint_type: constraint.constraint_type.clone(),
                status: ConstraintStatus::Unknown,
                evidence: vec![format!(
                    "bound unit '{}' is incompatible with {:?} (canonical '{}'); cannot evaluate '{}'",
                    bound.unit, bound.quantity, canonical_unit, constraint.expression
                )],
                reason: format!("Bound unit '{}' is not a known {:?} unit", bound.unit, bound.quantity),
            };
        };

        let holds = bound.operator.apply(fact_value, bound_value);
        let status = if holds {
            ConstraintStatus::Satisfied
        } else {
            ConstraintStatus::Violated
        };

        let conversion_note = if fact.unit.trim().is_empty() && bound.unit.trim().is_empty() {
            String::new()
        } else {
            format!(
                " ({} {}({} -> {}), {} {}({} -> {}))",
                fact.value,
                fact.unit,
                fact.unit,
                fact_value,
                bound.value,
                bound.unit,
                bound.unit,
                bound_value,
            )
        };

        ConstraintEvaluation {
            constraint_id: base_id,
            constraint_type: constraint.constraint_type.clone(),
            status,
            evidence: vec![format!(
                "{:?} {:?} {} {}{} — fact {:?}={} {} (source: {})",
                bound.quantity,
                bound.operator,
                bound.value,
                bound.unit,
                conversion_note,
                bound.quantity,
                fact.value,
                fact.unit,
                fact.source,
            )],
            reason: format!(
                "constraint '{}' evaluated {:?}",
                constraint.expression, status
            ),
        }
    }
}

impl ConstraintType {
    #[allow(clippy::should_implement_trait)]
    pub fn from_str(s: &str) -> ConstraintType {
        match s.trim().to_ascii_lowercase().as_str() {
            "dimensional" => ConstraintType::Dimensional,
            "material" => ConstraintType::Material,
            "load" => ConstraintType::Load,
            "manufacturing" => ConstraintType::Manufacturing,
            "cost" => ConstraintType::Cost,
            "sustainability" => ConstraintType::Sustainability,
            _ => ConstraintType::Dimensional,
        }
    }
}

impl ConstraintEvaluator {
    /// Evaluate constraints given as `(id, constraint_type, expression)` triples —
    /// the shape used by the legacy gate's `GateProposal.constraints`. This lets
    /// the deterministic typed evaluator consume the existing string-expression
    /// constraints without requiring an EIM `Constraint` allocation, so it is a
    /// drop-in additive layer beside the heuristic gate.
    pub fn evaluate_triples(
        triples: &[(String, String, String)],
        facts: &[EngineeringFact],
    ) -> EvaluationSet {
        let constraints: Vec<Constraint> = triples
            .iter()
            .map(|(id, ctype, expression)| Constraint {
                id: id.clone(),
                constraint_type: ConstraintType::from_str(ctype),
                expression: expression.clone(),
                validated: false,
            })
            .collect();
        Self::evaluate(&constraints, facts)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn constraint(id: &str, ctype: ConstraintType, expression: &str) -> Constraint {
        Constraint {
            id: id.to_string(),
            constraint_type: ctype,
            expression: expression.to_string(),
            validated: false,
        }
    }

    #[test]
    fn mass_less_than_satisfied() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 500g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                400.0,
                "g",
                "measure",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
        assert!(ev.evidence.iter().any(|e| e.contains("400")));
    }

    #[test]
    fn mass_less_than_violated() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 500g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                600.0,
                "g",
                "measure",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Violated);
    }

    #[test]
    fn missing_fact_is_unknown_not_satisfied() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 500g"),
            &[],
        );
        assert_eq!(ev.status, ConstraintStatus::Unknown);
        assert!(ev
            .evidence
            .iter()
            .any(|e| e.contains("no engineering fact")));
    }

    #[test]
    fn unparseable_expression_is_unknown() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Load, "keep it light please"),
            &[],
        );
        assert_eq!(ev.status, ConstraintStatus::Unknown);
    }

    #[test]
    fn unknown_quantity_is_unknown() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Cost, "budget <= 100"),
            &[EngineeringFact::new(
                ConstraintQuantity::Cost,
                50.0,
                "",
                "estimate",
            )],
        );
        // Budget is not a supported quantity keyword => Unknown (not coerced to a guess).
        assert_eq!(ev.status, ConstraintStatus::Unknown);
    }

    #[test]
    fn volume_le_bound_satisfied() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Dimensional, "volume <= 100000 mm3"),
            &[EngineeringFact::new(
                ConstraintQuantity::Volume,
                80000.0,
                "mm3",
                "occt:volume_mm3",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
    }

    #[test]
    fn yield_ge_mpa_satisfied() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Material, "yield >= 200 MPa"),
            &[EngineeringFact::new(
                ConstraintQuantity::YieldStrength,
                503.0,
                "MPa",
                "material:7075",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
    }

    #[test]
    fn multiple_constraints_mixed() {
        let cs = vec![
            constraint("c1", ConstraintType::Dimensional, "volume <= 100000 mm3"),
            constraint("c2", ConstraintType::Manufacturing, "mass < 500g"),
        ];
        let facts = vec![
            EngineeringFact::new(ConstraintQuantity::Volume, 80000.0, "mm3", "occt"),
            EngineeringFact::new(ConstraintQuantity::Mass, 600.0, "g", "measure"),
        ];
        let set = ConstraintEvaluator::evaluate(&cs, &facts);
        assert_eq!(set.overall, ConstraintStatus::Violated);
        assert_eq!(set.evaluations.len(), 2);
    }

    #[test]
    fn conflicting_constraints_one_violated_dominates() {
        let cs = vec![
            constraint("c1", ConstraintType::Dimensional, "volume >= 100000 mm3"),
            constraint("c2", ConstraintType::Dimensional, "volume <= 100000 mm3"),
        ];
        let facts = vec![EngineeringFact::new(
            ConstraintQuantity::Volume,
            120000.0,
            "mm3",
            "occt",
        )];
        let set = ConstraintEvaluator::evaluate(&cs, &facts);
        assert_eq!(set.overall, ConstraintStatus::Violated);
        // First (>=) is satisfied, second (<=) is violated — a genuine conflict.
        assert_eq!(set.evaluations[0].status, ConstraintStatus::Satisfied);
        assert_eq!(set.evaluations[1].status, ConstraintStatus::Violated);
    }

    #[test]
    fn unknown_among_satisfied_keeps_unknown_overall() {
        let cs = vec![
            constraint("c1", ConstraintType::Dimensional, "volume <= 100000 mm3"),
            constraint("c2", ConstraintType::Manufacturing, "mass < 500g"),
        ];
        let facts = vec![EngineeringFact::new(
            ConstraintQuantity::Volume,
            80000.0,
            "mm3",
            "occt",
        )];
        let set = ConstraintEvaluator::evaluate(&cs, &facts);
        assert_eq!(set.overall, ConstraintStatus::Unknown);
        // mass has no fact -> unknown; it does not mask the satisfied volume.
    }

    #[test]
    fn deterministic_repeated_evaluation() {
        let cs = vec![constraint(
            "c1",
            ConstraintType::Dimensional,
            "volume <= 100000 mm3",
        )];
        let facts = vec![EngineeringFact::new(
            ConstraintQuantity::Volume,
            80000.0,
            "mm3",
            "occt",
        )];
        let a = ConstraintEvaluator::evaluate(&cs, &facts);
        let b = ConstraintEvaluator::evaluate(&cs, &facts);
        assert_eq!(a.overall, b.overall);
        assert_eq!(
            a.evaluations[0].status, b.evaluations[0].status,
            "deterministic: same input => same output"
        );
    }

    #[test]
    fn evidence_is_attached_and_readable() {
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Dimensional, "volume <= 100000 mm3"),
            &[EngineeringFact::new(
                ConstraintQuantity::Volume,
                80000.0,
                "mm3",
                "occt:volume_mm3",
            )],
        );
        assert!(!ev.evidence.is_empty());
        assert!(ev.reason.contains("Satisfied"));
        assert!(ev.evidence[0].contains("occt:volume_mm3"));
    }

    #[test]
    fn operator_parsing_two_char_variants() {
        assert_eq!(
            ConstraintBound::from_expression("length <= 100 mm")
                .unwrap()
                .operator,
            ComparisonOperator::Le
        );
        assert_eq!(
            ConstraintBound::from_expression("length >= 50 mm")
                .unwrap()
                .operator,
            ComparisonOperator::Ge
        );
        assert_eq!(
            ConstraintBound::from_expression("length < 100 mm")
                .unwrap()
                .operator,
            ComparisonOperator::Lt
        );
        assert_eq!(
            ConstraintBound::from_expression("length > 50 mm")
                .unwrap()
                .operator,
            ComparisonOperator::Gt
        );
    }

    #[test]
    fn decimal_and_space_separated_units() {
        let b = ConstraintBound::from_expression("load >= 50 N").unwrap();
        assert_eq!(b.quantity, ConstraintQuantity::Load);
        assert_eq!(b.operator, ComparisonOperator::Ge);
        assert!((b.value - 50.0).abs() < 1e-9);
        assert_eq!(b.unit, "N");

        let b2 = ConstraintBound::from_expression("density <= 2700 kg/m3").unwrap();
        assert!((b2.value - 2700.0).abs() < 1e-9);
        assert!(!b2.unit.is_empty());
    }

    #[test]
    fn negative_number_parses() {
        let b = ConstraintBound::from_expression("load >= -50 N").unwrap();
        assert!((b.value - -50.0).abs() < 1e-9);
    }

    #[test]
    fn unparseable_expressions_return_none() {
        assert!(ConstraintBound::from_expression("").is_none());
        assert!(ConstraintBound::from_expression("mass less than five").is_none());
        assert!(ConstraintBound::from_expression("mass <").is_none());
        assert!(ConstraintBound::from_expression("< 500g").is_none()); // no quantity
    }

    // ---- Phase 6: SurfaceArea quantity ----

    #[test]
    fn surface_area_parses_with_canonical_unit() {
        let b = ConstraintBound::from_expression("surface_area <= 1000 mm2").unwrap();
        assert_eq!(b.quantity, ConstraintQuantity::SurfaceArea);
        assert_eq!(b.operator, ComparisonOperator::Le);
        assert!((b.value - 1000.0).abs() < 1e-9);
        assert_eq!(b.unit, "mm2");
        // "surface" alias also resolves.
        let alias = ConstraintBound::from_expression("surface < 500 mm2").unwrap();
        assert_eq!(alias.quantity, ConstraintQuantity::SurfaceArea);
    }

    #[test]
    fn surface_area_normalizes_to_mm2() {
        let q = ConstraintQuantity::SurfaceArea;
        assert_eq!(q.canonical_unit(), Some("mm2"));
        assert_eq!(q.normalize_to_canonical(1.0, "mm2"), Some(1.0));
        assert_eq!(q.normalize_to_canonical(1.0, "cm2"), Some(100.0));
        assert_eq!(q.normalize_to_canonical(1.0, "m2"), Some(1e6));
        // Incompatible units fail closed.
        assert_eq!(q.normalize_to_canonical(1.0, "mm"), None);
        assert_eq!(q.normalize_to_canonical(1.0, "N"), None);
    }

    #[test]
    fn surface_area_satisfied_and_violated() {
        // 600 mm² fact vs `surface_area <= 1000 mm2` → SATISFIED.
        let ok = ConstraintEvaluator::evaluate_constraint(
            &constraint(
                "c1",
                ConstraintType::Dimensional,
                "surface_area <= 1000 mm2",
            ),
            &[EngineeringFact::new(
                ConstraintQuantity::SurfaceArea,
                600.0,
                "mm2",
                "occt:area_mm2",
            )],
        );
        assert_eq!(ok.status, ConstraintStatus::Satisfied);

        // 2000 mm² fact vs `surface_area <= 1000 mm2` → VIOLATED.
        let bad = ConstraintEvaluator::evaluate_constraint(
            &constraint(
                "c2",
                ConstraintType::Dimensional,
                "surface_area <= 1000 mm2",
            ),
            &[EngineeringFact::new(
                ConstraintQuantity::SurfaceArea,
                2000.0,
                "mm2",
                "occt:area_mm2",
            )],
        );
        assert_eq!(bad.status, ConstraintStatus::Violated);
    }

    #[test]
    fn surface_area_cross_unit_comparison_normalizes() {
        // Fact in cm² (0.06 m² = 600 cm² = 60000 mm²) vs bound 1000 mm² → VIOLATED.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint(
                "c1",
                ConstraintType::Dimensional,
                "surface_area <= 1000 mm2",
            ),
            &[EngineeringFact::new(
                ConstraintQuantity::SurfaceArea,
                600.0,
                "cm2",
                "occt",
            )],
        );
        // 600 cm² = 60000 mm²; 60000 <= 1000 is false → VIOLATED.
        assert_eq!(ev.status, ConstraintStatus::Violated);
    }

    #[test]
    fn surface_area_missing_fact_and_incompatible_unit_are_unknown() {
        // Missing fact → UNKNOWN (never coerced).
        let missing = ConstraintEvaluator::evaluate_constraint(
            &constraint(
                "c1",
                ConstraintType::Dimensional,
                "surface_area <= 1000 mm2",
            ),
            &[],
        );
        assert_eq!(missing.status, ConstraintStatus::Unknown);

        // Fact in an incompatible unit → UNKNOWN (fail-closed).
        let incompatible = ConstraintEvaluator::evaluate_constraint(
            &constraint(
                "c2",
                ConstraintType::Dimensional,
                "surface_area <= 1000 mm2",
            ),
            &[EngineeringFact::new(
                ConstraintQuantity::SurfaceArea,
                5.0,
                "N",
                "bogus",
            )],
        );
        assert_eq!(incompatible.status, ConstraintStatus::Unknown);
    }

    #[test]
    fn surface_area_evaluation_is_deterministic() {
        let c = constraint(
            "c1",
            ConstraintType::Dimensional,
            "surface_area <= 1000 mm2",
        );
        let facts = [EngineeringFact::new(
            ConstraintQuantity::SurfaceArea,
            600.0,
            "mm2",
            "occt",
        )];
        let a = ConstraintEvaluator::evaluate_constraint(&c, &facts);
        let b = ConstraintEvaluator::evaluate_constraint(&c, &facts);
        assert_eq!(a.status, b.status);
        assert_eq!(a.status, ConstraintStatus::Satisfied);
    }

    #[test]
    fn evaluate_triples_bridges_gate_constraint_shape() {
        let triples = vec![
            (
                "c1".to_string(),
                "manufacturing".to_string(),
                "mass < 500g".to_string(),
            ),
            (
                "c2".to_string(),
                "dimensional".to_string(),
                "volume <= 100000 mm3".to_string(),
            ),
        ];
        let facts = vec![
            EngineeringFact::new(ConstraintQuantity::Mass, 600.0, "g", "measure"),
            EngineeringFact::new(ConstraintQuantity::Volume, 80000.0, "mm3", "occt"),
        ];
        let set = ConstraintEvaluator::evaluate_triples(&triples, &facts);
        // mass 600 < 500 -> VIOLATED dominates.
        assert_eq!(set.overall, ConstraintStatus::Violated);
        assert_eq!(set.evaluations.len(), 2);
    }

    #[test]
    fn ctype_string_mapping_is_case_insensitive() {
        assert!(matches!(
            ConstraintType::from_str("MANUFACTURING"),
            ConstraintType::Manufacturing
        ));
        assert!(matches!(
            ConstraintType::from_str("Material"),
            ConstraintType::Material
        ));
    }

    // ---- Phase 3 release-correction regression tests: canonical unit ----

    #[test]
    fn mass_fact_in_kg_is_normalized_against_gram_bound() {
        // A mass fact expressed in kg is normalized to the canonical unit (g)
        // before comparison, so `mass < 500g` against a 16.2 g part (0.0162 kg)
        // is correctly SATISFIED.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 500g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                0.0162,
                "kg",
                "derived",
            )],
        );
        // 0.0162 kg = 16.2 g < 500 g → satisfied (was SATISFIED even pre-fix by
        // coincidence: 0.0162 < 500 is true). This locks in the canonical path.
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
    }

    #[test]
    fn mass_tight_gram_bound_is_violated_not_false_satisfied() {
        // THE ORIGINAL BUG: `mass < 5g` against 16.2 g (0.0162 kg) must be
        // VIOLATED, never SATISFIED. Pre-fix the evaluator compared raw numbers
        // (0.0162 < 5 = true) and wrongly returned SATISFIED.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 5g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                0.0162,
                "kg",
                "derived",
            )],
        );
        // 0.0162 kg = 16.2 g, and 16.2 < 5 is false → VIOLATED.
        assert_eq!(ev.status, ConstraintStatus::Violated);
    }

    #[test]
    fn mass_canonical_gram_fact_matches_gram_bound() {
        // A fact already in the canonical unit (g) compares directly to a g bound.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass <= 20g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                16.2,
                "g",
                "derived",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
    }

    #[test]
    fn incompatible_unit_is_unknown_not_false_satisfied() {
        // A fact in an incompatible unit (e.g. `forces`/`N`) for a quantity whose
        // canonical unit is mass must be UNKNOWN — never coerced into SATISFIED.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Manufacturing, "mass < 500g"),
            &[EngineeringFact::new(
                ConstraintQuantity::Mass,
                5.0,
                "N",
                "bogus",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Unknown);
    }

    #[test]
    fn unitless_load_is_unknown_not_satisfied() {
        // A quantity with no measurable unit system (Load) cannot be compared,
        // so a fact in a bare unit still resolves UNKNOWN rather than SATISFIED.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Load, "load < 100"),
            &[EngineeringFact::new(
                ConstraintQuantity::Load,
                50.0,
                "",
                "estimate",
            )],
        );
        assert_eq!(ev.status, ConstraintStatus::Unknown);
    }

    #[test]
    fn cross_unit_volume_normalizes_cm3_to_mm3() {
        // Volume bound in cm³ is normalized to canonical mm³ before comparison.
        let ev = ConstraintEvaluator::evaluate_constraint(
            &constraint("c1", ConstraintType::Dimensional, "volume <= 100 cm3"),
            &[EngineeringFact::new(
                ConstraintQuantity::Volume,
                80000.0,
                "mm3",
                "occt",
            )],
        );
        // 100 cm³ = 100_000 mm³; 80_000 <= 100_000 → satisfied.
        assert_eq!(ev.status, ConstraintStatus::Satisfied);
    }
}
