//! Socratic Gatekeeper — a deterministic engineering gate (pure, no network).
//!
//! [`evaluate`] checks an engineering proposal against the goal text and the
//! proposal's requirements/constraints, then returns one of:
//!
//! * [`GateDecision::Reject`] — sanity failure (empty goal, negative/zero/non-
//!   finite dimensions, NaN constraints, unknown constraint types).
//! * [`GateDecision::RequiresClarification`] — a missing parameter is asked for
//!   ONE at a time (Socratic): the first missing dimension, or the material
//!   when a material constraint names none.
//! * [`GateDecision::RequiresEngineeringAnalysis`] — a load constraint carries
//!   no value, so a deterministic analysis must supply it.
//! * [`GateDecision::RequiresHumanApproval`] — manufacturing/cost constraints
//!   pass the checks but a human must confirm before execution.
//! * [`GateDecision::Accept`] — plain dimensional proposals that check out.
//!
//! [`GateResult::evidence`] carries computed facts (volume estimate from three
//! dimensions, material density/yield lookups, yield comparisons) — real
//! arithmetic from the embedded material catalog, never fabricated claims.

use serde::{Deserialize, Serialize};

use crate::constraint::{
    ConstraintEvaluator, ConstraintQuantity, ConstraintStatus, EngineeringFact, EvaluationSet,
};
use crate::geometry::ShapeHandle;

/// A named engineering proposal with requirements and constraints.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GateProposal {
    pub name: String,
    pub requirements: Vec<GateRequirement>,
    pub constraints: Vec<GateConstraint>,
}

/// One requirement. `value`/`unit` are optional; a dimensional proposal is
/// complete only when three positive finite numeric values are present.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GateRequirement {
    pub description: String,
    pub value: Option<f64>,
    pub unit: Option<String>,
}

/// One constraint. `constraint_type` is one of `"dimensional"`, `"material"`,
/// `"load"`, `"manufacturing"`, `"cost"`, `"sustainability"`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GateConstraint {
    #[serde(rename = "type")]
    pub constraint_type: String,
    pub expression: String,
}

/// The gate's verdict.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum GateDecision {
    Accept,
    RequiresClarification,
    RequiresEngineeringAnalysis,
    RequiresHumanApproval,
    Reject,
}

/// The full gate result: verdict, at most one Socratic question, the missing
/// parameters, computed evidence, and a human-readable reason.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GateResult {
    pub decision: GateDecision,
    pub questions: Vec<String>,
    pub missing_parameters: Vec<String>,
    pub evidence: Vec<String>,
    pub reason: String,
}

/// A known material with real density and yield-strength facts.
#[derive(Debug, PartialEq)]
struct MaterialFacts {
    name: &'static str,
    aliases: &'static [&'static str],
    density_kg_m3: f64,
    yield_mpa: f64,
}

/// Embedded catalog of common engineering materials. Order matters: the first
/// matching alias wins, so specific alloys precede their generic families.
const MATERIALS: &[MaterialFacts] = &[
    MaterialFacts {
        name: "6061-T6 aluminum",
        aliases: &["6061-t6", "6061", "aluminum", "aluminium", "al 6061"],
        density_kg_m3: 2700.0,
        yield_mpa: 276.0,
    },
    MaterialFacts {
        name: "7075-T6 aluminum",
        aliases: &["7075-t6", "7075"],
        density_kg_m3: 2810.0,
        yield_mpa: 503.0,
    },
    MaterialFacts {
        name: "A36 steel",
        aliases: &["a36", "a-36", "structural steel"],
        density_kg_m3: 7850.0,
        yield_mpa: 250.0,
    },
    MaterialFacts {
        name: "304 stainless steel",
        aliases: &["304", "stainless", "304ss"],
        density_kg_m3: 8000.0,
        yield_mpa: 215.0,
    },
    MaterialFacts {
        name: "Ti-6Al-4V titanium",
        aliases: &["ti-6al-4v", "ti6al4v", "titanium"],
        density_kg_m3: 4430.0,
        yield_mpa: 880.0,
    },
    MaterialFacts {
        name: "C110 copper",
        aliases: &["c110", "copper"],
        density_kg_m3: 8960.0,
        yield_mpa: 70.0,
    },
    MaterialFacts {
        name: "C360 brass",
        aliases: &["c360", "brass"],
        density_kg_m3: 8500.0,
        yield_mpa: 125.0,
    },
    MaterialFacts {
        name: "ABS",
        aliases: &["abs"],
        density_kg_m3: 1040.0,
        yield_mpa: 40.0,
    },
    MaterialFacts {
        name: "PLA",
        aliases: &["pla"],
        density_kg_m3: 1240.0,
        yield_mpa: 60.0,
    },
    MaterialFacts {
        name: "Nylon PA6",
        aliases: &["nylon", "pa6", "polyamide"],
        density_kg_m3: 1150.0,
        yield_mpa: 80.0,
    },
];

