# Commercial & Entitlement Model

> ZylForge Education Platform — Product tiers, free/paid boundaries, and entitlement architecture.
> Status: Architecture (no payments implemented). Date: 2026-09-10.

---

## 1. Guiding Principles

1. **Free tier must be genuinely useful** — not a crippled demo
2. **Paywalls never block core learning** — they unlock depth, breadth, and proof
3. **Institutions pay for control** — not for content students can get free
4. **No payments before platform contracts are approved** — per directive

---

## 2. Product Tiers

### 2.1 Tier Overview

> **All prices below are ILLUSTRATIVE / PROPOSED ONLY.** No prices are approved for production.
> Future pricing must be server-controlled with support for currency, region, store/channel,
> billing period, tax handling, promotions, institution contracts, effective dates, and plan version.
> Do NOT hard-code any price into product logic.

| Tier | Illustrative Price | Target | Content Access | Assessments | Evidence | Offline |
|---|---|---|---|---|---|---|
| **Free** | $0 | Self-learners, students exploring | 1 full path overall | Quizzes only | Basic (local only) | Full |
| **Individual** | ~$10/mo (illustrative) | Serious learners, career builders | All paths, all domains | Full (quizzes + practicals) | Full (signed + portable) | Full |
| **Institution** | Per-seat (illustrative) | Universities, training centres | Custom curriculum, all domains | Full + instructor grading | Full + institutional attestation | Full |
| **Enterprise** | Custom | Companies, government, military | Custom content, all domains | Full + compliance reporting | Full + audit trail | Full |

### 2.2 Free Tier — "Learn"

**What's included:**
- 1 complete learning path overall (currently: "CAD Fundamentals" in Mechanical)
- All demonstrations and exercises within the free path
- 3D viewport with all 23 operations (6 geometry + 17 educational preview)
- Quiz-based assessments (automatic grading)
- Local progress tracking
- Local evidence collection (HMAC-signed, not portable)
- Full offline capability
- Light and dark themes
- Sovereign mode (no network)

**What's NOT included:**
- Additional learning paths (require Individual or above)
- Practical assessments (require Individual or above)
- Portable evidence export (require Individual or above)
- Instructor feedback (require Institution or above)
- Custom curriculum (require Institution or above)

**Why this is genuinely useful:**
A self-learner can complete an entire foundational path (e.g., 40+ hours of content), explore 3D geometry using the 6 Three.js geometry preview operations, take quizzes to verify understanding, and collect local evidence of their work. They can learn offline on a bus, in a village without internet, or in a sovereign environment.

### 2.3 Individual Tier — "Practice + Prove"

**Everything in Free, plus:**
- All learning paths across all domains
- Practical assessments (submit work for automatic + peer review)
- Portable evidence records (exportable, verifiable)
- Skill level tracking with detailed analytics
- Priority access to new content
- Personalised learning recommendations

**What's NOT included:**
- Instructor grading
- Custom curriculum
- Compliance reporting
- Multi-seat management

### 2.4 Institution Tier — "Control + Compliance"

**Everything in Individual, plus:**
- Custom curriculum authoring (institution creates their own paths/courses)
- Instructor dashboard (view all students, grade submissions, provide feedback)
- Institutional attestation (evidence signed by the institution, not just the learner)
- Compliance reporting (completion rates, competency gaps, audit exports)
- Multi-seat management (enrol, unenrol, transfer students)
- Branding (institution logo, colour accent)
- SCORM/LTI export (for integration with existing LMS)
- Bulk content download for offline labs

**Pricing model:**
- Per-seat annual licence
- Volume discounts at 100, 500, 1000+ seats
- Government/NGO pricing available
- No per-content charges

### 2.5 Enterprise Tier — "Deploy + Govern"

**Everything in Institution, plus:**
- Custom content development (Zylvex team creates domain-specific content)
- On-premise deployment option
- Air-gapped deployment (no internet required at all)
- Custom integrations (PLM, ERP, HR systems)
- Dedicated support
- SLA guarantees
- Custom competency frameworks aligned to job roles

**Pricing model:**
- Custom quote based on deployment size and requirements
- Annual support contract

---

## 3. Entitlement Architecture

### 3.1 Entitlement Storage

Entitlements are stored locally on the device. There is no cloud entitlement server (yet).

```kotlin
data class Entitlement(
    val tier: Tier,
    val activatedAt: Long,
    val expiresAt: Long?,       // null = lifetime
    val institutionCode: String?, // null = individual
    val features: Set<Feature>,
    val signature: String        // HMAC-SHA256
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
    AIR_GAP_DEPLOYMENT
}
```

### 3.2 Entitlement Check Flow

```
User taps locked path
  → Check local entitlement
  → If entitled: unlock content
  → If not entitled: show upgrade prompt
  → Upgrade flow: show pricing, collect payment (future)
  → On success: store entitlement locally
```

### 3.3 Default Entitlement

Every installation starts with the FREE tier entitlement:

```kotlin
val defaultEntitlement = Entitlement(
    tier = Tier.FREE,
    activatedAt = System.currentTimeMillis(),
    expiresAt = null,
    institutionCode = null,
    features = emptySet(),  // Free tier has no extra features
    signature = "..."       // Self-signed HMAC
)
```

### 3.4 Entitlement Signing

