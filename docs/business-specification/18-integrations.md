# 18 — Integrations

> **Live UI Audit:** Audited `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, App Check, env, and security rule details retained from prior codebase documentation are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Documents every external system and platform bridge connected to the CRM: **biometric devices** (`/devices`), the **Plugins marketplace** (`/plugins`, all `Coming soon`), **Score.fit AI** (`/ai-assistant` and embedded AI surfaces), **public website & QR deep links** (`scorefit-website-dev.web.app`), **platform SaaS billing Razorpay hosted links** (`https://rzp.io/rzp/...`), **WhatsApp** (`wa.me` links + invoice message builder), **bulk messaging placeholders**, and the underlying **Firebase** platform *(legacy code reference — not directly observable in browser UI)*.

### Scope

- Biometric fingerprint device management (`/devices`) and expiry grace period (`/sales-access`).
- Plugins marketplace (`/plugins`): 5 `Coming soon` listings.
- **Score.fit AI** (`/ai-assistant`, Dashboard, Member `Insights` tab, `AI insights` notifications).
- Public website & QR targets on `scorefit-website-dev.web.app` (Join QR, lead embed script/links, public event pages).
- SaaS billing payment links (`https://rzp.io/rzp/...`) vs gym-to-member gateway placeholder.
- Bulk messaging placeholders and `wa.me` outreach.
- Firebase platform services, ZKTeco ADMS backend, member-app callables, and Gemini callables *(legacy code reference — not directly observable in browser UI)*.

### Business Objectives

- Clearly separate **live** integrations from **`Coming soon` / placeholder** listings and **platform SaaS billing** from **gym-to-member online payments**.
- Document every live URL pattern and known 404/glitch.

### Responsibilities

- Configure and secure external connections.
- Bridge devices, AI surfaces, public web forms/pages, and member apps to CRM data.

---

## 2. Business Concepts

| Concept                     | Definition                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Biometric device**        | Fingerprint hardware configured per branch on `/devices` (`ZKTeco`, `eSSL`, `Hikvision`).                                                |
| **Plugin marketplace**      | `/plugins` catalog (`Yours` / `Discover`) displaying planned integrations; all 5 are currently `Coming soon`.                            |
| **Score.fit AI**            | In-CRM AI assistant (`/ai-assistant`) with weekly plan usage quota, plus Dashboard, Member `Insights`, and `AI insights` notifications.   |
| **Public website target**   | `scorefit-website-dev.web.app` hosting Join QR landing, lead capture embeds/links, and public competition/event pages.                   |
| **Platform SaaS billing**   | Razorpay hosted invoice links (`https://rzp.io/rzp/...`) in `/billing-invoice` for the gym's subscription to Score.fit — distinct from member payment collection. |
| **App Check**               | Abuse protection (reCAPTCHA v3) for Firebase backends *(legacy code reference — not directly observable in browser UI)*.                 |
| **ADMS**                    | ZKTeco device push protocol (`iclock` handshake/ATTLOG) *(legacy code reference — not directly observable in browser UI)*.               |
| **Deep link (legacy)**      | Legacy code ref documented `fitzo://join?...`; live UI `/member-settings` now uses `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. |
| **App user**                | `appusers/{uid}` — member-app identity, separate from CRM `users` *(legacy code reference — not directly observable in browser UI)*.     |
| **Callable**                | Authenticated Cloud Function invoked from client/app *(legacy code reference — not directly observable in browser UI)*.                  |

---

## 3. Actors

| Actor               | Responsibilities                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------- |
| **CRM Admin/Staff** | Manage devices on `/devices`, browse `/plugins`, use Score.fit AI, share public URLs/QRs. |
| **Biometric device**| Push attendance via HTTP listener *(legacy code reference — not directly observable in browser UI)*. |
| **Member / Prospect**| Scans Join QR, submits embedded/direct lead form, views public event pages on `scorefit-website-dev.web.app`. |
| **Cloud Functions** | Bridge devices/apps; AI; notifications *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin**     | Configure tenant/integration data *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

### Live UI Entry Points (Audited 2026-12-30)

| Entry point                                     | Type   | Description                                                                        |
| ----------------------------------------------- | ------ | ---------------------------------------------------------------------------------- |
| `/devices`                                      | Route  | Biometric devices (`Connected` \| `Discover`, `Branch ID: main`).                  |
| `/sales-access`                                 | Route  | `Fingerprint access after expiry` grace period (`0–30` days).                      |
| `/plugins`                                      | Route  | Plugin marketplace (`Yours` \| `Discover`) — all 5 plugins `Coming soon`.          |
| `/ai-assistant`                                 | Route  | Score.fit AI chat, history, weekly usage meter, voice/attach composer.             |
| Dashboard `Ask Score.fit AI` & Member `Insights`| UI     | Embedded Score.fit AI entry points (churn score, risk factors, WhatsApp rewrite).  |
| `/member-settings` (`Member Access`)            | Route  | Join QR → `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. |
| `/lead-settings`                                | Route  | Embed script (`lead-form-v1.js`) and direct links (`https://scorefit-website-dev.web.app/f/...`). |
| `/calendar/public-events`                       | Route  | Public event links (`https://scorefit-website-dev.web.app/events/...`).            |
| `/billing-invoice`                              | Route  | Paid SaaS invoice links (`https://rzp.io/rzp/...`).                                |
| `/tenant-settings`                              | Route  | WhatsApp invoice message builder + `Bulk Messaging APIs (Coming Soon)` placeholder. |
| `wa.me` links                                   | UI     | 1:1 WhatsApp outreach across CRM surfaces.                                         |

