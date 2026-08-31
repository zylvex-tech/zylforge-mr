# ZYLFORGE AI INTERACTION SPECIFICATION

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Define ZylForge AI interaction model with intent-to-validation workflow

---

## AI INTERACTION PHILOSOPHY

**AI is NOT merely a chat window.**

ZylForge AI is an intent interpretation and proposal engine that:
- Interprets natural language engineering intent
- Proposes geometry changes and engineering operations
- Provides context-aware assistance
- Validates proposals against engineering constraints
- Enables user review and approval before execution

**Key Differentiation:**
- AI as engineering intelligence, not conversational AI
- AI as proposal engine, not execution engine
- AI as validation assistant, not autonomous agent
- AI as context-aware helper, not generic assistant

---

## AI INTERACTION MODEL

### USER INTENT
↓
### AI UNDERSTANDS
↓
### AI PROPOSES
↓
### USER REVIEWS
↓
### EXECUTION
↓
### ENGINEERING VALIDATION
↓
### RESULT

---

## INTERACTION WORKFLOW

### 1. USER INTENT

**Purpose:** User provides natural language engineering request

**Input Methods:**
- Natural language text input
- Voice input (future)
- Context selection (geometry, project, etc.)
- Intent templates (pre-defined engineering requests)

**UI Elements:**
- Intent input field (natural language)
- Context selector (geometry selection, project selection)
- Intent templates (quick actions)
- Voice input button (future)
- Intent history

**Examples:**
- "Make this cylinder 50mm taller"
- "Add a fillet of 5mm radius to all edges"
- "Validate this part for manufacturability"
- "Optimize this geometry for weight reduction"
- "Create a hole at these coordinates"

**Backend Dependencies:**
- AI runtime
- Context data (selected geometry, project context)
- Intent history

**Status Markers:**
- If AI not available: "AI not available - backend required"
- If processing: "Processing intent..."
- If context missing: "Select geometry to provide context"

---

### 2. AI UNDERSTANDS

**Purpose:** AI interprets natural language intent and extracts engineering requirements

**Processing:**
- Natural language understanding
- Context analysis (selected geometry, project context)
- Requirement extraction
- Constraint identification
- Intent classification

**Output:**
- Structured Engineering Intent Model (EIM)
- Requirements list
- Constraints list
- Context summary
- Confidence score

**UI Elements:**
- Processing indicator
- Context display
- Extracted requirements display
- Identified constraints display
- Confidence score display

**Backend Dependencies:**
- AI runtime
- EIM (Engineering Intent Model)
- Context data

**Status Markers:**
- If AI processing: "AI understanding intent..."
- If low confidence: "Low confidence - please clarify"
- If context insufficient: "Insufficient context - select geometry"

---

### 3. AI PROPOSES

**Purpose:** AI generates engineering proposals based on interpreted intent

**Proposal Types:**
- Geometry change proposals
- Constraint proposals
- Validation proposals
- Manufacturing proposals
- Optimization proposals

**Proposal Content:**
- Proposed action description
- Expected outcome
- Affected geometry
- Validation predictions
- Confidence score
- Alternative proposals

**UI Elements:**
- Proposal panel
- Proposal description
- Affected geometry highlighting
- Validation predictions
- Confidence score display
- Alternative proposals list
- Approve/reject/modify buttons

**Backend Dependencies:**
- AI runtime
- Geometry kernel
- Validation engine
- Manufacturing engine

**Status Markers:**
- If proposal generation: "Generating proposal..."
- If proposal ready: "Proposal ready for review"
- If no proposal: "Unable to generate proposal - clarify intent"

---

### 4. USER REVIEWS

**Purpose:** User reviews and approves/rejects/modifies AI proposals

**Review Actions:**
- Approve proposal
- Reject proposal
- Modify proposal
- Request alternative proposal
- Ask for clarification

**Review UI:**
- Proposal details panel
- Geometry preview (if applicable)
- Validation predictions
- Confidence score
- Approve button
- Reject button
- Modify button
- Request alternatives button
- Clarification input

**Backend Dependencies:**
- User session
- Proposal data
- Geometry data

**Status Markers:**
- If awaiting review: "Awaiting your review"
- If approved: "Proposal approved - executing"
- If rejected: "Proposal rejected - provide feedback"
- If modified: "Proposal modified - regenerating"