/// Constraint-type taxonomy (mirrors the EIM constraint types).
fn is_known_constraint_type(value: &str) -> bool {
    matches!(
        value,
        "dimensional" | "material" | "load" | "manufacturing" | "cost" | "sustainability"
    )
}

/// True when the text contains a literal NaN/Infinity token (a sanity failure).
fn contains_non_finite_token(text: &str) -> bool {
    text.to_lowercase()
        .split(|c: char| !c.is_ascii_alphanumeric())
        .any(|token| matches!(token, "nan" | "inf" | "infinity" | "+inf" | "-inf"))
}

/// Extract numeric values (positive and negative) from a text expression.
fn extract_numbers(text: &str) -> Vec<f64> {
    let mut out = Vec::new();
    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    let mut i = 0;
    while i < n {
        let c = chars[i];
        let starts_digit =
            c.is_ascii_digit() || (c == '.' && i + 1 < n && chars[i + 1].is_ascii_digit());
        let starts_sign = (c == '-' || c == '+') && i + 1 < n && chars[i + 1].is_ascii_digit();
        if starts_digit || starts_sign {
            let start = i;
            i += 1;
            while i < n
                && (chars[i].is_ascii_digit()
                    || chars[i] == '.'
                    || chars[i] == 'e'
                    || chars[i] == 'E'
                    || ((chars[i] == '+' || chars[i] == '-')
                        && chars[i - 1].is_ascii_digit()
                        && (chars[i - 1] == 'e' || chars[i - 1] == 'E'))
                    || ((chars[i] == '+' || chars[i] == '-') && i > start && chars[i - 1] == 'e'))
            {
                i += 1;
            }
            let slice = &text[byte_index(&chars, start)..byte_index(&chars, i)];
            if let Ok(value) = slice.parse::<f64>() {
                out.push(value);
            }
        } else {
            i += 1;
        }
    }
    out
}

fn byte_index(chars: &[char], index: usize) -> usize {
    chars[..index].iter().map(|c| c.len_utf8()).sum()
}

/// Look up a known material by matching aliases inside the expression text.
fn find_material(text: &str) -> Option<&'static MaterialFacts> {
    let lower = text.to_lowercase();
    MATERIALS
        .iter()
        .find(|material| material.aliases.iter().any(|alias| lower.contains(alias)))
}

/// Derive `EngineeringFact`s for a material's known properties from the embedded
/// catalog. Returns `Density` and `YieldStrength` facts when `name` resolves to a
/// known material; empty if it does not (the caller decides whether to report
/// `UNKNOWN`).
pub fn facts_from_material(name: &str) -> Vec<EngineeringFact> {
    let Some(material) = find_material(name) else {
        return Vec::new();
    };
    vec![
        EngineeringFact::new(
            ConstraintQuantity::Density,
            material.density_kg_m3,
            "kg/m3",
            &format!("material:{}", material.name),
        ),
        EngineeringFact::new(
            ConstraintQuantity::YieldStrength,
            material.yield_mpa,
            "MPa",
            &format!("material:{}", material.name),
        ),
    ]
}

/// A box's axis-aligned bounding-box dimensions `[xmin,ymin,zmin,xmax,ymax,zmax]`
/// mapped to `Length`(dx), `Width`(dy), `Height`(dz).
fn bbox_dimensions(bbox: &[f64; 6]) -> (f64, f64, f64) {
    (bbox[3] - bbox[0], bbox[4] - bbox[1], bbox[5] - bbox[2])
}

/// Derive a `Diameter` when the bounding-box footprint is circular (a cylinder
/// standing on its circular base: dx ≈ dy). Returns `None` for a rectangular
/// footprint (a box), so a diameter constraint on a box correctly reports
/// `UNKNOWN` rather than a fabricated diameter.
fn circular_diameter(bbox: &[f64; 6]) -> Option<f64> {
    let (dx, dy, _dz) = bbox_dimensions(bbox);
    let extent = dx.max(dy);
    if extent > 0.0 && (dx - dy).abs() <= 0.01 * extent {
        Some(extent)
    } else {
        None
    }
}

