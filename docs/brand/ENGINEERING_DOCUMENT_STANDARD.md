# Engineering Document Standard

Status: approved written requirements — Phase 34, 2026-09-16. Subordinate to [BRAND.md](BRAND.md), the sole canonical brand authority. These are document requirements, not claims that exporters or approval workflows are implemented.

## Evidence Voice and identity

Use restrained white engineering documentation: clear hierarchy, readable tables, technical figures, and minimal branding. No futuristic decoration around engineering evidence. Exact layout dimensions, typography metrics, production assets, and export fidelity await validation.

Customer identity is visually dominant. Default drawings use the customer/company logo and restrained **Generated with ZylForge** attribution. For internal engineering work the organization is **Zylvex Technologies Limited**. Attribution does not transfer engineering approval responsibility to the software.

## Default drawing/title block

The default field set is:

| Field | Requirement |
|---|---|
| Customer/company logo | Customer identity primary; use authorized artwork |
| Project | Identifies the engineering project |
| Drawing title | Describes the drawing |
| Drawing number | Controlled document identifier |
| Revision | Controlled revision identifier |
| Scale | Explicit scale appropriate to the view/sheet |
| Units | Explicit engineering units |
| Material | Authorized specification; never fabricated |
| Finish | Project-defined requirement, not a template assumption |
| Tolerances | Project-defined requirements, not invented defaults |
| Drawn by | Responsible preparer |
| Checked by | Recorded checker |
| Approved by | Authorized approver; no implied signature |
| Status | Governed lifecycle state |
| Date | Applicable document date |
| Sheet | Sheet identifier within the document set |
| Provenance / QR | Traceable identity reference, subject to rules below |

Unprovided requirements must remain visibly unresolved or explicitly not applicable with a recorded basis. Do not populate names, signatures, technical values, or approvals simply to make a template appear complete.

## Engineering lifecycle

| State | Meaning and required basis |
|---|---|
| DRAFT | Work in preparation; no calculation, validation, or approval inferred |
| CALCULATED | Identified calculations/results exist; validation is not implied |
| VALIDATED | Defined validation evidence exists for the stated scope |
| REVIEWED | Review is recorded with responsible reviewer and scope |
| APPROVED | Authorized approval action/role is recorded for the applicable revision |
| RELEASED | Controlled release and revision state is established |

These are governed states, not decorative badges. Record the scope and evidence supporting each state. A later state must not be inferred from a theme, export, timestamp, hash, or prior revision. Revision changes require the applicable review/release controls; do not silently carry forward an approval.

None automatically means **Certified**, **Code Compliant**, or **Safe**. Do not use those terms unless a separate workflow establishes the required basis. Capability labels and token validation states are separate vocabularies, as defined by BRAND.md.

## Provenance / QR

Released engineering outputs may include:

- Document ID
- Revision
- Project
- Status
- Generated timestamp
- Approved timestamp
- Software version
- Kernel version
- Document hash
- Model hash
- Validation record

Only include real values with their actual basis; do not invent timestamps, hashes, versions, validation links, or approvals. Define what artifact/revision each hash identifies and retain the associated verification record. QR verification establishes document identity/provenance. It does **not** automatically establish engineering certification, regulatory compliance, code compliance, or safety. A QR graphic without a functioning verification basis must not be presented as verified provenance.

## Engineering Analysis Report

Professional A4/A3 **Evidence Voice**. Required report header:

```text
ZYLFORGE
ENGINEERING ANALYSIS REPORT
```

Retain customer/institution identity as primary in co-branded covers; this report-family heading does not override that hierarchy.

Metadata: **Project**, **Document No.**, **Revision**, **Status**, **Prepared**, **Reviewed**, **Approved**. Preparation, review, and approval records must reflect actual actions; empty approval fields do not imply approval.

Required section architecture:

1. **01 Executive Summary**
2. **02 Model Definition**
3. **03 Geometry**
4. **04 Materials**
5. **05 Mesh**
6. **06 Loads & Boundary Conditions**
7. **07 Solver Configuration**
8. **08 Results**
9. **09 Analytical / Reference Validation**
10. **10 Mesh Convergence**
11. **11 Warnings & Limitations**
12. **12 Conclusions**
13. **13 Approval**
14. **14 Provenance**

Where a section is not applicable, identify that fact and its basis rather than fabricating evidence or silently hiding a limitation. Result figures require appropriate legends, units, scales, result quantity identification, captions, and traceability where applicable. Distinguish results from assumptions and reference comparisons. Do not use decorative presentation to conceal missing convergence, validation, or limitations.

## ZylForge Fabrication Job Pack

This is an official ZylForge document family. Include applicable sections:

1. Cover / Job Summary
2. General Arrangement
3. Fabrication Drawings
4. Detail Drawings
5. BOM
6. Cut List
7. Material Schedule
8. Fastener Schedule
9. Weld Schedule
10. Machining Requirements
11. Tolerances
12. Surface Treatment / Paint
13. Assembly Sequence
14. Inspection / Test Plan
15. Workshop Notes
16. Cost Estimate
17. Revision Register
18. Approvals
19. Provenance

Document section applicability and unresolved inputs. Do not invent standards, materials, grades, tolerances, welding requirements, inspection acceptance criteria, or engineering calculations to populate a template. Estimates must be identified as estimates with their basis; they are not procurement approval. The existence of a pack does not establish manufacturing readiness or authorize machine execution.

## Research Output Style

Support equations, references, plots, parameter tables, mesh studies, uncertainty, solver configuration, datasets, experiment IDs, reproducibility metadata, model hashes, software versions, and citations.

Use traceable inputs and referenced methods; distinguish measured, simulated, assumed, and derived quantities. Preserve units, parameter definitions, figure captions, and available reproduction metadata. Missing uncertainty or reproducibility evidence must be identified rather than invented.

Target publication-friendly **PDF**, **figures**, and **structured data**. Font embedding, equation fidelity, figure readability, and export behavior require later verification. Do not claim journal compliance without specific journal requirements and verification against them.

## Institutional co-branding

```text
UNIVERSITY / RESEARCH INSTITUTE
Faculty / Laboratory / Department

Powered by ZylForge Education & Research
```

Institutional identity remains primary. This approved co-branding line does not rename ZylForge Learn (the workspace) or ZylForge Academy (the larger education platform/website).

## Enterprise co-branding

Organizations may configure company logo, company name, division, address/contact, drawing templates, document numbering, revision conventions, approval roles, title blocks, report covers, approved material catalogs, and standard notes.

They must not be able to remove or falsify required underlying provenance. Branding configuration must not bypass authorized approval, revise technical facts, fabricate material authorization, or hide required evidence. This is a governance requirement for future implementation, not a claim of present enforcement.

## Validation boundary

This standard encodes the approved content architecture. Actual A4/A3 templates, artwork, field geometry, PDF/figure/data exports, QR verification behavior, role enforcement, and release controls are NOT YET VERIFIED by Phase 34. Implementation remains out of scope.
