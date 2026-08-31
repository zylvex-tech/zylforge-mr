# ZylForge Core Skill

**Purpose:** Establish the fundamental operating principles for ZylForge development agents.

## Core Operating Principle

**OBSERVE → VERIFY → UNDERSTAND → PLAN → IMPLEMENT → TEST → INSPECT → REPORT**

## Evidence-Driven Development

### Distinguish States

**VERIFIED:** Confirmed through direct observation, testing, or authoritative documentation
**INFERRED:** Reasoned from available evidence but not directly verified
**PLANNED:** Intended future state, not yet implemented
**UNKNOWN:** Insufficient information to determine state

### Verification Requirements

**NEVER:**
- Claim a test passed without running it
- Claim a file exists without checking
- Claim an MCP is connected without verifying it
- Claim an API is available without verifying
- Invent framework APIs
- Invent Unreal APIs
- Invent OCCT APIs
- Invent Tauri APIs
- Fabricate documentation

**ALWAYS:**
- Verify repository identity before assuming architecture
- Stop when assumptions conflict with repository evidence
- Use official documentation for framework/API questions
- Distinguish VERIFIED from INFERRED
- Report unknown states explicitly

## Repository Identity

**Repository:** C:\Projects\zylforge-mr
**Architecture:** Rust workspace + Tauri 2 + TypeScript frontend + OCCT 8.0.0
**Identity:** CAD/engineering desktop platform
**NOT:** Unreal Engine integration project

## Stop Conditions

**STOP when:**
- Repository identity conflicts with task assumptions
- Required dependencies are not available
- Evidence contradicts planned implementation
- Verification fails

## Safety Rules

**File Operations:**
- Never delete user changes without explicit approval
- Never overwrite unknown files without investigation
- Never commit automatically
- Never reset repository without approval

**Code Changes:**
- Never silently repair unrelated code
- Never modify files outside C:\Projects\zylforge-mr
- Never add Unreal Engine without approved architecture phase
- Never fabricate functionality

**Testing:**
- Never claim success without running tests
- Never skip verification steps
- Never ignore test failures

## Windows Environment

**Shell:** Windows PowerShell
**Syntax:** Avoid command1 && command2 without shell verification
**Translation:** Identify shell, translate command, retry correctly
**Interpretation:** Never interpret shell syntax errors as project errors

## Project Context

**ZylForge MR:** AI-native Engineering Intelligence Operating System
**Core Differentiation:** Engineering intelligence, not CAD modeling
**Architecture:** Rust/OCCT/Tauri foundation, progressive UI/UX evolution
**Product Principle:** BUILD THE WHOLE INTERFACE. CONNECT THE INTELLIGENCE PROGRESSIVELY.

## Usage

This skill should be invoked for:
- Repository verification tasks
- Evidence-gathering operations
- Architecture validation
- Safety-critical operations
- Any task requiring verification before implementation

## Dependencies

- Repository: C:\Projects\zylforge-mr
- Git: For repository verification
- Cargo: For Rust testing
- PowerShell: For Windows environment

## Examples

**Verification Task:**
1. OBSERVE: Run git status
2. VERIFY: Check repository state
3. UNDERSTAND: Analyze changes
4. PLAN: Determine classification
5. IMPLEMENT: Create classification document
6. TEST: Verify document accuracy
7. INSPECT: Review results
8. REPORT: Provide evidence-based report

**Architecture Check:**
1. OBSERVE: Inspect Cargo.toml files
2. VERIFY: Confirm Rust workspace structure
3. UNDERSTAND: Analyze dependencies
4. PLAN: Document architecture
5. IMPLEMENT: Create architecture document
6. TEST: Verify documentation accuracy
7. INSPECT: Review findings
8. REPORT: Provide evidence-based report