/// Derive engineering facts from a real OCCT shape (`ShapeHandle`) plus an
/// optional material name. This is the Phase 3 fact feed: it converts values the
/// kernel already measured (volume, bounding box) and the embedded material
/// catalog into the [`EngineeringFact`]s the deterministic constraint evaluator
/// consumes. No new measurement is performed and no material source is invented.
///
/// Produces, when present:
/// * `Volume` (mm³) from `shape.volume_mm3`
/// * `SurfaceArea` (mm²) from `shape.area_mm2`
/// * `Length`/`Width`/`Height` (mm) from the axis-aligned bounding box
/// * `Diameter` (mm) only for a circular (cylinder) footprint
/// * `Density` (kg/m³) and `YieldStrength` (MPa) from the material catalog
/// * `Mass` (g) derived as `Density × Volume` (kg/m³ × mm³, then × 1e-6 → g) —
///   grams is the evaluator's canonical Mass unit, matching the `mass < 500g`
///   constraint grammar.
pub fn facts_from_shape(shape: &ShapeHandle, material: Option<&str>) -> Vec<EngineeringFact> {
    let mut facts = Vec::new();

    facts.push(EngineeringFact::new(
        ConstraintQuantity::Volume,
        shape.volume_mm3,
        "mm3",
        "occt:volume_mm3",
    ));

    facts.push(EngineeringFact::new(
        ConstraintQuantity::SurfaceArea,
        shape.area_mm2,
        "mm2",
        "occt:area_mm2",
    ));

    let (dx, dy, dz) = bbox_dimensions(&shape.bounding_box_mm);
    facts.push(EngineeringFact::new(
        ConstraintQuantity::Length,
        dx,
        "mm",
        "occt:bbox.dx",
    ));
    facts.push(EngineeringFact::new(
        ConstraintQuantity::Width,
        dy,
        "mm",
        "occt:bbox.dy",
    ));
    facts.push(EngineeringFact::new(
        ConstraintQuantity::Height,
        dz,
        "mm",
        "occt:bbox.dz",
    ));

    if let Some(diameter) = circular_diameter(&shape.bounding_box_mm) {
        facts.push(EngineeringFact::new(
            ConstraintQuantity::Diameter,
            diameter,
            "mm",
            "occt:bbox.circular_extent",
        ));
    }

    if let Some(name) = material {
        facts.extend(facts_from_material(name));
        // Derived mass in canonical grams: density (kg/m³) × volume (mm³) → g.
        // 1 kg/m³ × 1 mm³ = 1e-9 kg = 1e-6 g, so the factor is 1e-6.
        if let Some(mat) = find_material(name) {
            let mass_g = mat.density_kg_m3 * shape.volume_mm3 * 1e-6;
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Mass,
                mass_g,
                "g",
                &format!("derived:material.{}", mat.name),
            ));
        }
    }

    facts
}