Entitlements are signed with an HMAC key to prevent local tampering:

- **Free tier**: Signed with a device-local key (prevents casual editing, not determined tampering)
- **Individual tier**: Signed with a Zylvex-controlled key (provisioned after payment)
- **Institution tier**: Signed with the institution's key (provisioned during onboarding)
- **Enterprise tier**: Signed with a deployment-specific key

For the current implementation (Free tier only), the entitlement is hardcoded and always present.

---

## 4. Content Gating Model

### 4.1 What's Gated vs. What's Free

| Content | Free | Individual | Institution |
|---|---|---|---|
| First learning path (one overall) | ✅ | ✅ | ✅ |
| Additional learning paths | ❌ | ✅ | ✅ |
| All demonstrations | ✅ (free paths) | ✅ | ✅ |
| All exercises | ✅ (free paths) | ✅ | ✅ |
| Quiz assessments | ✅ | ✅ | ✅ |
| Practical assessments | ❌ | ✅ | ✅ |
| 3D viewport (all 23 ops) | ✅ | ✅ | ✅ |
| Local progress tracking | ✅ | ✅ | ✅ |
| Portable evidence | ❌ | ✅ | ✅ |
| Instructor dashboard | ❌ | ❌ | ✅ |
| Custom curriculum | ❌ | ❌ | ✅ |
| Compliance reports | ❌ | ❌ | ✅ |

### 4.2 Gating Implementation

Gating is checked at the UI layer, not the domain layer. The domain layer always returns full data; the UI layer decides what to display based on entitlements.

```kotlin
// In the UI layer
val isPathAvailable = entitlement.tier >= path.requiredTier

if (isPathAvailable) {
    PathContent(path)
} else {
    LockedPathCard(path, onUpgrade = { showUpgradeFlow() })
}
```

This means:
- The content is never downloaded if it's gated (saves bandwidth and storage)
- The gating is a UI concern, not a security concern (content is not DRM-protected)
- A determined user could bypass the gate, but the free tier is useful enough that most won't bother

---

## 5. Payment Integration (Future)

### 5.1 Payment Methods

| Method | Region | Status |
|---|---|---|
| Google Play Billing | Global | **Not implemented** |
| Stripe | Global (web) | **Not implemented** |
| Bank transfer | Nigeria, Africa | **Not implemented** |
| USSD | Nigeria | **Not implemented** |
| Institution invoice | Global | **Not implemented** |

### 5.2 Payment Flow (Future)

```
User taps "Upgrade"
  → Show pricing screen
  → User selects plan
  → Payment processor handles transaction
  → On success: provision entitlement
  → Entitlement stored locally
  → Content unlocked
```

### 5.3 Purchasing Power Parity (ILLUSTRATIVE ONLY)

> PPP adjustments are proposed illustrations, not approved production pricing.
> Actual PPP pricing will be server-controlled and must NOT be inferred solely from device locale.

The pricing model supports PPP adjustments:
- Adjustments are determined by the server-controlled catalogue, not the device
- Regions and discount levels are illustrative and subject to approval
- Do NOT infer purchasing region solely from Android device locale

---

## 6. Institutional Pricing

### 6.1 Per-Seat Model (ILLUSTRATIVE ONLY)

> These prices are proposed illustrations, not approved production prices.

| Seats | Illustrative Annual Price per Seat | Discount |
|---|---|---|
| 1-99 | ~$50 | Base |
| 100-499 | ~$40 | ~20% |
| 500-999 | ~$30 | ~40% |
| 1000+ | Custom | Negotiated |

### 6.2 Government/NGO Pricing (ILLUSTRATIVE ONLY)

> These discount levels are proposed illustrations, not approved production pricing.
> Actual discounts will be determined by platform contracts and institutional agreements.

- Government institutions: significant discount (illustrative: ~50%)
- NGOs and non-profits: significant discount (illustrative: ~70%)
- Verified student organisations in LDCs: potential free access (subject to policy)

### 6.3 Licensing Model

- Annual licence, renewable
- Seats are transferable (student leaves, seat goes to new student)
- No per-content charges (all content included in institution tier)
- Custom content development billed separately

---

## 7. Revenue Model Summary

| Revenue Stream | Tier | Description |
|---|---|---|
| Subscriptions | Individual | Monthly recurring revenue |
| Seat licences | Institution | Annual recurring revenue |
| Custom deployment | Enterprise | Project-based revenue |
| Content development | Enterprise/Institution | Service revenue |
| Certification exams | Individual (future) | Per-exam revenue |

---

## 8. Current State

| Component | Status |
|---|---|
| Free tier entitlement | **IMPLEMENTED** (hardcoded, always active) |
| Individual tier | **NOT IMPLEMENTED** |
| Institution tier | **NOT IMPLEMENTED** |
| Enterprise tier | **NOT IMPLEMENTED** |
| Payment integration | **NOT IMPLEMENTED** |
| Content gating | **NOT IMPLEMENTED** (all content currently accessible) |
| PPP pricing | **NOT IMPLEMENTED** |
| Entitlement signing | **NOT IMPLEMENTED** (free tier doesn't need it) |

The current app ships as a fully free application with all content accessible. No paywalls, no upgrade prompts, no payment flows. The architecture is documented here for future implementation when the commercial model is activated.
