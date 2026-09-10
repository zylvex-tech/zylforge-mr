# Institution Integration Seams

> ZylForge Education Platform — Where the mobile app connects to institutional infrastructure.
> Status: Architecture (no institution backend built). Date: 2026-09-10.

---

## 1. Purpose

This document defines the **integration seams** — the exact points where the mobile education app would connect to a future institution backend. These seams are designed as interfaces, not implementations, so that:

1. The mobile app works fully offline without any institution backend
2. When an institution backend exists, the connection points are pre-defined
3. No institution-specific logic leaks into the mobile app's core domain

---

## 2. Seam Architecture

```
┌─────────────────────────────────────────────────────────┐
│  MOBILE APP (this repository)                           │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐          │
│  │ Learning  │  │ Assessment│  │ Evidence  │          │
│  │ Progress  │  │ Engine    │  │ Store     │          │
│  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘          │
│        │              │              │                  │
│  ══════╪══════════════╪══════════════╪════ SEAM LINE   │
│        │              │              │                  │
│  ┌─────┴─────┐  ┌─────┴─────┐  ┌─────┴─────┐          │
│  │ SyncPort  │  │ GradePort │  │EvidPort   │          │
│  └───────────┘  └───────────┘  └───────────┘          │
└─────────────────────────────────────────────────────────┘
         │              │              │
         ▼              ▼              ▼
┌─────────────────────────────────────────────────────────┐
│  INSTITUTION BACKEND (future, not built)                │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐          │
│  │ Learner   │  │ Grading   │  │Compliance │          │
│  │ Service   │  │ Service   │  │ Service   │          │
│  └───────────┘  └───────────┘  └───────────┘          │
└─────────────────────────────────────────────────────────┘
```

---

## 3. Seam Definitions

### 3.1 SyncPort — Learner Progress Synchronisation

**Direction**: Mobile → Backend (push), Backend → Mobile (pull)

**Contract**:
```kotlin
interface SyncPort {
    /** Push local progress to the institution backend. Returns acknowledgement. */
    suspend fun pushProgress(progress: LearnerProgress): SyncResult

    /** Pull latest progress from the backend. Returns merged progress. */
    suspend fun pullProgress(learnerId: String): LearnerProgress?

    /** Check if the backend is reachable and authenticated. */
    suspend fun isAvailable(): Boolean
}
```

**Data Model**:
```kotlin
data class LearnerProgress(
    val learnerId: String,
    val pathProgress: Map<String, PathProgress>,
    val skillLevels: Map<String, Int>,
    val competencies: List<String>,
    val lastModified: Long,
    val hmacSignature: String
)
```

**Offline behaviour**: Progress accumulates locally. When `isAvailable()` returns true, `pushProgress()` sends the delta. Conflict resolution uses last-write-wins with manual override for instructors.

### 3.2 GradePort — Assessment Submission and Grading

**Direction**: Mobile → Backend (submit), Backend → Mobile (results)

**Contract**:
```kotlin
interface GradePort {
    /** Submit an assessment for grading. Returns submission ID. */
    suspend fun submitAssessment(submission: AssessmentSubmission): String

    /** Poll for grading result. Returns null if not yet graded. */
    suspend fun getGradingResult(submissionId: String): GradingResult?

    /** Get all pending results for a learner. */
    suspend fun getPendingResults(learnerId: String): List<GradingResult>
}
```

**Data Model**:
```kotlin
data class AssessmentSubmission(
    val submissionId: String,
    val learnerId: String,
    val assessmentId: String,
    val answers: List<Answer>,
    val artifactRefs: List<String>,
    val timestamp: Long,
    val hmacSignature: String
)

data class GradingResult(
    val submissionId: String,
    val score: Int,
    val passThreshold: Int,
    val passed: Boolean,
    val feedback: String,
    val gradedBy: String,
    val gradedAt: Long
)
```

**Offline behaviour**: Assessments that require automatic grading (quizzes) are graded locally. Assessments that require human grading are queued and submitted when connectivity is available.

### 3.3 EvidencePort — Evidence Attestation and Compliance

**Direction**: Mobile → Backend (submit), Backend → Mobile (verify)

**Contract**:
```kotlin
interface EvidencePort {
    /** Submit an evidence record for attestation. */
    suspend fun submitEvidence(evidence: EvidenceRecord): String

    /** Verify an existing evidence record's integrity. */
    suspend fun verifyEvidence(evidenceId: String): VerificationResult

    /** Get all evidence for a competency. */
    suspend fun getEvidenceForCompetency(competencyId: String, learnerId: String): List<EvidenceRecord>
}
```