---

### 5. EXECUTION

**Purpose:** Execute approved proposal through engineering kernel

**Execution Types:**
- Geometry modification
- Constraint application
- Validation run
- Manufacturing analysis
- Optimization execution

**Execution Process:**
- Send approved proposal to kernel
- Execute engineering operation
- Monitor execution progress
- Handle errors
- Report results

**UI Elements:**
- Execution progress indicator
- Execution status display
- Error display (if applicable)
- Cancel button (if cancellable)
- Execution log

**Backend Dependencies:**
- Geometry kernel (OCCT 8.0.0)
- Validation engine
- Manufacturing engine
- Optimization engine

**Status Markers:**
- If executing: "Executing proposal..."
- If completed: "Execution completed"
- If failed: "Execution failed - see error details"
- If cancelled: "Execution cancelled"

---

### 6. ENGINEERING VALIDATION

**Purpose:** Validate executed result against engineering constraints

**Validation Types:**
- Geometry validation (watertightness, etc.)
- Constraint validation
- Manufacturing feasibility validation
- Performance validation
- Quality validation

**Validation Process:**
- Run validation checks
- Compare against constraints
- Identify violations
- Generate validation report
- Provide recovery suggestions

**UI Elements:**
- Validation status indicator
- Validation results panel
- Violation list
- Recovery suggestions
- Validation report export
- Re-validate button

**Backend Dependencies:**
- Validation engine
- Geometry kernel
- Constraint data
- Manufacturing data

**Status Markers:**
- If validating: "Validating result..."
- If passed: "Validation passed - no violations"
- If failed: "Validation failed - X violations found"
- If warnings: "Validation passed with warnings"

---

### 7. RESULT

**Purpose:** Display final result to user

**Result Types:**
- Success result (validation passed)
- Warning result (validation passed with warnings)
- Error result (validation failed)
- Partial result (partial success)

**Result Display:**
- Result status indicator
- Geometry preview (if applicable)
- Validation summary
- Performance metrics
- Recovery options (if applicable)
- Next steps suggestions

**UI Elements:**
- Result status indicator
- Result summary panel
- Geometry preview
- Validation summary
- Performance metrics
- Recovery options
- Next steps suggestions
- Undo/redo buttons (if supported)

**Backend Dependencies:**
- Geometry kernel
- Validation engine
- Result data

**Status Markers:**
- If success: "Operation completed successfully"
- If warning: "Operation completed with warnings"
- If error: "Operation failed - see details"
- If partial: "Operation partially completed"

---

## AI UI COMPONENTS

### INTENT INPUT COMPONENT

**Purpose:** Natural language intent input

**Features:**
- Text input field
- Context selector (geometry, project)
- Intent templates (quick actions)
- Voice input button (future)
- Intent history
- Clear button

**UI Elements:**
- Text input field
- Context dropdown
- Template buttons
- Voice input button (future)
- History dropdown
- Clear button

**Backend Dependencies:**
- AI runtime
- Context data

---

### PROPOSAL REVIEW COMPONENT

**Purpose:** Review and approve/reject AI proposals

**Features:**
- Proposal description display
- Affected geometry highlighting
- Validation predictions
- Confidence score display
- Alternative proposals
- Approve/reject/modify buttons

**UI Elements:**
- Proposal description
- Geometry preview
- Validation predictions
- Confidence score
- Alternative proposals list
- Approve button
- Reject button
- Modify button
- Request alternatives button

**Backend Dependencies:**
- AI runtime
- Proposal data
- Geometry data

---

### EXECUTION STATUS COMPONENT

**Purpose:** Display execution progress and status

**Features:**
- Progress indicator
- Execution status
- Error display
- Cancel button
- Execution log

**UI Elements:**
- Progress bar
- Status text
- Error message
- Cancel button
- Log panel

**Backend Dependencies:**
- Geometry kernel
- Execution data

---

### VALIDATION FEEDBACK COMPONENT

**Purpose:** Display validation results and recovery suggestions

**Features:**
- Validation status indicator
- Validation results panel
- Violation list
- Recovery suggestions
- Validation report export
- Re-validate button

**UI Elements:**
- Status indicator
- Results panel
- Violation list
- Recovery suggestions
- Export button
- Re-validate button