### Broken Legacy URLs (404 Not Found)

| Route                     | Live Behavior                                                 |
| ------------------------- | ------------------------------------------------------------- |
| `/p/demogym/checkin`      | Returns **404 Not Found**.                                    |
| `/p/demogym/main/checkin` | Returns **404 Not Found**.                                    |

### Legacy / Backend Entry Points *(legacy code reference — not directly observable in browser UI)*

| Entry point                                                                    | Type          | Trigger                                     |
| ------------------------------------------------------------------------------ | ------------- | ------------------------------------------- |
| `firebaseConfig.ts`                                                            | Client init   | Auth/Firestore/Storage/Functions/App Check. |
| `messaging.ts`, `App.tsx`                                                      | Client        | FCM token + foreground.                     |
| `zktecoListener`                                                               | HTTP function | Device handshake + ATTLOG.                  |
| `verifyQrScan`, `createJoinRequest`, `linkMemberProfile`, `finalizeMemberLink` | Callables     | Member-app flows.                           |
| `analyzeFitness`, `analyzeFood`                                                | Callables     | Gemini AI (member-app).                     |
| `BrandedQrCard`                                                                | UI            | QR generation.                              |

---

## 5. Features (Integrations Inventory)

| Integration                                      | Purpose                                              | Status                                                                 |
| ------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| **Biometric Devices (`/devices`)**               | `ZKTeco`, `eSSL` (typo: `"Add a eSSL device"`), `Hikvision` | **Live UI** (expiry grace `0–30` days on `/sales-access`)       |
| **Turnstile Controller / Smart Scale**           | Future hardware on `/devices`                        | **Coming soon**                                                        |
| **Score.fit AI (`/ai-assistant` + embedded)**    | Assistant chat, churn insights, WhatsApp rewrite     | **Live UI** (weekly quota meter; underlying LLM model not exposed in UI) |
| **Join QR (`scorefit-website-dev.web.app/share`)**| Plan browsing + enquiry form via QR                 | **Live** (logo/cover visual glitch observed on initial load)           |
| **Lead embed & links (`lead-form-v1.js`, `/f/...`)**| Website embed script & hosted lead form           | **Live**                                                               |
| **Public Event pages (`/events/...`)**           | Hosted competition/show pages on `score.fit`         | **Live**                                                               |
| **Razorpay — SaaS Billing (`rzp.io/rzp/...`)**   | Score.fit platform subscription invoices             | **Live** (distinct from member payment collection)                     |
| **WhatsApp (`wa.me` + invoice message builder)** | 1:1 outreach and formatted bill sharing              | **Live (link/builder only — no Business API)**                         |
| **Plugins: `Razorpay` (`3,120`)**                | Gym-to-member online payment gateway                 | **Coming soon** (disabled `Install`/`SETTINGS`; placeholder count)     |
| **Plugins: `WhatsApp Business` (`2,740`)**       | Automated WhatsApp Business API                      | **Coming soon** (disabled `Install`/`SETTINGS`; placeholder count)     |
| **Plugins: `Google Calendar` (`905`)**           | Calendar sync                                        | **Coming soon** (disabled `Install`/`SETTINGS`; placeholder count)     |
| **Plugins: `Webhooks & REST API` (`760`)**       | External webhooks/API access                         | **Coming soon** (disabled `Install`/`SETTINGS`; placeholder count)     |
| **Plugins: `Score.fit MCP Server` (`310`)**      | MCP server integration                               | **Coming soon** (disabled `Install`/`SETTINGS`; placeholder count)     |
| **Bulk Messaging APIs (MSG91/Twilio/Wati)**      | Campaigns placeholder in `/tenant-settings`          | **Coming soon**                                                        |
| Firebase Auth / Firestore / Storage / Functions  | Core backend platform (asia-south1)                  | **Live** *(legacy code reference)*                                     |
| App Check + reCAPTCHA v3                         | Abuse protection                                     | **Live when site key set** *(legacy code reference)*                   |
| FCM (web push)                                   | Notifications                                        | **Live** *(legacy code reference)*                                     |
| ZKTeco ADMS                                      | Biometric attendance HTTP ingest                     | **Live** *(legacy code reference)*                                     |
| Fitzo member app bridges                         | Member-app join/link callables + shared data         | **Live (CRM side)** *(legacy code reference)*                          |
| Google Gemini (`analyzeFitness`/`analyzeFood`)   | Member-app fitness/food AI callables                 | **Live (member-app callables)** *(legacy code reference)*              |

