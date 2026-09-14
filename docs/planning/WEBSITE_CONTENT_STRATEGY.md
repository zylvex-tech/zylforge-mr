# ZylForge Website Content Strategy

**Date:** 2026-09-14  
**Status:** Content implementation guide  
**Authority:** Evidence-based content creation

---

## Core Content Principle

**Every claim must be backed by evidence.** The website is the first engineering verification of ZylForge's public face.

---

## 1. Evidence Framework

### **Status Labels (Use Consistently)**
- **LIVE**: Runtime-verified, tests pass, data persists, no mocks
- **PARTIAL**: Core logic exists but lacks edge cases, persistence, or full UI wiring
- **SCAFFOLD**: UI/shell exists but connects to no backend
- **MOCK**: Hardcoded data or stubbed functions
- **PLANNED**: Documented but no code exists
- **BLOCKED**: Cannot proceed due to missing dependency

### **Evidence Requirements**
For each capability, provide:
1. **Test Output**: Actual test results (e.g., "454 kernel tests passing")
2. **Runtime Verification**: Installed/used behavior (e.g., "STEP export verified 2026-09-06")
3. **File References**: Where the capability lives in code
4. **Limitations**: What's NOT working or NOT included
5. **Release Version**: When it was last verified

---

## 2. Homepage Content Structure

### **Hero Section**
**Headline:** "Bring engineering intent into focus."

**Supporting Copy:** 
"ZylForge is the AI-native Engineering Operating System that takes mechanical ideas from concept to manufacture. Real geometry. Verified. Sovereign."

**Primary CTA:** "Request Access" (until distributable release)  
**Secondary CTA:** "Explore the Workflow"

**Hero Image:** Real application capture showing:
- Sample part (e.g., pressure vessel, bracket, assembly)
- Actual measurements visible
- Release certificate panel showing Ed25519 signature
- Build caption: "Verified 2026-09-06 · Build 9B53FF4A"

### **Trust Strip**
```
454 Kernel Tests Passing · 542 Frontend Tests Passing · 
Ed25519 Release Certificates · HMAC Approval Gates · 
OCCT 8.0.0 Geometry Kernel · 26 Parametric Operations
```

### **Workflow Demonstration**
**One Sample Part Through Verified Pipeline:**

1. **Design** (LIVE)
   - Create box/cylinder with exact dimensions
   - Evidence: "26 operations verified, 454 tests passing"
   - Screenshot: Modelling panel with dimension inputs

2. **Evaluate** (RECENT)
   - FEA linear elastic analysis
   - Evidence: "Tetrahedral solver, 5 materials, verified against hand calculations"
   - Screenshot: Stress contour plot with safety factors

3. **Prepare** (RECENT)
   - CAM toolpath generation
   - Evidence: "2.5D milling, G-code for LinuxCNC/GRBL"
   - Screenshot: Toolpath visualization with G-code preview

4. **Document** (LIVE)
   - Technical drawings, BOM, release certificate
   - Evidence: "Ed25519 signing, SHA-256 fingerprints"
   - Screenshot: Orthographic projection with dimensions

**Important:** Only show stages that are actually LIVE. Mark others as "Coming Soon" or "Planned".

---

## 3. Capability Page Template

Each capability page follows this structure:

### **Page Header**
- Capability name
- Status badge (LIVE/PARTIAL/PLANNED)
- Release version and verification date

### **Engineering Problem**
What problem does this solve for engineers?

### **Real Steps**
1. Step 1 with actual interface elements
2. Step 2 with evidence of what happens
3. Step 3 with verification methods

### **Actual Output**
Real screenshots/data showing:
- Input parameters
- Processing evidence
- Output results
- Verification markers

### **Supported Scope**
What's included in current release

### **Limitations**
What's NOT working or NOT included
- "FEA supports box geometry only"
- "CAM supports 2.5D milling (no 5-axis)"
- "Sketch system is inline parameters only"

### **Related Guides**
Links to documentation, tutorials, developer resources

---

## 4. Audience-Specific Content

### **Engineers & Workshops**

**Value Proposition:**
"From idea to manufacture — one sovereign engineering OS."