/// Evaluate the engineering gate for `goal` and `proposal`. Pure and
/// deterministic — no network, no state.
pub fn evaluate(goal: &str, proposal: &GateProposal) -> GateResult {
    let mut evidence: Vec<String> = Vec::new();

    // --- Sanity checks: fail closed (Reject) -------------------------------
    if goal.trim().is_empty() {
        return reject(
            "the goal is empty; describe the engineering objective",
            evidence,
        );
    }

    for constraint in &proposal.constraints {
        if !is_known_constraint_type(&constraint.constraint_type) {
            return reject(
                format!(
                    "unknown constraint type {:?} (expected dimensional, material, load, manufacturing, cost, or sustainability)",
                    constraint.constraint_type
                ),
                evidence,
            );
        }
        if contains_non_finite_token(&constraint.expression) {
            return reject(
                format!(
                    "constraint {:?} contains a NaN/Infinity literal",
                    constraint.expression
                ),
                evidence,
            );
        }
        for number in extract_numbers(&constraint.expression) {
            if !number.is_finite() {
                return reject(
                    format!(
                        "constraint {:?} contains a non-finite number",
                        constraint.expression
                    ),
                    evidence,
                );
            }
        }
    }

    for requirement in &proposal.requirements {
        if let Some(value) = requirement.value {
            if !value.is_finite() {
                return reject(
                    format!(
                        "requirement {:?} has a non-finite value",
                        requirement.description
                    ),
                    evidence,
                );
            }
            if value <= 0.0 {
                return reject(
                    format!(
                        "requirement {:?} has a non-positive value {value}",
                        requirement.description
                    ),
                    evidence,
                );
            }
        }
    }

    // Negative/zero dimensions are rejected only for dimensional expressions.
    let dimensional_constraints: Vec<&GateConstraint> = proposal
        .constraints
        .iter()
        .filter(|c| c.constraint_type == "dimensional")
        .collect();
    for constraint in &dimensional_constraints {
        for number in extract_numbers(&constraint.expression) {
            if number <= 0.0 {
                return reject(
                    format!(
                        "dimensional constraint {:?} contains a non-positive dimension ({number})",
                        constraint.expression
                    ),
                    evidence,
                );
            }
        }
    }

    // --- Dimensional completeness (3 positive finite numeric values) -------
    let mut dim_values: Vec<f64> = Vec::new();
    for requirement in &proposal.requirements {
        if let Some(value) = requirement.value {
            if value.is_finite() && value > 0.0 {
                dim_values.push(value);
            }
        }
    }
    for constraint in &dimensional_constraints {
        for number in extract_numbers(&constraint.expression) {
            if number.is_finite() && number > 0.0 {
                dim_values.push(number);
            }
        }
    }

    if dim_values.len() >= 3 {
        let volume = dim_values[0] * dim_values[1] * dim_values[2];
        evidence.push(format!(
            "volume estimate from first 3 dimensions: {} × {} × {} = {:.1} mm³",
            trim_number(dim_values[0]),
            trim_number(dim_values[1]),
            trim_number(dim_values[2]),
            volume
        ));
    }

    // A proposal with any dimensional signal must resolve 3 positive dims.
    let has_dimensional_signal = !dimensional_constraints.is_empty()
        || proposal.requirements.iter().any(|r| r.value.is_some());
    if has_dimensional_signal && dim_values.len() < 3 {
        let missing_index = dim_values.len() + 1;
        return GateResult {
            decision: GateDecision::RequiresClarification,
            questions: vec![format!(
                "What is the missing dimension (parameter {missing_index})? Provide a positive length in mm."
            )],
            missing_parameters: vec![format!("dimension_{missing_index}")],
            evidence,
            reason: "dimensional proposal is under-specified: need 3 positive finite dimensions"
                .to_string(),
        };
    }

    // --- Material constraints: must name a known material ------------------
    let material_constraints: Vec<&GateConstraint> = proposal
        .constraints
        .iter()
        .filter(|c| c.constraint_type == "material")
        .collect();
    if !material_constraints.is_empty() {
        let named = material_constraints
            .iter()
            .find_map(|c| find_material(&c.expression))
            .or_else(|| {
                proposal
                    .requirements
                    .iter()
                    .find_map(|r| find_material(&r.description))
            });
        match named {
            Some(material) => {
                evidence.push(format!(
                    "density of {} = {} kg/m³",
                    material.name, material.density_kg_m3
                ));
                evidence.push(format!(
                    "yield strength of {} = {} MPa",
                    material.name, material.yield_mpa
                ));
                for constraint in &material_constraints {
                    if constraint.expression.to_lowercase().contains("yield") {
                        if let Some(required) = extract_numbers(&constraint.expression)
                            .into_iter()
                            .find(|n| *n > 0.0)
                        {
                            let passes = material.yield_mpa >= required;
                            evidence.push(format!(
                                "yield {} MPa {} required {} MPa {}",
                                trim_number(material.yield_mpa),
                                if passes { ">=" } else { "<" },
                                trim_number(required),
                                if passes { "✓" } else { "✗" }
                            ));
                        }
                    }
                }
            }
            None => {
                return GateResult {
                    decision: GateDecision::RequiresClarification,
                    questions: vec![
                        "Which material should this part be made from? (e.g. 6061-T6 aluminum, A36 steel, 304 stainless steel, Ti-6Al-4V titanium, ABS, PLA, Nylon PA6)".to_string(),
                    ],
                    missing_parameters: vec!["material".to_string()],
                    evidence,
                    reason: "a material constraint is present but no known material is named"
                        .to_string(),
                };
            }
        }
    }

    // --- Load constraints: a load with no value needs analysis -------------
    let load_constraints: Vec<&GateConstraint> = proposal
        .constraints
        .iter()
        .filter(|c| c.constraint_type == "load")
        .collect();
    if let Some(load) = load_constraints.iter().find(|c| {
        extract_numbers(&c.expression)
            .iter()
            .all(|n| !n.is_finite() || *n == 0.0)
            || extract_numbers(&c.expression).is_empty()
    }) {
        return GateResult {
            decision: GateDecision::RequiresEngineeringAnalysis,
            questions: vec![format!(
                "What load must the part carry? (constraint {:?} has no value)",
                load.expression
            )],
            missing_parameters: vec!["load_value".to_string()],
            evidence,
            reason:
                "a load constraint has no value; deterministic engineering analysis is required"
                    .to_string(),
        };
    }

    // --- Manufacturing / cost constraints need human confirmation ----------
    let needs_human = proposal
        .constraints
        .iter()
        .any(|c| c.constraint_type == "manufacturing" || c.constraint_type == "cost");
    if needs_human {
        return GateResult {
            decision: GateDecision::RequiresHumanApproval,
            questions: vec![
                "Do you confirm the manufacturing/cost constraints before execution?".to_string(),
            ],
            missing_parameters: Vec::new(),
            evidence,
            reason: "manufacturing/cost constraints pass the checks but require human confirmation before execution"
                .to_string(),
        };
    }

    GateResult {
        decision: GateDecision::Accept,
        questions: Vec::new(),
        missing_parameters: Vec::new(),
        evidence,
        reason: "all gate checks passed".to_string(),
    }
}

