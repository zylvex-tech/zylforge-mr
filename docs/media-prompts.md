# ZylForge Media Generation Prompts

This document catalogues all media placeholders referenced in help documentation and brand assets. Each entry specifies the aspect ratio, resolution, format, and style required for batch generation.

---

## Logo & Brand Assets

### App Icon
- **Description:** Square app icon with centered geometric Z mark on gradient background
- **Aspect Ratio:** 1:1
- **Resolution:** 1024×1024
- **Format:** PNG with transparency
- **Style:** Flat, minimal, no photorealism
- **Prompt:** Square app icon. Centered geometric Z mark: two horizontal parallel bars connected by diagonal stroke. Background rounded rectangle gradient #1e293b→#0f172a. Z in white with subtle #3b82f6 accent glow. Flat, minimal, no photorealism.

### Favicon (32×32)
- **Description:** Minimal favicon for browser tabs
- **Aspect Ratio:** 1:1
- **Resolution:** 32×32
- **Format:** ICO or PNG
- **Style:** Maximum contrast, simplified
- **Prompt:** Minimal favicon. Simplified Z: two horizontals + one diagonal in white on solid #0f172a rounded square. Maximum contrast, thicker diagonal for legibility.

### Favicon (16×16)
- **Description:** Ultra-minimal favicon
- **Aspect Ratio:** 1:1
- **Resolution:** 16×16
- **Format:** ICO or PNG
- **Style:** Maximum contrast
- **Prompt:** Ultra-minimal favicon. Even simpler Z: single horizontal + diagonal in white on #0f172a. Maximum contrast.

---

## Help Documentation Images

### AI Guide

#### ai-guide-actions.png
- **Description:** Screenshot showing AI tool call approval workflow
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-assistant.png
- **Description:** AI assistant chat interface with engineering context
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-context.png
- **Description:** AI context panel showing uploaded files and conversation history
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-intent.png
- **Description:** Structured intent parsing from natural language
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-model.png
- **Description:** AI model selection and configuration interface
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-validation.png
- **Description:** AI-assisted geometry validation results
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### ai-guide-workflows.png
- **Description:** Multi-step AI engineering workflow diagram
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Diagram

### Engineering / Modelling

#### modelling-extrude-demo.gif
- **Description:** Animation showing extrude operation from sketch to solid
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

#### modelling-boolean-demo.gif
- **Description:** Animation showing boolean subtract operation
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

#### modelling-fillet-demo.gif
- **Description:** Animation showing fillet/round operation on edges
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

#### modelling-loft-demo.gif
- **Description:** Animation showing loft between multiple cross-sections
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

#### modelling-sweep-demo.gif
- **Description:** Animation showing sweep of profile along spine path
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

#### modelling-revolve-demo.gif
- **Description:** Animation showing revolve of profile around axis
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** WebM/H.264
- **Duration:** 3-5 seconds
- **Style:** 3D viewport recording

### Validation

#### validation-measurements.png
- **Description:** Measurement panel showing volume, area, and bounding box
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### validation-release-certificate.png
- **Description:** Release certificate panel with QR code and signature
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

### Education

#### education-course-overview.png
- **Description:** Course management dashboard showing enrolled courses
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### education-assignment.png
- **Description:** Assignment submission interface with model viewer
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### education-portfolio.png
- **Description:** Student portfolio showing completed projects
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

### Institution

#### institution-governance.png
- **Description:** Governance console showing audit trail and RBAC settings
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

#### institution-user-management.png
- **Description:** User management interface with role assignments
- **Aspect Ratio:** 16:9
- **Resolution:** 1280×720
- **Format:** PNG
- **Style:** Screenshot

---

## Placeholder Convention

All image/animation placeholders in help articles use this format:

```markdown
<!-- ANIMATION: demo-name
     Description: What it shows
     Duration: 3-5 seconds | Aspect ratio: 16:9 | Resolution: 1280×720
     Format: WebM/H.264
-->
![Alt text](placeholder://images/help/category/topic/name.png)
<!-- IMAGE: name | Description: ... | Aspect: 16:9 | Res: 1280×720 | Style: Screenshot -->
```

Replace `placeholder://` URLs with actual asset paths once generated.
