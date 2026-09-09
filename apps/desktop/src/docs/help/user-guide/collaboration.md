# Collaboration

This guide covers collaboration features in ZylForge: sharing models, review
workflows, and approval chains.

## Overview

ZylForge supports team collaboration through shared projects, feature history review,
provenance tracking, and release certificates.

## Sharing Projects

### File-Based Sharing

ZylForge projects are stored as folders on disk. Share them via:

- Network drives.
- Cloud storage (OneDrive, Google Drive, Dropbox).
- Version control (Git).

### Export for Sharing

1. Click **File → Export Project as ZIP**.
2. Share the ZIP file.

## Feature History Review

Team members can review the feature history to understand the design:

1. Open the project.
2. Click through features in the feature panel.
3. View parameters, provenance, and engineering facts.

## Provenance Tracking

Each feature records who created it and how:

- **HumanAuthored**: Created by a human.
- **AiProposedAccepted**: AI proposed, human accepted.
- **AiProposedEdited**: AI proposed, human edited.
- **FullyAiAuthored**: Created by AI.

## Approval Chains

For regulated environments, ZylForge supports approval chains:

1. Author creates geometry.
2. Reviewer inspects and validates.
3. Approver signs the release certificate.

Each step is recorded in the audit trail.

## Release Certificates

Release certificates provide cryptographic proof of approval:

1. Author creates and validates geometry.
2. Approver signs with Ed25519 key.
3. QR code embedded for verification.

## Version Control

ZylForge projects work with Git:

```bash
git add my-project/
git commit -m "feat: add mounting holes"
git push
```

Feature history is stored as JSON, so diffs are readable.

## Communication

Use the AI assistant for team communication:

- Ask questions about the design.
- Request explanations of features.
- Propose changes.

## Best Practices

1. Use descriptive feature labels.
2. Add comments to explain design decisions.
3. Use version control for traceability.
4. Review feature history before approving.

## Related Articles

- [Projects](/help/user-guide/projects)
- [Exporting](/help/tutorials/exporting)
- [Provenance](/help/documentation/education)

## Media Placeholders

- `collaboration-sharing.png` — Project sharing dialog
- `collaboration-review.png` — Feature history review
- `collaboration-approval.png` — Approval chain
