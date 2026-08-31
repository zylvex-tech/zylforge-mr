# ZylForge Engineering Skill

**Purpose:** Implement and maintain ZylForge engineering workflows, geometry operations, and validation logic.

## Engineering Workflows

**Geometry Workflows:**
- STEP file loading and parsing
- Geometry analysis (volume, surface area, center, bounding box)
- Watertightness validation
- Measurement tools
- Model tree navigation
- Property inspection

**Validation Workflows:**
- Constraint validation
- Manufacturing feasibility analysis
- DFM (Design for Manufacturing) checks
- Error detection and reporting
- Quality assurance

**AI Engineering Workflows:**
- Natural language intent interpretation
- AI proposal generation
- Tool execution
- Validation feedback
- Context-aware assistance

## Engineering Principles

**Physics-First:**
- All geometry values from deterministic kernel computation
- Never fabricate engineering values
- Validate all operations against physical constraints
- Ensure mathematical correctness

**Robustness-First:**
- All user input runs in isolated processes
- Crashes contained
- Error handling comprehensive
- Graceful degradation

**Validation-First:**
- Continuous validation feedback
- Constraint enforcement
- Error prevention
- Quality assurance

## OCCT Integration

**Geometry Kernel:**
- OCCT 8.0.0 via cadrum 0.8.16
- Isolated STEP parser (child process containment)
- Real geometry calculations
- Deterministic results

**STEP Parsing:**
- Isolated child process for robustness
- Containment of malformed input
- Error handling and recovery
- Validation of STEP files

## EIM (Engineering Intent Model)

**Data Structures:**
- EngineeringIntent
- Requirement
- Priority
- Constraint

**Validation Logic:**
- Constraint validation
- Requirement checking
- Priority enforcement
- Error detection

## Sync Engine

**Automerge CRDT:**
- Offline-first synchronization
- Conflict resolution
- Patch generation and application
- Real-time collaboration support

## Usage

This skill should be invoked for:
- Engineering workflow implementation
- Geometry operations
- Validation logic
- AI engineering workflows
- OCCT integration
- STEP parsing
- EIM validation
- Sync engine operations

## Dependencies

- zylforge-core (for evidence-driven development)
- OCCT 8.0.0 (geometry kernel)
- cadrum 0.8.16 (OCCT wrapper)
- Automerge (CRDT sync)
- Rust (backend implementation)

## Examples

**Geometry Operation:**
1. Load STEP file via isolated parser
2. Calculate geometry values via OCCT
3. Validate results
4. Return deterministic values
5. Handle errors gracefully

**Validation Operation:**
1. Apply validation rules
2. Check constraints
3. Report validation status
4. Provide error details
5. Suggest corrections