fn reject(reason: impl Into<String>, evidence: Vec<String>) -> GateResult {
    GateResult {
        decision: GateDecision::Reject,
        questions: Vec::new(),
        missing_parameters: Vec::new(),
        evidence,
        reason: reason.into(),
    }
}

/// The result of the deterministic Socratic gate augmented by the typed
/// constraint evaluator. This is returned by [`evaluate_constrained`] and
/// carries BOTH the legacy heuristic gate verdict and the typed
/// `SATISFIED`/`VIOLATED`/`UNKNOWN` evaluation of the proposal's constraints.
///
/// It is deliberately additive: the base [`GateResult`] is produced exactly as
/// by [`evaluate`]; the typed evaluation is folded in alongside it rather than
/// replacing the gate's own decision-making.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConstrainedGateResult {
    pub gate: GateResult,
    pub constraints: EvaluationSet,
    pub overall_status: ConstraintStatus,
}

/// Evaluate a proposal with the deterministic Socratic gate AND the typed
/// constraint evaluator. The typed evaluator parses each of the proposal's
/// string-expression constraints and evaluates them against the supplied
/// engineering facts, so the decision is supported by deterministic,
/// evidence-bearing typed statuses — not only text heuristics.
pub fn evaluate_constrained(
    goal: &str,
    proposal: &GateProposal,
    facts: &[EngineeringFact],
) -> ConstrainedGateResult {
    let gate = evaluate(goal, proposal);
    let triples: Vec<(String, String, String)> = proposal
        .constraints
        .iter()
        .map(|c| {
            (
                String::new(),
                c.constraint_type.clone(),
                c.expression.clone(),
            )
        })
        .collect();
    let constraints = ConstraintEvaluator::evaluate_triples(&triples, facts);
    let overall_status = constraints.overall;
    ConstrainedGateResult {
        gate,
        constraints,
        overall_status,
    }
}