**Backend Dependencies:**
- Validation engine
- Validation data

---

## AI CONTEXT AWARENESS

### CONTEXT TYPES

**Geometry Context:**
- Selected geometry
- Geometry properties
- Geometry history
- Geometry relationships

**Project Context:**
- Project metadata
- Project constraints
- Project history
- Project collaborators

**User Context:**
- User preferences
- User permissions
- User history
- User expertise level

**Manufacturing Context:**
- Available machines
- Material constraints
- Process constraints
- Cost constraints

### CONTEXT DISPLAY

**Context Indicator:**
- Display current context
- Show selected geometry
- Show project constraints
- Show manufacturing constraints

**Context Switching:**
- Switch between contexts
- Update context-aware suggestions
- Maintain context history

---

## AI ERROR HANDLING

### ERROR TYPES

**Intent Understanding Error:**
- AI cannot understand intent
- Low confidence score
- Insufficient context

**Proposal Generation Error:**
- AI cannot generate proposal
- No valid proposal available
- Proposal violates constraints

**Execution Error:**
- Kernel execution failed
- Geometry operation failed
- Validation failed

**Validation Error:**
- Validation engine failed
- Constraint violation
- Manufacturing infeasibility

### ERROR RECOVERY

**Intent Understanding Error:**
- Ask user to clarify intent
- Provide intent templates
- Suggest context selection

**Proposal Generation Error:**
- Suggest alternative proposals
- Ask user to modify constraints
- Provide manual editing option

**Execution Error:**
- Display error details
- Suggest recovery actions
- Enable rollback (if supported)

**Validation Error:**
- Display violation details
- Provide recovery suggestions
- Enable manual correction

---

## AI CONFIDENCE SCORES

### Confidence Levels

**High Confidence (80-100%):**
- AI is very confident in interpretation
- Proposal is likely to be correct
- Validation predictions are reliable

**Medium Confidence (50-79%):**
- AI is moderately confident
- Proposal may need review
- Validation predictions are uncertain

**Low Confidence (0-49%):**
- AI is not confident
- Proposal requires clarification
- Validation predictions are unreliable

### Confidence Display

**Visual Indicators:**
- High confidence: Green indicator
- Medium confidence: Yellow indicator
- Low confidence: Red indicator

**User Actions:**
- High confidence: Approve directly
- Medium confidence: Review carefully
- Low confidence: Clarify intent

---

## AI HISTORY

### HISTORY TYPES

**Intent History:**
- Previous intents
- Intent templates
- Frequently used intents

**Proposal History:**
- Previous proposals
- Approved proposals
- Rejected proposals

**Execution History:**
- Previous executions
- Execution results
- Validation results

### HISTORY UI

**History Panel:**
- Intent history
- Proposal history
- Execution history
- Search/filter
- Re-run capability

---

## AI SETTINGS

### CONFIGURATION OPTIONS

**AI Model Selection:**
- Local vs cloud inference
- Model selection
- Model parameters

**Context Preferences:**
- Default context selection
- Context switching behavior
- Context history size

**Validation Preferences:**
- Validation strictness
- Validation rules
- Validation frequency

**UI Preferences:**
- Proposal display format
- Confidence display threshold
- History display size

---

## NEXT STEPS

1. **Implement Intent Input Component:** Create React component for intent input
2. **Implement Proposal Review Component:** Create React component for proposal review
3. **Implement Execution Status Component:** Create React component for execution status
4. **Implement Validation Feedback Component:** Create React component for validation feedback
5. **Implement Context Awareness:** Create context management system
6. **Implement Error Handling:** Create error handling and recovery system
7. **Implement Confidence Scoring:** Create confidence score calculation and display
8. **Implement History System:** Create history tracking and display
9. **Implement Settings:** Create AI configuration UI

---

## CONCLUSION

The ZylForge AI interaction model is defined as an intent-to-validation workflow where AI interprets natural language intent, generates proposals, user reviews and approves proposals, execution occurs through the engineering kernel, validation checks the result, and the final result is displayed. AI is not merely a chat window but an intent interpretation and proposal engine with context awareness, confidence scoring, and comprehensive error handling. All components are designed to be scaffolded first, then connected to backend functionality progressively, with explicit status markers when backend is not available.
