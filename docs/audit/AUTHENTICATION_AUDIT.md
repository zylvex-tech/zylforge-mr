# ZylForge Authentication Audit

**Date:** 2026-08-17  
**Authority:** `AUTHORITATIVE_CONTINUATION_AUDIT.md`

| Area | Status | Evidence |
|---|---|---|
| Sign in | SCAFFOLD | `apps/desktop/src/components/SignIn.tsx` simulates success and writes localStorage |
| Sign up | SCAFFOLD | `SignUp.tsx` simulates registration |
| Forgot password | SCAFFOLD | simulated request |
| Email verification | SCAFFOLD | simulated verification |
| SSO/social auth | SCAFFOLD | no provider/backend |
| Authentication context | DEMO STATE | localStorage-backed simulated identity |
| Experience independence | PARTIAL | separate context/key exists, but discovery does not update live context setters |
| Workspace state | DEMO STATE | localStorage-backed context |
| Role state | DEMO STATE | localStorage-backed context |
| Capability state | DEMO STATE | localStorage-backed context |
| Guest data | PARTIAL | browser-local persistence only |
| Guest migration | NOT IMPLEMENTED | `migrateToUser()` marks completed without backend transfer |
| Server-side auth/RBAC | NOT PRESENT | no backend authority in this repository |
| Encryption/audit logging | NOT IMPLEMENTED | localStorage and no security event store |

## Blocking findings

1. `SignIn.tsx` and `SignUp.tsx` bypass `AuthenticationContext` and write `zylforge-auth` directly.
2. Local storage is not an authentication or authorization boundary.
3. Role/capability selections are not enforced by a server.
4. Terms and Privacy links point to routes not declared in `App.tsx`.

This is acceptable only as explicitly labelled demo scaffolding, not as production authentication.

## Institutional direction

Institutional context is now a formal product requirement, but it is separate from authorization. See `docs/architecture/INSTITUTIONAL_CONTEXT_ARCHITECTURE.md`. Future SSO, MFA, RBAC/ABAC, workspace isolation, audit logging, encryption, private deployment, controlled AI deployment, data governance and residency are documented future requirements only.