---

## 6. Business Workflows

### 6.1 Biometric device setup (Live UI)

1. Admin opens `/devices` (scoped to `Branch ID: main`), switches between `Connected` and `Discover`.
2. Clicks `Add a device`, sets:
   - `Device name`
   - `Records as` (`Check-in`, `Check-out`, `Check-in-out`)
   - `Device maker` (`ZKTeco`, `eSSL`, `Hikvision`)
   - `Model`
   - `Serial number`
3. Optional post-expiry behavior configured in `/sales-access` under `Fingerprint access after expiry` (`Grace period`: `0–30` days).

### 6.2 ZKTeco ADMS attendance ingest *(legacy code reference — not directly observable in browser UI)*

1. Device handshake `GET /zkteco/:tenantId/:branchId/iclock/...` → registers `devices/{serialNumber}` (`lastHandshake`, `timezoneConfigured`).
2. Device `POST` ATTLOG → branch `attendance` writes (`source: BIOMETRIC`, `CHECK_IN`); `members.lastVisitedAt` updated.
3. Command queue (`deviceCommands`) polled via `getrequest`; IST timezone (`TimeZone=330`) pushed.
4. `biometricUsers` synced from members/staff via triggers.

### 6.3 Score.fit AI assistant & embedded insights (Live UI)

1. **Standalone (`/ai-assistant`):** Sidebar/header offers `New chat`, `Search chats`, `PREVIOUS 30 DAYS` history, and **`WEEKLY AI USAGE`** meter (observed: `Growth`, `0% used`, `Resets in 6 days`, `Get more`).
2. Composer accepts text (`Ask Score.fit AI anything…`), `Attach`, `Ask by voice`, and `Send` (with disclaimer notice), plus **5 starter prompt chips**.
3. **Embedded AI surfaces:** Dashboard `Ask Score.fit AI`, Member `Insights` tab (churn score, risk factors, WhatsApp draft rewrite, inline chat), and `AI insights` notification category on `/notification-settings`.
4. Exact underlying LLM model/provider is **not exposed in the UI**.

