# ZylForge MR — Institutional Context Architecture

**Date:** 2026-08-17  
**Status:** FORMAL PRODUCT REQUIREMENT / ARCHITECTURE DIRECTION  
**Scope:** Personal, engineering, education, enterprise, research, government, defence and aerospace contexts  
**Implementation status:** PARTIALLY IMPLEMENTED in the React first-interaction flow; not a production institutional security implementation

## 1. Product requirement

ZylForge remains one platform and one engineering intelligence product. It must support a beginner/student, engineer, lecturer, research organisation, engineering company, government engineering organisation, and future defence/aerospace institution without creating separate product forks.

The core engineering kernel remains shared. The experience around the kernel adapts to the user's intent, experience, role, organisation context, workspace, capabilities, governance and project.

The following are target audiences only. They do not represent a partnership, endorsement, deployment, procurement, accreditation or approval:

- AFIT
- DRD
- Defence Space Administration
- NASRDA
- National Universities Commission
- universities and polytechnics
- engineering research organisations
- government engineering organisations

No organisation-specific requirements are inferred from these names.

## 2. Architectural invariant

The platform must preserve these distinctions:

```text
USER != ORGANISATION
USER != WORKSPACE
USER != ROLE
USER != CAPABILITY
USER != EXPERIENCE
```

The target relationship is:

```text
Identity
  -> Organisation
  -> Workspace
  -> Role
  -> Capability
  -> Experience
  -> Project
```

This is a conceptual architecture requirement. The current local-storage contexts are not yet a production implementation of this model.

## 3. Institutional context

Add `institutional context` as an experience/context concept with these possible values:

```text
PERSONAL
ENGINEERING
EDUCATION
RESEARCH
ENTERPRISE
GOVERNMENT
DEFENCE_AEROSPACE
```

Institutional context is a signal used to shape onboarding, terminology, navigation, education content, integrations, governance visibility and workspace defaults.

It is **not** an authorization mechanism.

Authorization must eventually be derived from real identity, organisation membership, workspace membership, role, capability and policy systems.

## 4. Experience model

The product remains one application with progressive adaptation:

| Experience | Intended behavior |
|---|---|
| GUIDED | Simple terminology, explanations, tutorials, contextual help, reduced density |
| PROFESSIONAL | Normal engineering vocabulary, efficient workflows, standard density |
| EXPERT | Advanced controls, diagnostics, detailed engineering data, minimal hand-holding |

Institutional context and experience level are separate dimensions. A guided student, expert researcher, professional lecturer and expert defence/aerospace engineer can use the same platform with different presentation and governance needs.

The visual identity must remain professional engineering software. Do not introduce a military aesthetic or create a "ZylForge Military" fork.

## 5. Progressive first interaction

The first interaction should progressively collect:

1. Intent
2. Experience level
3. Role/context
4. Organisation type/context
5. Workspace requirement

Suggested intent categories:

```text
LEARN
STUDY
TEACH
BUILD
ANALYSE
RESEARCH
MANAGE
EXPLORE
```

Suggested organisation contexts:

```text
PERSONAL
COMPANY
UNIVERSITY
POLYTECHNIC
RESEARCH
GOVERNMENT
DEFENCE_AEROSPACE
```

The interaction must not display every institutional option as an intimidating form. It should use progressive discovery and preserve a guest/explore path.

## 6. Workspace profiles

Workspace profiles are contextual defaults, not separate products:

```text
Personal Workspace
Engineering Workspace
University Workspace
Research Workspace
Enterprise Workspace
Government / Defence Workspace
```

A workspace profile may influence:

- visible navigation
- terminology
- onboarding guidance
- default project templates
- education and research surfaces
- governance visibility
- integration availability
- data handling policies

It must not bypass authorization or create permissions by itself.

## 7. Institutional capability areas

Future institutional workspaces may expose the following areas:

### Education

- Student workspaces
- Lecturer/instructor workspaces
- Departments and programs
- Courses and curriculum
- Labs and assignments
- Assessments and grading
- Learning paths
- Engineering tutorials
- Institutional administration

