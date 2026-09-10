# ZylForge Education — Identity Architecture

> Contracts and interfaces for the unified ZylForge identity model.
> **Status: ARCHITECTURE ONLY / NOT IMPLEMENTED.** No identity code exists in the Android app. Date: 2026-09-10.

---

## 1. Guiding Principle

**ONE ZYLForge ID.** A single identity per person, with multiple simultaneous roles and memberships.

Do not create an Android-only identity silo. The identity model must work across mobile, desktop, and web.

---

## 2. Core Entities

### 2.1 Identity

```kotlin
/**
 * Root identity entity. One per person.
 * Created on first registration (mobile: local-only initially; future: cloud-backed).
 */
data class ZylForgeIdentity(
    val id: String,              // Globally unique identity ID
    val createdAt: Long,         // Unix timestamp
    val status: IdentityStatus,  // ACTIVE, SUSPENDED, DELETED
    val person: Person,
    val roles: List<Role>,
    val memberships: List<Membership>,
    val entitlements: List<Entitlement>,
)

enum class IdentityStatus { ACTIVE, SUSPENDED, DELETED }
```

### 2.2 Person

```kotlin
/**
 * The human behind the identity. Minimal PII; extended profile is optional.
 */
data class Person(
    val displayName: String,
    val email: String?,          // Optional; required only for cloud features
    val phone: String?,          // Optional
    val locale: String,          // BCP 47 tag (e.g., "en-NG", "fr-FR")
    val timezone: String,        // IANA timezone
    val avatarRef: String?,      // Path to avatar image
)
```

### 2.3 Role

```kotlin
/**
 * A role a person holds. A person may have multiple simultaneous roles.
 */
data class Role(
    val id: String,
    val type: RoleType,
    val grantedAt: Long,
    val grantedBy: String?,      // null = self-declared
    val expiresAt: Long?,        // null = no expiry
)

enum class RoleType {
    LEARNER,
    STUDENT,
    EDUCATOR,
    INSTITUTION_ADMIN,
    PROFESSIONAL,
    CREATOR,
    COMPANY_MEMBER,
    // Future: CUSTOM (for institution-defined roles)
}
```

### 2.4 Organization

```kotlin
/**
 * An institution, company, or training centre.
 */
data class Organization(
    val id: String,
    val name: String,
    val type: OrganizationType,  // UNIVERSITY, POLYTECHNIC, TRAINING_CENTRE, COMPANY, GOVERNMENT, NGO
    val code: String,            // Human-readable code (e.g., "NUC-ABUJA-001")
    val country: String,         // ISO 3166-1 alpha-2
    val config: OrganizationConfig,
)

data class OrganizationConfig(
    val logoRef: String?,
    val accentColor: String?,    // Hex color for branding
    val lmsIntegration: LmsIntegration?,
    val ssoProvider: SsoProvider?,
)

enum class LmsIntegration { NONE, SCORM, LTI, CUSTOM }
enum class SsoProvider { NONE, OIDC, SAML, CUSTOM }
```

### 2.5 Membership

```kotlin
/**
 * A person's association with an organization. A person may have multiple memberships.
 */
data class Membership(
    val id: String,
    val identityId: String,
    val organizationId: String,
    val roles: List<Role>,       // Roles within this organization
    val joinedAt: Long,
    val status: MembershipStatus,
    val cohortIds: List<String>, // Cohorts this person belongs to
)

enum class MembershipStatus { ACTIVE, INACTIVE, GRADUATED, TRANSFERRED }
```

### 2.6 Cohort

```kotlin
/**
 * A group of learners within an organization (class, batch, section).
 */
data class Cohort(
    val id: String,
    val organizationId: String,
    val name: String,
    val description: String?,
    val pathIds: List<String>,   // Learning paths assigned to this cohort
    val educatorIds: List<String>,
    val startDate: Long?,
    val endDate: Long?,
)
```

### 2.7 Entitlement

```kotlin
/**
 * What this identity is entitled to access.
 * See COMMERCIAL_ENTITLEMENT_MODEL.md for tier definitions.
 */
data class Entitlement(
    val id: String,
    val identityId: String,
    val tier: Tier,
    val features: Set<Feature>,
    val activatedAt: Long,
    val expiresAt: Long?,        // null = lifetime
    val organizationId: String?, // null = individual entitlement
    val signature: String,       // HMAC-SHA256
)

enum class Tier { FREE, INDIVIDUAL, INSTITUTION, ENTERPRISE }
enum class Feature {
    ALL_PATHS,
    PRACTICAL_ASSESSMENTS,
    PORTABLE_EVIDENCE,
    INSTRUCTOR_GRADING,
    CUSTOM_CURRICULUM,
    COMPLIANCE_REPORTING,
    BRANDING,
    AIR_GAP_DEPLOYMENT,
}
```

---

## 3. Authentication Flow (Future)

### 3.1 Local-First (Current)

- No authentication required to use the app
- Identity is created locally on first launch
- All data stored locally (DataStore)
- HMAC signatures use device-local keys

### 3.2 Cloud Authentication (Future)

```
User initiates cloud feature (sync, evidence export, etc.)
  → Check if cloud identity exists
  → If not: prompt registration (email/phone verification)
  → Authenticate (OAuth2/OIDC)
  → Link local identity to cloud identity
  → Provision cloud-backed identity ID
```

### 3.3 Institution SSO (Future)

```
User enters institution code
  → App resolves institution URL from code
  → User authenticates via institution's IdP (OAuth2/SAML)
  → App receives auth token
  → Link institution identity to ZylForge identity
  → Create membership with institution roles
```

**Critical:** Institution SSO federates TO the ZylForge identity. It does NOT replace it.

---

## 4. Multi-Tenancy

A single device can be associated with multiple institutions:
- A student taking courses from two universities
- A professional with company training and personal learning
- An educator teaching at multiple institutions

Each institution association is a separate `Membership`. The active institution is selectable in settings.

---

## 5. Privacy & Security

### 5.1 Data Minimization

- PII is minimal (display name, optional email/phone)
- No biometric data stored
- No location tracking
- No analytics or telemetry

### 5.2 Storage

| Data | Storage | Encryption |
|---|---|---|
| Identity | DataStore (local) | None (no sensitive PII) |
| Auth tokens | EncryptedSharedPreferences | Android Keystore-backed |
| HMAC keys | Android Keystore | Hardware-backed (if available) |
| Evidence artifacts | App-private storage | No external access |

### 5.3 Federation

- Institution SSO tokens stored in EncryptedSharedPreferences
- Multiple institution tokens supported simultaneously
- Token refresh handled automatically
- Token revocation clears associated memberships

---

## 6. Current State

| Component | Status |
|---|---|
| Local identity creation | **IMPLEMENTED** (implicit via DataStore) |
| Cloud identity | **NOT IMPLEMENTED** |
| Cloud authentication | **NOT IMPLEMENTED** |
| Institution SSO | **NOT IMPLEMENTED** |
| Multi-tenancy | **NOT IMPLEMENTED** (architecture only) |
| Entitlement signing | **NOT IMPLEMENTED** (free tier hardcoded) |

The mobile app functions fully without any cloud identity. The contracts defined here are for future integration.