### 6.4 Public website & QR deep links (Live UI)

1. **Member Join QR (`/member-settings`):** Displays QR + `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. Scanning/opening loads plan browsing + enquiry form (note: initial load showed a logo/cover visual glitch).
2. **Lead Capture (`/lead-settings`):** Provides website embed script (`lead-form-v1.js`) and direct form links (`https://scorefit-website-dev.web.app/f/...`).
3. **Public Events (`/calendar/public-events`):** Publishes pages at `https://scorefit-website-dev.web.app/events/...` (see [20-training.md](file:///c:/appspade%20technologies/scorefit-e2e/docs/business-specification/20-training.md)).

### 6.5 Member-app join/link & Gemini callables *(legacy code reference — not directly observable in browser UI)*

1. App scans QR → `verifyQrScan` (member link or lead).
2. `createJoinRequest` writes server-side; `linkMemberProfile`/`finalizeMemberLink` link member to `uid`; `member_profile_linked` push.
3. App calls `analyzeFitness`/`analyzeFood` (Gemini, `GEMINI_API_KEY` secret) using `appusers/{uid}/fitness/profile`.

### 6.6 App Check (cross-cutting) *(legacy code reference — not directly observable in browser UI)*

1. Client initializes reCAPTCHA v3 provider when `VITE_FIREBASE_APPCHECK_SITE_KEY` present; auto-refresh tokens.

---

## 7. Business Rules

| #     | Rule                                                                                                                                    | Source                                                            |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| BR-1  | Functions region defaults to `asia-south1`.                                                                                             | `firebaseConfig.ts:41-42` *(legacy code reference)*               |
| BR-2  | App Check enabled only when site key env set.                                                                                           | `firebaseConfig.ts:46-51` *(legacy code reference)*               |
| BR-3  | ZKTeco device registered on handshake at `devices/{serialNumber}`.                                                                      | `zkteco.ts:104-114` *(legacy code reference)*                     |
| BR-4  | Device punches always `CHECK_IN` in legacy ADMS handler; IST pushed to device. *(Live UI `/devices` offers `Check-in`, `Check-out`, `Check-in-out` options on device creation.)* | `zkteco.ts:227,296-297` *(legacy code reference)* / Live UI (`/devices`) |
| BR-5  | FCM tokens resolved `appusers` then `users`.                                                                                            | `sendBulkNotifications.ts:45-67` *(legacy code reference)*        |
| BR-6  | `joinRequests` deny all client writes (server-only).                                                                                    | `firestore.rules:604-606` *(legacy code reference)*               |
| BR-7  | Any authed user can read any `appusers` doc; write own only.                                                                            | `firestore.rules:1207-1209` *(legacy code reference)*             |
| BR-8  | Storage create requires `metadata.owner == auth.uid` + matching `tenantId`.                                                             | `storage.rules:55-63` *(legacy code reference)*                   |
| BR-9  | Gemini callables (`analyzeFitness`, `analyzeFood`) use `GEMINI_API_KEY` secret *(do not assume model/provider for CRM Score.fit AI UI)*. | `analyzeFitness.ts:6` *(legacy code reference)*                   |
| BR-10 | All 5 `/plugins` listings are `Coming soon` with disabled `Install` and `SETTINGS` actions; `Yours` tab is empty.                       | Live UI (`/plugins`)                                              |
| BR-11 | Razorpay links (`https://rzp.io/rzp/...`) on `/billing-invoice` cover **platform SaaS billing only**, not member payments.               | Live UI (`/billing-invoice`, `/plugins`)                          |
| BR-12 | `Fingerprint access after expiry` grace period is `0–30` days.                                                                          | Live UI (`/sales-access`)                                         |

---

## 8. Validation Rules

### Live UI

- `/devices` `Add a device`: `Device name`, `Records as` (`Check-in` / `Check-out` / `Check-in-out`), `Device maker` (`ZKTeco` / `eSSL` / `Hikvision`), `Model`, `Serial number`.
- `/sales-access`: Fingerprint expiry grace period `0–30` days.

### Configuration / Server / Rules *(legacy code reference — not directly observable in browser UI)*

- Client env: Firebase keys required; App Check/VAPID/Google optional.
- Functions secrets: `GEMINI_API_KEY`.
- `verifyQrScan`: tenant/branch validity, phone presence.
- ZKTeco: serial/PIN mapping; unmapped users ignored.
- Storage tenant-scoped ownership checks; `appusers`/`joinRequests` access constraints.

---

## 9. Permission Matrix

*(Legacy code reference — not directly observable in browser UI.)*

| Integration action            | Who                            |
| ----------------------------- | ------------------------------ |
| Read tenant for check-in page | Public `get` on `tenants/{id}` |
| Write attendance from device  | Server (Admin SDK)             |
| Create join request           | Server (callable)              |
| Link member profile           | Server (callable)              |
| Run AI analysis (member app)  | Authed member-app user         |
| Upload image                  | `files:*` (CRM) / own avatar   |
| Configure App Check           | Deployment env                 |

---

## 10. State Model

- **Device:** registered (handshake) → active (polling) — tracked via `lastHandshake` *(legacy code reference)*.
- **Plugins:** all 5 listed in `Discover` as `Coming soon`; `Yours` is empty.
- **Score.fit AI usage:** `WEEKLY AI USAGE` meter (`0% used`, `Resets in 6 days` on `Growth`).
- **App user link:** unlinked → linked (`uid` on member) *(legacy code reference)*.

---

## 11. Data Model

*(All collection paths, env var names, and storage paths below are legacy code references — not directly observable in browser UI.)*

### Integration-related collections/docs

- `tenants/{tid}/branches/{bid}/devices/{serialNumber}` — ZKTeco device state.
- `tenants/{tid}/branches/{bid}/biometricUsers/...` — device user mapping.
- `tenants/{tid}/branches/{bid}/attendance/...` — biometric punches (`10`).
- `appusers/{uid}` (+ `/fitness/profile`, `/notifications`) — member-app identity.
- `tenants/{tid}/branches/{bid}/joinRequests/...` — server-only join requests.
- `tenants/{tid}/branches/{bid}/deviceCommands/...` — device command queue.
- Storage: `uploads/{tid}/{bid}/{fileId}`, `thumbnails/...`, `users/{uid}/...`.

### Configuration (env, names only)

- Client: `VITE_FIREBASE_*`, `VITE_FIREBASE_FUNCTIONS_REGION`, optional `VITE_FIREBASE_APPCHECK_SITE_KEY`, `VITE_FIREBASE_VAPID_KEY`, `VITE_ENABLE_GOOGLE_AUTH`.
- Functions: `GEMINI_API_KEY`.

### Relationships

- Device → branch attendance/members.
- App user ↔ CRM member (via `uid`).
- Storage paths → tenant/branch scoping.

---

## 12. Business Calculations

Not applicable — this module configures connections and displays usage meters; domain calculations live in their respective modules (e.g. GST in `09`, cost in `12`).

---

## 13. Side Effects

*(Legacy code reference — not directly observable in browser UI.)*

| Operation        | Side effects                                    |
| ---------------- | ----------------------------------------------- |
| Device handshake | `devices` doc upsert; timezone config.          |
| ATTLOG ingest    | Attendance writes; `lastVisitedAt`.             |
| Member link      | Member `uid` set; `member_profile_linked` push. |
| QR scan          | Member link or lead + staff push.               |
| Image upload     | Storage object + thumbnail.                     |

---

## 14. Dependencies

**Upstream:** Settings (`16`, tenant config/QR/sales-access), Authentication (`01`), all data modules.

**Downstream:**

- **Attendance (`10`):** biometric punches & expiry grace window.
- **Members/Leads (`03`/`04`):** app linking, QR leads, lead embed form, Member `Insights` churn analysis.
- **Notifications (`17`):** FCM delivery & `AI insights` category.
- **Marketing (`14`):** WhatsApp/QR/public pages.
- **Calendar / Public Events (`20`):** `scorefit-website-dev.web.app/events/...`.

---

## 15. Failure Conditions

| Scenario                                    | Behavior                                                     |
| ------------------------------------------- | ------------------------------------------------------------ |
| Legacy `/p/demogym/checkin` or `/p/demogym/main/checkin` | Returns **404 Not Found** (live UI).            |
| Join QR page initial load                   | Renders plans + enquiry form, but shows logo/cover visual glitch (live UI). |
| Clicking plugin `Install` / `SETTINGS`      | Disabled (`Coming soon`) on all 5 plugins (live UI).         |
| App Check key missing                       | App Check disabled *(legacy code reference)*.                |
| Unmapped device user                        | Punch skipped *(legacy code reference)*.                     |
| Invalid tenant/branch in QR                 | `TENANT_INVALID`/`BRANCH_INVALID` *(legacy code reference)*. |
| Missing Gemini key                          | Member-app AI callable fails *(legacy code reference)*.      |
| Storage owner/tenant mismatch               | Upload denied *(legacy code reference)*.                     |

---

## 16. Edge Cases & Live UI Quirks

- **Plugin install counts are placeholders:** `Razorpay` (`3,120`), `WhatsApp Business` (`2,740`), `Google Calendar` (`905`), `Webhooks & REST API` (`760`), `Score.fit MCP Server` (`310`) are all `Coming soon` with `Yours` empty.
- **Vendor typo on `/devices`:** `"Add a eSSL device"`.
- **Two Razorpay contexts:** Platform SaaS billing invoices link to `https://rzp.io/rzp/...` (live), while the gym-to-member `Razorpay` plugin is `Coming soon`.
- **Score.fit AI model opacity:** Underlying LLM model/provider is not shown in the CRM UI.
- **Join QR visual glitch:** Logo/cover rendering glitch observed on initial load of `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`.
- **Two ZKTeco URL patterns** *(legacy code reference)*: branch-scoped and legacy tenant-only.
- **CRM vs member-app identities** *(legacy code reference)*: `users` vs `appusers` are distinct; notifications/tokens span both.
- **WhatsApp is link-only:** `wa.me` links and `/tenant-settings` invoice message builder; no Business API session.
- **App Check optional** *(legacy code reference)*: dev/test may run without it.

---

## 17. External Integrations (detail)

| Integration                               | Config / entry                                                                 | Notes                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Biometric vendors (`ZKTeco`, `eSSL`, `Hikvision`) | `/devices` (live UI); `functions/src/zkteco.ts` *(legacy code ref)*     | `Turnstile Controller` & `Smart Scale` coming soon.           |
| Score.fit AI                              | `/ai-assistant`, Dashboard, Member `Insights` (live UI)                        | Weekly usage meter; model/provider not exposed in UI.         |
| `scorefit-website-dev.web.app`            | `/share?type=join...`, `lead-form-v1.js`, `/f/...`, `/events/...` (live UI)    | Join QR, lead embeds, public events.                          |
| Razorpay hosted links (SaaS billing)      | `/billing-invoice` → `https://rzp.io/rzp/...` (live UI)                        | Platform subscription invoices only.                          |
| WhatsApp                                  | `wa.me` links + `/tenant-settings` invoice message builder (live UI)           | Link/builder only.                                            |
| Firebase Auth/Firestore/Storage/Functions | `firebaseConfig.ts:27-54` *(legacy code reference)*                            | asia-south1 functions.                                        |
| App Check (reCAPTCHA v3)                  | `firebaseConfig.ts:46-51` *(legacy code reference)*                            | Env-gated.                                                    |
| FCM                                       | `messaging.ts`, `App.tsx`, `sendBulkNotifications.ts` *(legacy code ref)*      | Tokens on `users`/`appusers`.                                 |
| Fitzo app callables                       | `verifyQrScan`, `createJoinRequest`, `linkMemberProfile`, `finalizeMemberLink` *(legacy code ref)* | `appusers` identity.                     |
| Gemini AI (member app)                    | `analyzeFitness.ts`, `analyzeFood.ts` *(legacy code reference)*                | `GEMINI_API_KEY` secret.                                      |
| QR codes                                  | `BrandedQrCard.tsx`, `qrcode` npm *(legacy code reference)*                    | Logo overlay.                                                 |
| Storage paths                             | `storagePaths.ts`, `storage.rules` *(legacy code reference)*                   | Tenant-scoped.                                                |

---

## 18. Known Functional Limitations

| Item                                        | Status                | Evidence                                                                                       |
| ------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| Gym-to-member online payment gateway        | **Coming soon**       | `/plugins` `Razorpay` (`3,120` placeholder) disabled; `rzp.io` links are SaaS billing only.    |
| All other `/plugins` listings (×4)          | **Coming soon**       | `WhatsApp Business`, `Google Calendar`, `Webhooks & REST API`, `Score.fit MCP Server` disabled. |
| Turnstile Controller / Smart Scale hardware | **Coming soon**       | Shown as coming soon on `/devices`.                                                            |
| Bulk SMS/WhatsApp API (MSG91/Twilio/Wati)   | **Coming soon**       | Placeholder in `/tenant-settings`.                                                             |
| WhatsApp Business API                       | **Not implemented**   | `wa.me` links and message builder only.                                                        |
| Legacy check-in URLs (`/p/.../checkin`)     | **404 Not Found**     | `/p/demogym/checkin` and `/p/demogym/main/checkin` return 404.                                 |
| Join QR page initial visual state           | **Visual glitch**     | Logo/cover glitch observed on initial load of `scorefit-website-dev.web.app/share`.            |
| `/devices` vendor copy                      | **Typo**              | `"Add a eSSL device"`.                                                                         |
| Score.fit AI underlying model disclosure    | **Not exposed in UI** | Weekly meter shown, but model/provider is hidden.                                              |
| Email provider                              | **Not implemented**   | Auth emails only *(legacy code reference)*.                                                    |
| App Check enforcement                       | **Optional**          | Disabled without key *(legacy code reference)*.                                                |
| Member-app source                           | **External repo**     | Only CRM-side bridges here *(legacy code reference)*.                                          |

---

## 19. Traceability

*(File paths and line numbers below are legacy code references — not directly observable in browser UI.)*

| Behavior           | Implementation                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| Firebase init      | `src/firebase/firebaseConfig.ts`                                                                     |
| FCM                | `src/firebase/messaging.ts`, `src/App.tsx`, `functions/src/sendBulkNotifications.ts`                 |
| ZKTeco             | `functions/src/zkteco.ts`, `functions/src/triggers/biometricSync.ts`                                 |
| Member-app bridges | `functions/src/{verifyQrScan,createJoinRequest,linkMemberProfile,finalizeMemberLink}.ts`             |
| AI (member app)    | `functions/src/{analyzeFitness,analyzeFood}.ts`                                                      |
| QR                 | `src/components/BrandedQrCard.tsx`, `src/features/tenant-settings/components/TenantSettingsPage.tsx` |
| Storage            | `src/firebase/storagePaths.ts`, `storage.rules`                                                      |
| WhatsApp links     | `src/features/leads/components/LeadsPage.tsx`, `src/.../billGenerator.ts`                            |
| Rules              | `firestore.rules` (appusers 1207-1214, joinRequests 604-606), `storage.rules`                        |