fn trim_number(value: f64) -> String {
    if value.fract() == 0.0 {
        format!("{}", value as i64)
    } else {
        format!("{value}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn proposal(
        requirements: Vec<GateRequirement>,
        constraints: Vec<GateConstraint>,
    ) -> GateProposal {
        GateProposal {
            name: "Test Part".to_string(),
            requirements,
            constraints,
        }
    }

    fn req(description: &str, value: Option<f64>, unit: Option<&str>) -> GateRequirement {
        GateRequirement {
            description: description.to_string(),
            value,
            unit: unit.map(str::to_string),
        }
    }

    fn con(constraint_type: &str, expression: &str) -> GateConstraint {
        GateConstraint {
            constraint_type: constraint_type.to_string(),
            expression: expression.to_string(),
        }
    }

    // --- Accept -------------------------------------------------------------

    #[test]
    fn plain_dimensional_proposal_is_accepted_with_volume_evidence() {
        let result = evaluate(
            "design a bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), Some("mm")),
                    req("width", Some(50.0), Some("mm")),
                    req("height", Some(20.0), Some("mm")),
                ],
                vec![],
            ),
        );
        assert_eq!(result.decision, GateDecision::Accept);
        assert!(result.missing_parameters.is_empty());
        assert!(result.questions.is_empty());
        assert!(
            result
                .evidence
                .iter()
                .any(|e| e.contains("volume estimate") && e.contains("100000.0 mm³")),
            "evidence: {:?}",
            result.evidence
        );
    }

    // --- RequiresClarification ----------------------------------------------

    #[test]
    fn missing_dimension_asks_only_the_first_missing_parameter() {
        // Two of three dimensions present → the gate asks for parameter 3 only.
        let result = evaluate(
            "make a box",
            &proposal(
                vec![
                    req("length", Some(100.0), Some("mm")),
                    req("width", Some(50.0), Some("mm")),
                ],
                vec![],
            ),
        );
        assert_eq!(result.decision, GateDecision::RequiresClarification);
        assert_eq!(result.missing_parameters, vec!["dimension_3"]);
        // Socratic: exactly ONE question.
        assert_eq!(result.questions.len(), 1);
        assert!(result.questions[0].contains("missing dimension"));
    }

    #[test]
    fn material_constraint_without_a_known_material_asks_for_the_material() {
        let result = evaluate(
            "bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![con("material", "yield_strength >= 200MPa")],
            ),
        );
        assert_eq!(result.decision, GateDecision::RequiresClarification);
        assert_eq!(result.missing_parameters, vec!["material"]);
        assert_eq!(result.questions.len(), 1);
        assert!(result.questions[0].to_lowercase().contains("material"));
    }

    // --- RequiresEngineeringAnalysis -----------------------------------------

    #[test]
    fn load_constraint_without_a_value_requires_analysis() {
        let result = evaluate(
            "support a load",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![con("load", "F must be supported at the tip")],
            ),
        );
        assert_eq!(result.decision, GateDecision::RequiresEngineeringAnalysis);
        assert_eq!(result.missing_parameters, vec!["load_value"]);
        assert_eq!(result.questions.len(), 1);
    }

    #[test]
    fn load_constraint_with_a_value_does_not_require_analysis() {
        let result = evaluate(
            "support a load",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![con("load", "F >= 500N")],
            ),
        );
        assert_eq!(result.decision, GateDecision::Accept);
    }

    // --- RequiresHumanApproval -----------------------------------------------

    #[test]
    fn manufacturing_constraint_requires_human_approval() {
        let result = evaluate(
            "make a bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![con("manufacturing", "min_feature_size >= 1.0mm")],
            ),
        );
        assert_eq!(result.decision, GateDecision::RequiresHumanApproval);
        assert_eq!(result.questions.len(), 1);
    }

    #[test]
    fn cost_constraint_requires_human_approval() {
        let result = evaluate(
            "make a bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![con("cost", "unit_cost <= 5.0 USD")],
            ),
        );
        assert_eq!(result.decision, GateDecision::RequiresHumanApproval);
    }

    // --- Reject --------------------------------------------------------------

    #[test]
    fn empty_goal_is_rejected() {
        let result = evaluate(
            "   ",
            &proposal(vec![req("length", Some(10.0), None)], vec![]),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("goal is empty"));
    }

    #[test]
    fn nan_constraint_is_rejected() {
        let result = evaluate(
            "bracket",
            &proposal(vec![], vec![con("material", "yield_strength >= NaN")]),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("NaN"));
    }

    #[test]
    fn negative_dimension_is_rejected() {
        let result = evaluate(
            "bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(-50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![],
            ),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("non-positive"));
    }

    #[test]
    fn zero_dimension_in_dimensional_constraint_is_rejected() {
        let result = evaluate(
            "bracket",
            &proposal(
                vec![],
                vec![con(
                    "dimensional",
                    "length >= 0mm and width >= 10mm and height >= 10mm",
                )],
            ),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("non-positive dimension"));
    }

    #[test]
    fn non_finite_requirement_value_is_rejected() {
        let result = evaluate(
            "bracket",
            &proposal(vec![req("length", Some(f64::INFINITY), None)], vec![]),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("non-finite"));
    }

    #[test]
    fn unknown_constraint_type_is_rejected() {
        let result = evaluate(
            "bracket",
            &proposal(vec![], vec![con("quantum", "spin >= 0.5")]),
        );
        assert_eq!(result.decision, GateDecision::Reject);
        assert!(result.reason.contains("unknown constraint type"));
    }

    // --- Evidence: real arithmetic --------------------------------------------

    #[test]
    fn material_evidence_reports_density_and_yield_comparison() {
        let result = evaluate(
            "bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![
                    con("material", "material = 6061-T6"),
                    con("material", "yield_strength >= 200MPa"),
                ],
            ),
        );
        assert_eq!(result.decision, GateDecision::Accept);
        assert!(
            result
                .evidence
                .iter()
                .any(|e| e.contains("6061-T6") && e.contains("2700 kg/m³")),
            "evidence: {:?}",
            result.evidence
        );
        assert!(
            result
                .evidence
                .iter()
                .any(|e| e.contains("276 MPa") && e.contains("200 MPa") && e.contains("✓")),
            "evidence: {:?}",
            result.evidence
        );
    }

    #[test]
    fn material_yield_failure_is_reported_in_evidence() {
        let result = evaluate(
            "bracket",
            &proposal(
                vec![
                    req("length", Some(100.0), None),
                    req("width", Some(50.0), None),
                    req("height", Some(20.0), None),
                ],
                vec![
                    con("material", "material = ABS"),
                    con("material", "yield_strength >= 300MPa"),
                ],
            ),
        );
        assert!(
            result
                .evidence
                .iter()
                .any(|e| e.contains("40 MPa") && e.contains("300 MPa") && e.contains("✗")),
            "evidence: {:?}",
            result.evidence
        );
    }

    #[test]
    fn generic_material_names_resolve_to_a_catalog_entry() {
        assert_eq!(
            find_material("aluminum").map(|m| m.name),
            Some("6061-T6 aluminum")
        );
        assert_eq!(
            find_material("titanium").map(|m| m.name),
            Some("Ti-6Al-4V titanium")
        );
        assert_eq!(find_material("abs").map(|m| m.name), Some("ABS"));
        assert!(find_material("bogus-metal-xyz").is_none());
    }

    #[test]
    fn number_extraction_handles_units_and_negatives() {
        assert_eq!(extract_numbers("yield >= 200MPa"), vec![200.0]);
        assert_eq!(extract_numbers("100x50x20mm"), vec![100.0, 50.0, 20.0]);
        assert_eq!(extract_numbers("F >= -50N"), vec![-50.0]);
        assert_eq!(extract_numbers("no numbers here"), Vec::<f64>::new());
    }

    // --- evaluate_constrained (typed evaluator folded into the gate) --------

    #[test]
    fn evaluate_constrained_returns_gate_and_typed_set() {
        let p = proposal(
            vec![req("length", Some(100.0), Some("mm"))],
            vec![con("manufacturing", "mass < 500g")],
        );
        let facts = vec![crate::constraint::EngineeringFact::new(
            crate::constraint::ConstraintQuantity::Mass,
            400.0,
            "g",
            "measure",
        )];
        let r = evaluate_constrained("make a part", &p, &facts);
        // The heuristic gate still returns a decision.
        assert_eq!(r.gate.decision, GateDecision::RequiresClarification);
        // The typed evaluator ran alongside and reports Satisfied.
        assert_eq!(r.overall_status, ConstraintStatus::Satisfied);
        assert!(!r.constraints.evaluations.is_empty());
    }

    #[test]
    fn evaluate_constrained_detects_a_violated_constraint() {
        let p = proposal(vec![], vec![con("manufacturing", "mass < 500g")]);
        let facts = vec![crate::constraint::EngineeringFact::new(
            crate::constraint::ConstraintQuantity::Mass,
            700.0,
            "g",
            "measure",
        )];
        let r = evaluate_constrained("part", &p, &facts);
        assert_eq!(r.overall_status, ConstraintStatus::Violated);
        assert!(r
            .constraints
            .evaluations
            .iter()
            .any(|e| e.status == ConstraintStatus::Violated));
    }

    #[test]
    fn evaluate_constrained_missing_fact_is_unknown_not_satisfied() {
        let p = proposal(vec![], vec![con("manufacturing", "mass < 500g")]);
        // No mass fact → UNKNOWN, never coerced to Satisfied.
        let r = evaluate_constrained("part", &p, &[]);
        assert_eq!(r.overall_status, ConstraintStatus::Unknown);
        assert!(r
            .constraints
            .evaluations
            .iter()
            .any(|e| e.status == ConstraintStatus::Unknown));
    }

    // --- Phase 3: facts_from_material / facts_from_shape -------------------

    use crate::geometry::{MeshData, ShapeHandle};

    fn shape(volume_mm3: f64, bbox: [f64; 6]) -> ShapeHandle {
        ShapeHandle {
            volume_mm3,
            area_mm2: 0.0,
            center_mm: [0.0, 0.0, 0.0],
            bounding_box_mm: bbox,
            is_valid: true,
            is_watertight: true,
            face_count: 0,
            edge_count: 0,
            faces: Vec::new(),
            edges: Vec::new(),
            mesh: MeshData {
                schema_version: 1,
                vertices: Vec::new(),
                normals: Vec::new(),
                indices: Vec::new(),
                face_ids: Vec::new(),
                edges: Vec::new(),
                bounds_mm: bbox,
            },
            topology: Default::default(),
            source_file: "primitive:box".to_string(),
        }
    }

    #[test]
    fn facts_from_material_returns_density_and_yield_for_known_material() {
        let facts = facts_from_material("6061-t6");
        assert!(facts
            .iter()
            .any(|f| f.quantity == ConstraintQuantity::Density
                && (f.value - 2700.0).abs() < 1e-9
                && f.unit == "kg/m3"));
        assert!(facts
            .iter()
            .any(|f| f.quantity == ConstraintQuantity::YieldStrength
                && (f.value - 276.0).abs() < 1e-9
                && f.unit == "MPa"));
    }

    #[test]
    fn facts_from_material_unknown_is_empty() {
        assert!(facts_from_material("does-not-exist").is_empty());
    }

    #[test]
    fn facts_from_shape_derives_volume_and_dimensions() {
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, None);
        let vol = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Volume)
            .unwrap();
        assert!((vol.value - 6000.0).abs() < 1e-9);
        assert_eq!(vol.unit, "mm3");
        let len = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Length)
            .unwrap();
        assert!((len.value - 10.0).abs() < 1e-9);
        let wid = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Width)
            .unwrap();
        assert!((wid.value - 20.0).abs() < 1e-9);
        let hgt = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Height)
            .unwrap();
        assert!((hgt.value - 30.0).abs() < 1e-9);
        // SurfaceArea fact is always present (from shape.area_mm2).
        let area = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::SurfaceArea)
            .unwrap();
        assert_eq!(area.unit, "mm2");
        assert_eq!(area.source, "occt:area_mm2");
    }

    #[test]
    fn facts_from_shape_carries_the_measured_surface_area_value() {
        // The kernel's ShapeHandle carries a real measured area_mm2; the fact
        // feed must pass that value through untouched (no re-derivation).
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let mut with_area = s.clone();
        with_area.area_mm2 = 1400.0; // 10×20×30 box surface area = 2(200+300+600)=2200, but we test pass-through
        let facts = facts_from_shape(&with_area, None);
        let area = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::SurfaceArea)
            .unwrap();
        assert!((area.value - 1400.0).abs() < 1e-9, "area={}", area.value);
    }

    #[test]
    fn facts_from_shape_rectangular_footprint_has_no_diameter() {
        // 10×20×30 box: dx≠dy → no diameter (a box is not a cylinder).
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, None);
        assert!(!facts
            .iter()
            .any(|f| f.quantity == ConstraintQuantity::Diameter));
    }

    #[test]
    fn facts_from_shape_circular_footprint_has_diameter() {
        // 50×50×100 cylinder-like footprint (dx=dy) → diameter 50.
        let s = shape(196_349.0, [0.0, 0.0, 0.0, 50.0, 50.0, 100.0]);
        let facts = facts_from_shape(&s, None);
        let dia = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Diameter)
            .unwrap();
        assert!((dia.value - 50.0).abs() < 1e-9);
        assert_eq!(dia.unit, "mm");
    }

    #[test]
    fn facts_from_shape_derives_mass_from_material_and_volume() {
        // 6061-T6 density 2700 kg/m³ × volume 6000 mm³.
        // 1 kg/m³ × 1 mm³ = 1e-9 kg = 1e-6 g ⇒ 2700 × 6000 × 1e-6 = 16.2 g.
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, Some("6061-t6"));
        let mass = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Mass)
            .unwrap();
        // Canonical unit for Mass is grams (matches the `mass < 500g` grammar).
        assert!((mass.value - 16.2).abs() < 1e-9, "mass={}", mass.value);
        assert_eq!(mass.unit, "g");
        assert!(mass.source.contains("derived:material."));
    }

    #[test]
    fn facts_from_shape_empty_material_omits_material_facts_and_mass() {
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, Some("not-a-material"));
        assert!(!facts.iter().any(|f| f.quantity == ConstraintQuantity::Mass));
        assert!(!facts
            .iter()
            .any(|f| f.quantity == ConstraintQuantity::Density));
    }

    // --- Phase 3 release-correction regression: derived mass vs tight bound ---

    #[test]
    fn derived_mass_is_violated_not_false_satisfied_against_tight_bound() {
        // End-to-end reproduction of the original unit defect: the fact feed
        // derives Mass for a 6061-T6 part with volume 6000 mm³ = 16.2 g. A tight
        // `mass < 5g` constraint must be VIOLATED (16.2 g is not < 5 g). Before
        // the correction the kg fact (0.0162) was compared raw against 5 and
        // yielded a false SATISFIED.
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, Some("6061-t6"));
        let p = proposal(vec![], vec![con("manufacturing", "mass < 5g")]);
        let r = evaluate_constrained("part", &p, &facts);
        assert_eq!(r.overall_status, ConstraintStatus::Violated);
    }

    #[test]
    fn derived_mass_is_satisfied_against_permissive_bound() {
        // 16.2 g part against `mass < 500g` → SATISFIED (canonical units agree).
        let s = shape(6000.0, [0.0, 0.0, 0.0, 10.0, 20.0, 30.0]);
        let facts = facts_from_shape(&s, Some("6061-t6"));
        let p = proposal(vec![], vec![con("manufacturing", "mass < 500g")]);
        let r = evaluate_constrained("part", &p, &facts);
        assert_eq!(r.overall_status, ConstraintStatus::Satisfied);
    }
}
