# ZylForge AI Skill

**Purpose:** Implement and maintain ZylForge AI workflows, intent interpretation, and proposal generation.

## AI Principles

**Intent-First:**
- AI interprets natural language engineering intent
- AI proposes actions, does not execute automatically
- User reviews and approves proposals
- Validation occurs before execution

**Context-Aware:**
- AI understands project context
- AI considers selected geometry
- AI respects engineering constraints
- AI provides relevant suggestions

**Validation-Driven:**
- AI proposals validated against engineering constraints
- AI provides confidence scores
- AI explains reasoning
- AI suggests alternatives

## AI Workflows

**Intent Interpretation:**
- Natural language to EIM conversion
- Context understanding
- Requirement extraction
- Constraint identification

**Proposal Generation:**
- AI proposes geometry changes
- AI suggests validation rules
- AI recommends manufacturing considerations
- AI provides cost estimates

**Tool Execution:**
- AI executes approved proposals
- AI calls appropriate tools
- AI monitors execution
- AI reports results

**Validation Feedback:**
- AI provides validation results
- AI explains errors
- AI suggests corrections
- AI enables iteration

## AI Architecture

**Current State:**
- Phase 0a mock implementation
- Template-based NL→EIM conversion
- No real inference

**Planned State:**
- Local inference (llama.cpp or similar)
- Engineering-specific model fine-tuning
- Real-time intent interpretation
- Context-aware proposals

## AI Agents

**Geometry Agent:**
- Shape manipulation
- Geometry optimization
- Parametric modeling

**Constraint Agent:**
- Validation rules
- Constraint enforcement
- Error detection

**Manufacturing Agent:**
- DFM analysis
- Process recommendations
- Cost estimation

**Cost Agent:**
- Material cost estimation
- Process cost analysis
- Total cost calculation

**Optimization Agent:**
- Parameter tuning
- Performance optimization
- Efficiency improvements

## Usage

This skill should be invoked for:
- AI workflow implementation
- Intent interpretation
- Proposal generation
- Tool execution
- Validation feedback
- AI agent development

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-engineering (for engineering workflows)
- AI runtime (local or cloud)
- EIM (Engineering Intent Model)

## Examples

**Intent Interpretation:**
1. Receive natural language input
2. Analyze project context
3. Extract requirements and constraints
4. Convert to structured EIM
5. Provide confidence score

**Proposal Generation:**
1. Analyze current geometry
2. Generate proposal based on intent
3. Validate against constraints
4. Present proposal to user
5. Await approval
