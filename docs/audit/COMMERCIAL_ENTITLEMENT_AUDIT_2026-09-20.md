# COMMERCIAL ENTITLEMENT AUDIT

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | Hypothesis validation — no entitlement system exists in code |

---

## 1. HYPOTHESIS: Tiered Commercial Model

| Tier | Code Evidence | Status | Gap |
|---|---|---|---|
| **Individual** | Local app works unauthenticated | 🟢 Functional | None for basic access |
| **Professional** | No tier differentiation in code | 🔴 Absent | Entire entitlement system |
| **Enterprise** | No tier differentiation in code | 🔴 Absent | Entire entitlement system |
| **Education & Research** | Education screens exist; no entitlement gating | 🟡 Stub | Gating, licensing, verification |
| **Institution** | Institution module exists; no entitlement gating | 🟡 Stub | Multi-tenant, licensing, billing |
| **Early Access** | `earlyaccess@zylforge.com` mailbox NOT verified | 🟠 Unverified | Mailbox verification |
| **Startup programme** | No code | 🔴 Absent | Entire programme |
| **Community/Maker** | No code | 🔴 Absent | Entire programme |
| **AERI-sponsored** | No code | 🔴 Absent | Entire programme |

---

## 2. CURRENT STATE: UNLICENSED SINGLE-USER APP

The ZylForge desktop app runs identically for all users. There is:

- **No license key system**
- **No feature gating**
- **No usage limits**
- **No trial period**
- **No activation/deactivation**
- **No seat management**
- **No role-based access control** (beyond institution module stubs)

### What Exists
- Windows Credential Manager integration for AI provider secrets
- Institution module with roles and audit (local-only, no multi-tenant)
- Academic integrity system (4 tiers) — but this is feature-level, not access-level

### What Doesn't Exist
- License validation
- Feature entitlement checking
- Usage tracking/billing
- Trial management
- Subscription management
- Seat/license management
- Activation servers
- Offline license validation

---

## 3. COMPETITIVE LANDSCAPE

### SolidWorks
- Free student edition (12-month license, .edu email required)
- Commercial licenses: $3,995–$7,995/year
- Startups: Through partner programmes

### Autodesk
- Free educational access (institution-verified)
- Commercial: $1,775–$5,500/year (varies by product)
- Startups: Up to 3 years free

### ZylForge (Hypothesis)
- Individual: Free tier with limitations
- Professional: Paid tier with full features
- Enterprise: Team licensing
- Education: Institution-verified free access
- Institution: Multi-tenant deployment
- Early Access: Pre-launch access
- Startup: Discounted/free for qualifying startups
- Community/Maker: Free for non-commercial use
- AERI-sponsored: Free for AERI programme participants

---

## 4. RECOMMENDATIONS

### For the 20–30 September Execution Master Prompt

1. **Do not build a licensing system yet.** The product is not stable enough for commercial deployment.

2. **Do verify `earlyaccess@zylforge.com` mailbox.** This is a simple but critical step for launch readiness.

3. **Do not claim tiered pricing until tiers are implemented.** No tier differentiation exists in code.

4. **Focus on the core product first.** Licensing can be added once the product works end-to-end.

5. **Design the entitlement system architecture** so it can be implemented cleanly later:
   - Feature flags (local)
   - License validation (local + online)
   - Usage tracking (local + cloud)
   - Role-based access (institution)

---

## 5. ENTITLEMENT SYSTEM ARCHITECTURE (Future)

### Components Needed

| Component | Purpose | Priority |
|---|---|---|
| Feature flags | Enable/disable features per tier | P1 (when tiers defined) |
| License key system | Validate purchased licenses | P1 (when commercial launch planned) |
| Usage tracking | Track feature usage for billing | P2 (when billing needed) |
| Activation server | Online license validation | P2 (when online validation needed) |
| Offline license validation | Work without internet | P2 (when offline mode needed) |
| Seat management | Manage team licenses | P3 (when enterprise features needed) |

### Implementation Approach

1. **Start with feature flags** — Simple `#[cfg(feature = "pro")]` or runtime config
2. **Add license validation** — Key-based, offline-first
3. **Add usage tracking** — Local logs, optional cloud sync
4. **Add activation server** — When online validation is needed
5. **Add seat management** — When enterprise features are needed

---

## 6. EARLY ACCESS MAILBOX

**Status:** NOT VERIFIED

**Action required:** Verify `earlyaccess@zylforge.com` mailbox delivery.

**Evidence:** No verification found in repository or documentation.

**Impact:** Cannot accept early access signups. Critical for launch readiness.
