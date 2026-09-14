# ZylForge Tutorial — Global Deployment Manual

**Version**: 1.1.0
**Date**: 2026-09-14
**Status**: Step-by-step manual for deploying ZylForge globally

---

## Table of Contents

1. [Google Play Store Deployment](#1-google-play-store-deployment)
2. [Apple App Store Deployment](#2-apple-app-store-deployment)
3. [Firebase Project Setup](#3-firebase-project-setup)
4. [Domain & Website Setup](#4-domain--website-setup)
5. [Forum & Community Platform](#5-forum--community-platform)
6. [Content Delivery Network](#6-content-delivery-network)
7. [API Backend for User Accounts](#7-api-backend-for-user-accounts)
8. [Localization Framework](#8-localization-framework)
9. [Accessibility Compliance](#9-accessibility-compliance)
10. [Privacy Policy & Terms](#10-privacy-policy--terms)
11. [Marketing & Launch Strategy](#11-marketing--launch-strategy)

---

## 1. Google Play Store Deployment

### Step 1: Create a Google Play Developer Account
1. Go to [play.google.com/console](https://play.google.com/console)
2. Pay the one-time $25 registration fee
3. Complete identity verification (may take 2–3 days)

### Step 2: Prepare Store Listing
You need:
- **App name**: ZylForge Tutorial (max 30 characters)
- **Short description**: "AI-powered engineering CAD education" (max 80 characters)
- **Full description**: (max 4,000 characters — use the app description from the report)
- **Screenshots**: Minimum 2, recommended 8 (phone), 2 (tablet), 2 (TV), 2 (Wear OS if applicable)
- **Feature graphic**: 1024 × 500 px PNG
- **App icon**: 512 × 512 px PNG (use the `zylforge_logo.png` provided)
- **Privacy policy URL**: Required (see section 10)

### Step 3: Upload the APK
1. Build a signed release APK: `./gradlew assembleRelease`
2. Zipalign: `zipalign -f 4 app-release.apk app-release-aligned.apk`
3. Sign with apksigner: `apksigner sign --ks zylforge-release.keystore ...`
4. Upload to Play Console → Production → Create new release

### Step 4: Complete the Content Rating
1. Go to Play Console → App content → Content rating
2. Fill out the IARC questionnaire (educational app, no violence, no mature content)
3. Expected rating: **Everyone** or **Everyone 10+**

### Step 5: Set Pricing & Distribution
1. Free or paid (recommended: free with PRO/ENTERPRISE in-app purchases)
2. Select countries (recommended: worldwide)
3. Confirm compliance with US export laws

### Step 6: Submit for Review
- Google reviews take 1–3 days for new apps
- Fix any policy violations flagged during review
- Once approved, the app goes live

### Required Product IDs (for in-app purchases)
- `zylforge_pro_monthly` — PRO monthly subscription
- `zylforge_pro_yearly` — PRO yearly subscription
- `zylforge_enterprise_monthly` — ENTERPRISE monthly subscription
- `zylforge_enterprise_yearly` — ENTERPRISE yearly subscription

Set these up in Play Console → Monetize → Subscriptions.

---

## 2. Apple App Store Deployment

### Requirements
- A Mac with Xcode installed
- Apple Developer Program membership ($99/year)
- An iOS version of the app (requires Tauri iOS target or React Native/Flutter rewrite)

### Step 1: Set Up Apple Developer Account
1. Go to [developer.apple.com](https://developer.apple.com)
2. Enroll in the Apple Developer Program ($99/year)
3. Complete identity verification

### Step 2: Build for iOS
The current app is Android-only. To deploy on iOS:
1. Use Tauri v2 with iOS target (if the Tauri bridge is ready)
2. OR rebuild as a React Native / Flutter app (significant effort)
3. OR use Capacitor to wrap the web version

### Step 3: App Store Connect
1. Go to [appstoreconnect.apple.com](https://appstoreconnect.apple.com)
2. Create a new app
3. Fill in: name, description, screenshots, category (Education)
4. Upload the build via Xcode
5. Submit for review (takes 1–7 days)

### Step 4: In-App Purchases
Set up subscription products in App Store Connect → In-App Purchases with the same product IDs as Google Play.

---

## 3. Firebase Project Setup

### Step 1: Create Firebase Project
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click "Add project"
3. Name: "ZylForge Tutorial"
4. Enable Google Analytics (recommended)

### Step 2: Add Android App
1. Click "Add app" → Android
2. Package name: `com.zylvex.zylforgetutorial`
3. Download `google-services.json`
4. Place it in `app/` directory (already done if you have it)

### Step 3: Enable Firebase Services
- **Authentication**: Enable Email/Password and Google Sign-In
- **Analytics**: Track screen views, events, user engagement
- **Crashlytics**: Monitor crashes and ANRs
- **Cloud Messaging**: Push notifications for streak reminders, new content

### Step 4: Configure in the App
The app already has Firebase Auth dependency. To enable:
1. Ensure `google-services.json` is in `app/`
2. The `FirebaseAuthService` will automatically activate
3. The `DemoAuthService` fallback is used when Firebase is not configured

---

## 4. Domain & Website Setup

### Step 1: Register Domain
- Recommended: `zylforge.com` or `zylvex.com/zylforge`
- Register at Namecheap, Google Domains, or Cloudflare

### Step 2: Set Up Website
Create a landing page with:
- App description and screenshots
- Download links (Google Play, App Store)
- Feature highlights
- Pricing page (FREE / PRO / ENTERPRISE)
- Documentation / Help center
- Blog (for SEO and content marketing)
- Contact / Support page

### Step 3: Set Up Email
- `support@zylforge.com` — user support
- `hello@zylforge.com` — general inquiries
- `press@zylforge.com` — media inquiries

### Step 4: Set Up DNS
- A record → website hosting IP
- MX records → email provider (Google Workspace, Zoho, etc.)
- CNAME → CDN (if using Cloudflare)

---

## 5. Forum & Community Platform

### Option A: GitHub Discussions (Recommended for launch)
1. Create a GitHub repository: `github.com/zylvex-tech/zylforge-tutorial`
2. Enable Discussions in repo settings
3. Create categories: General, Feature Requests, Bug Reports, Show & Tell, Q&A
4. Add a link to Discussions in the app's Settings screen

### Option B: Discord Server
1. Create a Discord server: "ZylForge Community"
2. Channels: #general, #feature-requests, #bug-reports, #show-your-work, #help, #announcements
3. Add a Discord invite link in the app
4. Use a bot (MEE6, Carl-bot) for moderation

### Option C: Self-Hosted Forum (Discourse)
1. Deploy Discourse on a VPS (DigitalOcean, Linode)
2. Domain: `community.zylforge.com`
3. Configure SSO with your user accounts
4. Categories: Engineering, CAD, Materials, Manufacturing, Feedback

### Integration in App
Add a "Community" section to Settings with links to:
- GitHub Discussions
- Discord server
- Website blog

---

## 6. Content Delivery Network

### Recommended: Cloudflare
1. Sign up at [cloudflare.com](https://cloudflare.com)
2. Add your domain
3. Update nameservers at your registrar
4. Enable:
   - CDN (faster asset delivery)
   - SSL/TLS (HTTPS everywhere)
   - Firewall (DDoS protection)
   - Page Rules (cache static assets)

### For Asset Delivery
- Store lesson images, badge icons, course headers on Cloudflare R2 or AWS S3
- Serve via `cdn.zylforge.com`
- Update ContentRepository to fetch from CDN when online, fall back to bundled assets when offline

---

## 7. API Backend for User Accounts

### Recommended Stack
- **Backend**: Node.js + Express OR Rust + Actix
- **Database**: PostgreSQL (user accounts, progress, subscriptions)
- **Auth**: Firebase Auth (already integrated) or custom JWT
- **Hosting**: AWS (EC2/ECS), Google Cloud Run, or Railway

### API Endpoints Needed
```
POST   /auth/register         — Create account
POST   /auth/login            — Sign in
POST   /auth/refresh          — Refresh token
GET    /user/profile          — Get user profile
PUT    /user/profile          — Update profile
GET    /progress              — Get learning progress
PUT    /progress              — Sync learning progress
GET    /achievements          — Get gamification data
PUT    /achievements          — Sync gamification data
POST   /subscription/verify   — Verify purchase token
GET    /content/updates       — Check for content updates
GET    /content/lessons/:id   — Get lesson content
```

### Sync Strategy
- Offline-first: all data stored locally in DataStore
- Sync on app launch and after significant events (lesson complete, badge unlock)
- Conflict resolution: last-write-wins with timestamp comparison

---

## 8. Localization Framework

### Step 1: Extract Strings
Move all hardcoded strings to `app/src/main/res/values/strings.xml`:
```xml
<string name="app_name">ZylForge Tutorial</string>
<string name="start_learning">Start Learning</string>
<string name="explore_app">Explore the App</string>
```

### Step 2: Create Language Variants
Create `values-XX/strings.xml` for each language:
- `values-es/strings.xml` — Spanish
- `values-fr/strings.xml` — French
- `values-de/strings.xml` — German
- `values-pt/strings.xml` — Portuguese
- `values-zh/strings.xml` — Chinese
- `values-ja/strings.xml` — Japanese
- `values-ar/strings.xml` — Arabic (RTL support needed)
- `values-hi/strings.xml` — Hindi
- `values-sw/strings.xml` — Swahili (for African markets)

### Step 3: Translate Lesson Content
- Lesson JSON files need language variants: `lessons/es/lesson-coordinate-systems.json`
- Or use a content API that serves localized content
- Start with English, add languages based on user demand

### Step 4: RTL Support
For Arabic and Hebrew:
- Add `android:supportsRtl="true"` to AndroidManifest.xml (already done)
- Test all screens in RTL mode
- Mirror icons and layouts where appropriate

---

## 9. Accessibility Compliance

### WCAG 2.1 AA Compliance Checklist

- [ ] **Text contrast**: All text meets 4.5:1 contrast ratio (use WebAIM contrast checker)
- [ ] **Touch targets**: All interactive elements ≥ 48dp × 48dp
- [ ] **Screen reader**: All images have contentDescription
- [ ] **Focus order**: Logical tab/focus order through all screens
- [ ] **Font scaling**: App respects system font size settings
- [ ] **Reduced motion**: Disable animations when system "Remove animations" is on
- [ ] **Color independence**: Information not conveyed by color alone
- [ ] **Error identification**: Errors described in text, not just color
- [ ] **Labels**: All form fields have visible labels

### Testing
1. Enable TalkBack on Android: Settings → Accessibility → TalkBack
2. Navigate the entire app using TalkBack
3. Fix any elements that are not announced or have wrong labels
4. Test with font size set to largest
5. Test with "Remove animations" enabled

---

## 10. Privacy Policy & Terms

### Privacy Policy (Required for Play Store)
Must disclose:
- What data you collect (progress, usage analytics, account info)
- How you use it (sync progress, improve app, provide support)
- Who you share it with (Firebase, analytics providers)
- How users can delete their data
- Contact information

### Terms of Service
Cover:
- Acceptable use
- Intellectual property
- Subscription terms (auto-renewal, cancellation)
- Limitation of liability
- Governing law

### Where to Host
- Create pages on your website: `zylforge.com/privacy` and `zylforge.com/terms`
- Link in the app (Settings → About → Privacy Policy)
- Link in Play Store listing

### Template Resources
- [TermsFeed](https://www.termsfeed.com) — generates privacy policies
- [App Privacy Policy Generator](https://www.app-privacy-policy.com)

---

## 11. Marketing & Launch Strategy

### Pre-Launch (2 weeks before)
1. Create a landing page with email signup
2. Post on social media (Twitter/X, LinkedIn, Instagram)
3. Reach out to engineering education influencers
4. Submit to Product Hunt (schedule a launch day)
5. Write a launch blog post

### Launch Day
1. Publish to Google Play Store
2. Post on social media
3. Submit to Product Hunt
4. Email your waitlist
5. Post on Reddit (r/engineering, r/CAD, r/EngineeringStudents)
6. Post on Hacker News

### Post-Launch (ongoing)
1. Respond to reviews on Play Store
2. Fix bugs reported in community
3. Release updates every 2 weeks
4. Create content: blog posts, YouTube tutorials, social media
5. Partner with engineering schools and universities
6. Run targeted ads on Google/Instagram for engineering students

### Key Metrics to Track
- Downloads (Play Console)
- Daily Active Users (Firebase Analytics)
- Lesson completion rate
- Retention (Day 1, Day 7, Day 30)
- Subscription conversion rate
- App store rating

---

## Summary: What You Need to Do Manually

| # | Task | Effort | Priority |
|---|---|---|---|
| 1 | Create Google Play Developer account ($25) | 1 hour | Critical |
| 2 | Prepare store listing (screenshots, descriptions) | 2 hours | Critical |
| 3 | Set up Firebase project | 1 hour | High |
| 4 | Register domain + set up website | 3 hours | High |
| 5 | Create privacy policy and terms of service | 2 hours | Critical |
| 6 | Set up community forum (GitHub Discussions) | 30 min | High |
| 7 | Set up Discord server | 30 min | Medium |
| 8 | Configure Cloudflare CDN | 1 hour | Medium |
| 9 | Set up backend API (when ready for user accounts) | 1–2 weeks | Medium |
| 10 | Extract strings for localization | 3 hours | Low |
| 11 | Accessibility audit (TalkBack testing) | 2 hours | Medium |
| 12 | Marketing content creation | 1 week | High |
| 13 | Submit for Play Store review | 30 min | Critical |
| 14 | Apple Developer account + iOS build (future) | 1–2 weeks | Low |

---

*This manual is your checklist. Work through it top to bottom. The Critical items must be done before launch. High items should be done within the first month. Medium and Low items can be done as the app grows.*