### Research

- Research projects
- Controlled collaboration
- Engineering knowledge and documentation
- Project governance
- Reproducible engineering artifacts
- Research workspace administration

### Government and defence/aerospace contexts

- Engineering workspaces
- Research and development
- Technical training
- Simulation-ready engineering workflows
- Secure/private workspace options
- Institutional administration
- Controlled integrations

These are future platform capabilities. No weapons, targeting, operational military systems or similar functionality is being added by this requirement.

## 8. Security distinction

### Current demo security

The current repository contains:

- simulated authentication
- browser localStorage state
- client-side role and capability state
- no production session authority
- no server-side authorization boundary
- no institutional audit log
- no production encryption boundary

These must remain explicitly labelled as demo/scaffold behavior.

### Future production security requirements

Institutional adoption will eventually require evaluation and implementation of:

- identity-provider integration
- SSO
- MFA
- RBAC and ABAC
- workspace isolation
- policy enforcement
- audit logging
- encryption at rest and in transit
- controlled data export
- institutional administration
- private deployment
- on-premise deployment
- controlled AI model selection/deployment
- data governance
- data residency
- integration allowlists and approval

This document does not claim that any of those requirements are implemented.

## 9. Institutional demonstration mode

An eventual institutional demonstration mode may present this conceptual path:

```text
Institution
  -> Department
  -> Workspace
  -> Project
  -> Engineering Model
  -> AI / Validation / Documentation
  -> Education / Research / Collaboration
```

A demonstration may show the information architecture and real live geometry kernel while marking every unimplemented institutional capability as:

```text
LIVE
COMING ONLINE
PLANNED
FUTURE
```

A demonstration must not imply real institutional identity, security, governance, deployment, procurement or partner integration.

## 10. Minimum architectural changes

Before implementing institutional backend features, the minimum safe changes are:

1. Add an explicit institutional-context field to the domain vocabulary and first-interaction model.
2. Separate context selection from authorization in the frontend and future backend contracts.
3. Wire first-interaction selections through context interfaces rather than direct localStorage writes.
4. Define stable domain types for `Organisation`, `OrganisationType`, `Workspace`, `Role`, `Capability`, `ExperienceProfile` and `Project`.
5. Keep the current geometry kernel and Tauri IPC seam unchanged.
6. Add route/screen metadata for institutional context without claiming backend connectivity.
7. Define a future policy/authorization seam before implementing real institutional permissions.
8. Add committed tests for context selection, persistence, and isolation before adding institutional backend work.
9. Retire the duplicate vanilla frontend runtime so there is one experience authority.
10. Keep security requirements documented separately from current demo behavior.

## 11. Explicit non-goals

This requirement does not authorize:

- a separate military product fork
- military visual redesign
- weapons or targeting capabilities
- claims about named organisations
- fake institutional security
- fake SSO/MFA/RBAC/ABAC
- production deployment
- procurement or accreditation claims
- replacing the Rust/OCCT kernel
- building XR or on-premise infrastructure now

## 12. Readiness verdict

| Area | Status |
|---|---|
| Product direction | CONFIRMED REQUIREMENT |
| Shared-platform principle | COMPATIBLE with current architecture |
| Institutional context in current model | PARTIAL; explicit React domain type and provider exist |
| Progressive discovery | PARTIAL; intent/experience/role/organisation/workspace flow updates live contexts |
| Organisation context selection | PARTIAL; first-interaction options persist organisation type |
| Institutional authorization | NOT IMPLEMENTED |
| Institutional security | NOT IMPLEMENTED |
| Education scaffolding | PRESENT; backend absent |
| Research/government/defence surfaces | SCAFFOLD/FUTURE only |
| Core geometry kernel impact | NONE REQUIRED |

**Next architectural action:** add route-level integration coverage for the full first-interaction flow, then retire the duplicate vanilla frontend runtime before implementing institutional backend or security features.