**Data Model**:
```kotlin
data class EvidenceRecord(
    val id: String,
    val competencyId: String,
    val learnerId: String,
    val type: EvidenceType,
    val artifactRef: String,
    val timestamp: Long,
    val hmacSignature: String,
    val attestation: Attestation?
)

data class Attestation(
    val attestedBy: String,
    val attestedAt: Long,
    val signature: String
)
```

**Offline behaviour**: Evidence is stored and signed locally. Submission to the backend is deferred. The local HMAC signature ensures integrity even before backend attestation.

---

## 4. Authentication Seam

The mobile app does **not** require authentication to function. Authentication is only needed when connecting to an institution backend.

### 4.1 Auth Contract

```kotlin
interface InstitutionAuthProvider {
    /** Check if the user is authenticated with the institution. */
    suspend fun isAuthenticated(): Boolean

    /** Initiate authentication flow (opens browser or in-app flow). */
    suspend fun authenticate(): AuthResult

    /** Get the current auth token for API calls. */
    suspend fun getToken(): String?

    /** Sign out. */
    suspend fun signOut()
}
```

### 4.2 Auth Flow

1. User navigates to institution settings
2. User enters institution code (e.g., `NUC-ABUJA-001`)
3. App resolves institution URL from code
4. User authenticates via institution's identity provider (OAuth2 / SAML)
5. App stores auth token securely (EncryptedSharedPreferences)
6. All seam calls include the token in the `Authorization` header

### 4.3 Multi-Tenancy

A single device can be associated with multiple institutions (e.g., a student taking courses from two universities). The auth system supports multiple institution tokens, with the active institution selectable in settings.

---

## 5. Data Flow Patterns

### 5.1 Offline-First with Deferred Sync

```
User Action → Local Store → Sync Queue → (when online) → Backend
                                                    ↓
                                              Ack/Nack → Update Local
```

All user actions write to the local store immediately. A background sync queue processes pending items when connectivity is available.

### 5.2 Conflict Resolution

| Conflict Type | Resolution |
|---|---|
| Progress update | Last-write-wins (local timestamp) |
| Assessment submission | No conflict (submissions are immutable) |
| Evidence attestation | Backend attestation always wins |
| Skill level | Max(local, remote) |

### 5.3 Rate Limiting

All sync operations respect institution backend rate limits:
- Progress sync: max 1 request per 5 minutes
- Assessment submission: max 10 per hour
- Evidence submission: max 20 per hour

---

## 6. Security Model

### 6.1 Data in Transit

All communication with the institution backend uses TLS 1.3. Certificate pinning is enforced for known institution URLs.

### 6.2 Data at Rest

- Auth tokens: EncryptedSharedPreferences (Android Keystore-backed)
- Learner progress: DataStore (unencrypted, no sensitive data)
- Evidence artifacts: App-private storage (no external access)
- HMAC signatures: Computed with per-learner keys derived from the auth token

### 6.3 Privacy

- No learner data is sent to the backend without explicit user action (sync or submission)
- The app does not track analytics or telemetry
- Institution admins cannot read local data; they only see submitted artifacts

---

## 7. API Surface (Future Backend)

These are the REST endpoints the backend would expose. They are **not implemented** — they define the contract the mobile app expects.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/progress/sync` | Push/pull learner progress |
| `POST` | `/api/v1/assessments/submit` | Submit assessment |
| `GET` | `/api/v1/assessments/{id}/result` | Get grading result |
| `POST` | `/api/v1/evidence/submit` | Submit evidence |
| `GET` | `/api/v1/evidence/{id}/verify` | Verify evidence |
| `GET` | `/api/v1/learner/{id}/competencies` | List competencies |
| `GET` | `/api/v1/institution/{code}/config` | Get institution config |

---

## 8. Current State

| Component | Status |
|---|---|
| SyncPort interface | **DEFINED** (this document) |
| GradePort interface | **DEFINED** (this document) |
| EvidencePort interface | **DEFINED** (this document) |
| InstitutionAuthProvider interface | **DEFINED** (this document) |
| Implementation | **NOT BUILT** |
| Institution backend | **NOT BUILT** |
| API server | **NOT BUILT** |

The mobile app functions fully without any of these implementations. The seams exist as documented interfaces for future integration.

---

## 9. Governance Console (Desktop Reference)

The ZylForge desktop application has a Governance Console at `/app/institution` that provides:
- Workshop RBAC (policy.rs)
- Audit chain (audit.rs)
- HMAC-keyed from OS credential vault

The mobile app's institution integration would eventually connect to the same backend that serves the desktop Governance Console, but the mobile app does not embed the governance logic directly.
