//! Engineering Intent Model (EIM)
//! Semantic representation of requirements → constraints → geometry.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EngineeringIntent {
    pub id: String,
    pub name: String,
    pub requirements: Vec<Requirement>,
    pub constraints: Vec<Constraint>,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Requirement {
    pub id: String,
    pub description: String,
    pub value: Option<f64>,
    pub unit: Option<String>,
    pub priority: Priority,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Priority {
    Critical,
    High,
    Medium,
    Low,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Constraint {
    pub id: String,
    pub constraint_type: ConstraintType,
    pub expression: String, // e.g., "mass < 500g"
    pub validated: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConstraintType {
    Dimensional,
    Material,
    Load,
    Manufacturing,
    Cost,
    Sustainability,
}

impl EngineeringIntent {
    pub fn new(name: &str) -> Self {
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            name: name.to_string(),
            requirements: Vec::new(),
            constraints: Vec::new(),
            metadata: HashMap::new(),
        }
    }

    pub fn add_requirement(&mut self, req: Requirement) {
        self.requirements.push(req);
    }

    pub fn validate(&self) -> Vec<String> {
        let mut issues = Vec::new();

        if self.requirements.is_empty() {
            issues.push("No requirements defined".into());
        }

        for constraint in &self.constraints {
            if !constraint.validated {
                issues.push(format!("Unvalidated constraint: {}", constraint.expression));
            }
        }

        issues
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_eim_creation() {
        let mut eim = EngineeringIntent::new("Drone Frame");
        eim.add_requirement(Requirement {
            id: "req-1".into(),
            description: "Carry 3kg payload".into(),
            value: Some(3.0),
            unit: Some("kg".into()),
            priority: Priority::Critical,
        });

        assert_eq!(eim.requirements.len(), 1);
        assert!(!eim
            .validate()
            .contains(&"No requirements defined".to_string()));
    }
}
