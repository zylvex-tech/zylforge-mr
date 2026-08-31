# ZylForge Product Sequencing Plan

## Objective

Turn the current ZylForge MR foundation into a credible, installable engineering product before expanding into AI, education, institutional SaaS, collaboration, or XR. The sequence below is ordered by user value, technical dependency, and risk.

## The Seven Product Categories

### 1. Product Foundation and Trust

This is the release gate. Stabilize the Rust/OCCT kernel, Tauri IPC contracts, project/file lifecycle, error handling, telemetry boundaries, packaging, and honest capability labels.

**Exit criteria:** a clean install can open a STEP file, display verified geometry, select topology, show errors clearly, and preserve local project state.

### 2. Engineering Workbench

Complete the core daily workflow: model tree, viewport, inspector, validation results, file/project panel, status bar, command palette, keyboard behavior, and settings.

**Exit criteria:** an engineer can import, inspect, validate, and export a model without placeholder controls or dead-end screens.

### 3. Identity, Accounts, and Secure Sync Boundary

Introduce authentication only when there is a real server boundary. Keep local/offline identity separate from hosted account identity. Add session lifecycle, email verification, password reset, device/session management, authorization roles, and encrypted secrets handling.

**Exit criteria:** users can understand whether they are offline-local or cloud-authenticated, and no security claim relies on localStorage or a hardcoded credential.

### 4. AI-Assisted Engineering

Replace mock AI with an explicit provider boundary. Start with auditable workflows: intent capture, structured proposal, deterministic kernel validation, explainable result, and refusal when confidence or capability is insufficient.

**Exit criteria:** every AI result is traceable to a provider/runtime response and verified by deterministic engineering logic before it is presented as actionable.

### 5. Collaboration and Project Cloud

Add hosted projects, encrypted sync, conflict handling, comments, presence, sharing, audit history, and project-level permissions after identity exists.

**Exit criteria:** two authenticated users can safely collaborate on a project without weakening offline behavior or kernel correctness.

### 6. Education and Institutional Workflows

Build education as a focused vertical: courses, assignments, assessments, competencies, portfolios, instructor review, institution administration, and licensing.

**Exit criteria:** an institution can run one complete learning workflow using real persistence and role-based authorization.

### 7. Ecosystem, XR, and External Integrations

Only after the core product is dependable: plugin SDK, MCP integrations, CAD/manufacturing connectors, XR views, marketplace, and advanced external engines.

**Exit criteria:** extensions are versioned, sandboxed, permissioned, and cannot compromise the core geometry or user data.

## Immediate Order

1. Finish Category 1 and package a trustworthy Release 0.1.
2. Finish Category 2 as the primary product mission.
3. Establish the hosted identity and email foundation from Category 3.
4. Build one real AI vertical slice in Category 4.
5. Expand to collaboration, education, and ecosystem only after those gates pass.

## Brand and Media Track

Brand work runs alongside Categories 1 and 2 but must not obscure capability gaps.

- Create a vector-first ZylForge Desktop mark with a compact app icon, monochrome version, six-theme-safe version, and wordmark.
- Add a short launch animation for the desktop shell and restrained page transitions for engineering, learning, and settings surfaces.
- Produce media that demonstrates actual workflows: STEP import, topology selection, validation, and project history.
- Prefer recorded product interaction and real geometry over generic futuristic artwork.
- Store source assets and usage rights in `media-assets/` with an asset manifest.

## Email Identity Set

Register these addresses on the hosted domain, with aliases where possible:

- `hello@zylforge.com` - general contact
- `support@zylforge.com` - customer support
- `security@zylforge.com` - security reports
- `privacy@zylforge.com` - privacy requests
- `billing@zylforge.com` - subscriptions and invoices
- `partnerships@zylforge.com` - institutional and integration conversations
- `no-reply@zylforge.com` - transactional email sender only

Use a real mailbox for human-facing addresses and a verified transactional provider for `no-reply`. Do not use personal inboxes for production support or security reports.

## Authentication Decision

Use a hosted identity provider or a properly isolated server-side auth service for web/cloud accounts. Do not build production auth in the desktop renderer, do not treat localStorage as a security boundary, and do not share cPanel credentials in chat. Deployment access should use a scoped temporary account or API token with 2FA and rotation.

## Definition of Done

- No feature is represented as live until its backend and failure behavior exist.
- Every category has focused tests and a manual end-to-end workflow.
- The desktop app remains useful offline.
- The hosted site never claims capabilities the installed product cannot demonstrate.
- Branding, screenshots, and animation are derived from real product behavior.