**Key Points:**
- Local-first, no cloud dependency
- Real geometry kernel (OCCT 8.0.0)
- Human-approved AI assistance
- Verifiable release certificates

**Evidence to Show:**
- STEP import/export workflow
- FEA analysis with real materials
- CAM toolpath with actual G-code
- Release certificate with cryptographic verification

**Cost/Benefit (when approved):**
- One-time license (no subscription)
- No data leaving device
- Works offline
- Air-gapped capable

### **Universities & Students**

**Value Proposition (Nigeria Focus):**
"Train engineers on the real thing — on your own campus, offline."

**Key Points:**
- Works in lab environments without internet
- Student progress tracking
- Instructor dashboards
- Practical project-based learning

**Evidence to Show:**
- Education platform screenshots
- Learning path structure
- Assessment methods
- Deployment modes (local, institutional)

**Institutional Benefits:**
- One license per campus
- No cloud dependency
- Data sovereignty
- Built in Africa, for engineering education

---

## 5. Trust & Verification Content

### **Security Boundaries**
- Local-first architecture
- No telemetry or analytics
- HMAC approval gates
- Ed25519 release certificates

### **Engineering Scope**
- What ZylForge CAN do (with evidence)
- What ZylForge CANNOT do (honestly)
- Standards support (real, not claimed)
- Compliance verification methods

### **Release Evidence**
- SHA-256 fingerprints
- Build provenance
- Cryptographic verification steps
- How to verify authenticity

---

## 6. Developer Content

### **Integration Boundaries**
- MCP server capabilities (42 tools)
- Local daemon interface
- AI provider registry
- File format support

### **Setup Guides**
- Installation requirements
- Configuration steps
- Version compatibility
- Troubleshooting

### **API Reference**
- Real endpoints (not examples)
- Authentication methods
- Rate limits (if any)
- Error codes

---

## 7. Mobile/Android Content

### **Education Platform**
- Separate from desktop engineering tool
- Android tutorial application
- Learning path structure
- Progress tracking

### **Key Differences**
- Desktop: Engineering workbench (create, analyze, manufacture)
- Mobile: Learning platform (tutorials, assessments, progress)
- Clear separation of concerns

---

## 8. Content Creation Rules

### **Do:**
- Show real measurements and data
- Use actual screenshots from the product
- Include build/version numbers
- State limitations honestly
- Provide verification methods
- Use consistent status labels

### **Don't:**
- Claim capabilities not shipped
- Use fake engineering data
- Present SCAFFOLD/MOCK as LIVE
- Hide limitations in fine print
- Use generic stock imagery
- Oversell or overpromise

---

## 9. Content Review Process

### **Before Publishing:**
1. **Evidence Check**: Is every claim backed by test/runtime evidence?
2. **Status Check**: Is the correct status label applied?
3. **Limitation Check**: Are limitations clearly stated?
4. **Screenshot Check**: Are images from actual product?
5. **Link Check**: Do all links work?
6. **Accessibility Check**: Is content accessible?

### **Review Cadence:**
- Weekly: Content accuracy review
- Monthly: Evidence verification
- Quarterly: Full audit against capabilities

---

## 10. Content Templates

### **Capability Page Template**
```markdown
# [Capability Name]

**Status:** [LIVE/PARTIAL/PLANNED]  
**Verified:** [Date] · [Build/Version]  
**Evidence:** [Test count] tests passing · [Runtime verification]

## Engineering Problem
[What problem does this solve?]

## Real Steps
1. [Step with actual interface]
2. [Step with evidence]
3. [Step with verification]

## Actual Output
[Screenshot/data showing real results]

## Supported Scope
[What's included]

## Limitations
[What's NOT working or NOT included]

## Related Guides
- [Documentation link]
- [Tutorial link]
- [Developer reference]
```

### **Status Badge Template**
```html
<span class="status-badge status-live">LIVE</span>
<span class="status-badge status-partial">PARTIAL</span>
<span class="status-badge status-planned">PLANNED</span>
```

---

*This content strategy ensures every piece of content on the ZylForge website is honest, evidence-based, and aligned with the actual product capabilities. The website becomes the first engineering verification of ZylForge's public face.*
