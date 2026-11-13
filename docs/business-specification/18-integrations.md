# 18 — Integrations

## 1. Module Overview

### Purpose

Documents every external system the CRM integrates with: the Firebase platform (Auth, Firestore, Storage, Functions, FCM, App Check), the **ZKTeco** biometric attendance pipeline, the **Fitzo member app** (deep links + shared Firestore), **Google Gemini** AI callables, **WhatsApp** deep links, **QR codes**, and explicitly-placeholder **payment gateway** / **bulk messaging** integrations.

### Scope

- Firebase services configuration and usage.
- ZKTeco ADMS device protocol.
- Member-app data sharing and deep links.
- AI (Gemini) callables.
- Placeholder/future integrations.

### Business Objectives

- Identify integration points, their business purpose, and live vs placeholder status.

### Responsibilities

- Configure and secure external connections.
- Bridge devices/apps to CRM data.

---

## 2. Business Concepts

| Concept                     | Definition                                                         |
| --------------------------- | ------------------------------------------------------------------ |
| **App Check**               | Abuse protection (reCAPTCHA v3) for Firebase backends.             |
| **ADMS**                    | ZKTeco device push protocol (`iclock` handshake/ATTLOG).           |
| **Deep link**               | `fitzo://join?...` opening the member app.                         |
| **App user**                | `appusers/{uid}` — member-app identity, separate from CRM `users`. |
| **Callable**                | Authenticated Cloud Function invoked from client/app.              |
| **Placeholder integration** | Feature flagged/dummy with no implementation.                      |

---

## 3. Actors

| Actor               | Responsibilities                           |
| ------------------- | ------------------------------------------ |
| **CRM staff/user**  | Use Firebase-backed CRM; upload images.    |
| **ZKTeco device**   | Push attendance via HTTP listener.         |
| **Member app user** | Join/check-in via deep links; AI analysis. |
| **Cloud Functions** | Bridge devices/apps; AI; notifications.    |
| **Super Admin**     | Configure tenant/integration data.         |

---

## 4. Entry Points

| Entry point                                                                    | Type          | Trigger                                     |
| ------------------------------------------------------------------------------ | ------------- | ------------------------------------------- |
| `firebaseConfig.ts`                                                            | Client init   | Auth/Firestore/Storage/Functions/App Check. |
| `messaging.ts`, `App.tsx`                                                      | Client        | FCM token + foreground.                     |
| `zktecoListener`                                                               | HTTP function | Device handshake + ATTLOG.                  |
| `verifyQrScan`, `createJoinRequest`, `linkMemberProfile`, `finalizeMemberLink` | Callables     | Member-app flows.                           |
| `analyzeFitness`, `analyzeFood`                                                | Callables     | Gemini AI.                                  |
| `wa.me` links                                                                  | UI            | WhatsApp outreach.                          |
| `BrandedQrCard`                                                                | UI            | QR generation.                              |

---

## 5. Features (Integrations Inventory)

| Integration                           | Purpose                                | Status                          |
| ------------------------------------- | -------------------------------------- | ------------------------------- |
| Firebase Auth                         | Sign-in, Google OAuth, password reset  | **Live**                        |
| Firestore                             | All CRM data                           | **Live**                        |
| Firebase Storage                      | Logos, product/member images, avatars  | **Live**                        |
| Cloud Functions (asia-south1)         | Business logic, webhooks               | **Live**                        |
| App Check + reCAPTCHA v3              | Abuse protection                       | **Live when** site key set      |
| FCM (web push)                        | Notifications                          | **Live**                        |
| ZKTeco ADMS                           | Biometric attendance                   | **Live**                        |
| Fitzo member app                      | Join/check-in deep links + shared data | **Live (CRM side)**             |
| Google Gemini                         | Fitness/food AI analysis               | **Live** (member-app callables) |
| WhatsApp (`wa.me`)                    | 1:1 outreach                           | **Live (link only)**            |
| QR codes                              | Signup/check-in                        | **Live**                        |
| Payment gateways (Razorpay/Stripe)    | Online payments                        | **Not implemented**             |
| Bulk SMS/WhatsApp (MSG91/Twilio/Wati) | Campaigns                              | **Placeholder**                 |

---

## 6. Business Workflows

### 6.1 ZKTeco attendance ingest (primary)

1. Device handshake `GET /zkteco/:tenantId/:branchId/iclock/...` → registers `devices/{serialNumber}` (`lastHandshake`, `timezoneConfigured`).
2. Device `POST` ATTLOG → branch `attendance` writes (`source: BIOMETRIC`, `CHECK_IN`); `members.lastVisitedAt` updated.
3. Command queue (`deviceCommands`) polled via `getrequest`; IST timezone (`TimeZone=330`) pushed.
4. `biometricUsers` synced from members/staff via triggers.

### 6.2 Member-app join/link (alternate)

1. App scans `fitzo://join` → `verifyQrScan` (member link or lead).
2. `createJoinRequest` writes server-side; `linkMemberProfile`/`finalizeMemberLink` link member to `uid`; `member_profile_linked` push.

### 6.3 AI analysis (alternate)

1. App calls `analyzeFitness`/`analyzeFood` (Gemini, `GEMINI_API_KEY` secret) using `appusers/{uid}/fitness/profile`.

### 6.4 App Check (cross-cutting)

1. Client initializes reCAPTCHA v3 provider when `VITE_FIREBASE_APPCHECK_SITE_KEY` present; auto-refresh tokens.

---

## 7. Business Rules

| #     | Rule                                                                        | Source                           |
| ----- | --------------------------------------------------------------------------- | -------------------------------- |
| BR-1  | Functions region defaults to `asia-south1`.                                 | `firebaseConfig.ts:41-42`        |
| BR-2  | App Check enabled only when site key env set.                               | `firebaseConfig.ts:46-51`        |
| BR-3  | ZKTeco device registered on handshake at `devices/{serialNumber}`.          | `zkteco.ts:104-114`              |
| BR-4  | Device punches always `CHECK_IN`; IST pushed to device.                     | `zkteco.ts:227,296-297`          |
| BR-5  | FCM tokens resolved `appusers` then `users`.                                | `sendBulkNotifications.ts:45-67` |
| BR-6  | `joinRequests` deny all client writes (server-only).                        | `firestore.rules:604-606`        |
| BR-7  | Any authed user can read any `appusers` doc; write own only.                | `firestore.rules:1207-1209`      |
| BR-8  | Storage create requires `metadata.owner == auth.uid` + matching `tenantId`. | `storage.rules:55-63`            |
| BR-9  | Gemini callables use `GEMINI_API_KEY` secret.                               | `analyzeFitness.ts:6`            |
| BR-10 | No payment gateway/bulk messaging code exists.                              | feature dummies                  |

---

## 8. Validation Rules

### Configuration

- Client env: Firebase keys required; App Check/VAPID/Google optional.
- Functions secrets: `GEMINI_API_KEY`.

### Server

- `verifyQrScan`: tenant/branch validity, phone presence.
- ZKTeco: serial/PIN mapping; unmapped users ignored.

### Rules

- Storage tenant-scoped ownership checks.
- `appusers`/`joinRequests` access constraints.

---

## 9. Permission Matrix

| Integration action            | Who                            |
| ----------------------------- | ------------------------------ |
| Read tenant for check-in page | Public `get` on `tenants/{id}` |
| Write attendance from device  | Server (Admin SDK)             |
| Create join request           | Server (callable)              |
| Link member profile           | Server (callable)              |
| Run AI analysis               | Authed member-app user         |
| Upload image                  | `files:*` (CRM) / own avatar   |
| Configure App Check           | Deployment env                 |

---

## 10. State Model

- **Device:** registered (handshake) → active (polling) — tracked via `lastHandshake`.
- **App user link:** unlinked → linked (`uid` on member).
- Integration configs are environment-driven (no lifecycle entities).

---

## 11. Data Model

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

Not applicable — this module configures connections; calculations live in domain modules (e.g. GST in `09`, cost in `12`).

---

## 13. Side Effects

| Operation        | Side effects                                    |
| ---------------- | ----------------------------------------------- |
| Device handshake | `devices` doc upsert; timezone config.          |
| ATTLOG ingest    | Attendance writes; `lastVisitedAt`.             |
| Member link      | Member `uid` set; `member_profile_linked` push. |
| QR scan          | Member link or lead + staff push.               |
| Image upload     | Storage object + thumbnail.                     |

---

## 14. Dependencies

**Upstream:** Settings (`16`, tenant config/QR), Authentication (`01`), all data modules.

**Downstream:**

- **Attendance (`10`):** biometric punches.
- **Members/Leads (`03`/`04`):** app linking, QR leads.
- **Notifications (`17`):** FCM delivery.
- **Marketing (`14`):** WhatsApp/QR.

---

## 15. Failure Conditions

| Scenario                      | Behavior                             |
| ----------------------------- | ------------------------------------ |
| App Check key missing         | App Check disabled (no enforcement). |
| Unmapped device user          | Punch skipped.                       |
| Invalid tenant/branch in QR   | `TENANT_INVALID`/`BRANCH_INVALID`.   |
| Missing Gemini key            | AI callable fails.                   |
| Storage owner/tenant mismatch | Upload denied.                       |
| Payment gateway action        | None — not implemented.              |

---

## 16. Edge Cases

- **Two ZKTeco URL patterns:** branch-scoped and legacy tenant-only.
- **CRM vs member-app identities:** `users` vs `appusers` are distinct; notifications/tokens span both.
- **WhatsApp is link-only:** no Business API/session.
- **Payment gateway description mentions Stripe** but no SDK/env/code.
- **App Check optional:** dev/test may run without it.

---

## 17. External Integrations (detail)

| Integration                               | Config / entry                                                                 | Notes                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------- |
| Firebase Auth/Firestore/Storage/Functions | `firebaseConfig.ts:27-54`                                                      | asia-south1 functions.                      |
| App Check (reCAPTCHA v3)                  | `firebaseConfig.ts:46-51`                                                      | Env-gated.                                  |
| FCM                                       | `messaging.ts`, `App.tsx`, `sendBulkNotifications.ts`                          | Tokens on `users`/`appusers`.               |
| ZKTeco ADMS                               | `functions/src/zkteco.ts`, `triggers/biometricSync.ts`                         | Express listener; device/command/user sync. |
| Fitzo app                                 | `verifyQrScan`, `createJoinRequest`, `linkMemberProfile`, `finalizeMemberLink` | `appusers` identity.                        |
| Gemini AI                                 | `analyzeFitness.ts`, `analyzeFood.ts`                                          | `GEMINI_API_KEY` secret.                    |
| WhatsApp                                  | `wa.me` links across leads/members/POS/orders                                  | Link only.                                  |
| QR codes                                  | `BrandedQrCard.tsx`, `qrcode` npm                                              | Logo overlay.                               |
| Storage paths                             | `storagePaths.ts`, `storage.rules`                                             | Tenant-scoped.                              |

---

## 18. Known Functional Limitations

| Item                   | Status              | Evidence                    |
| ---------------------- | ------------------- | --------------------------- |
| Online payment gateway | **Not implemented** | Dummy nav; no SDK/env.      |
| Bulk SMS/WhatsApp API  | **Placeholder**     | "Coming Soon" in settings.  |
| WhatsApp Business API  | **Not implemented** | `wa.me` links only.         |
| Email provider         | **Not implemented** | Auth emails only.           |
| App Check enforcement  | **Optional**        | Disabled without key.       |
| Member-app source      | **External repo**   | Only CRM-side bridges here. |

---

## 19. Traceability

| Behavior           | Implementation                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| Firebase init      | `src/firebase/firebaseConfig.ts`                                                                     |
| FCM                | `src/firebase/messaging.ts`, `src/App.tsx`, `functions/src/sendBulkNotifications.ts`                 |
| ZKTeco             | `functions/src/zkteco.ts`, `functions/src/triggers/biometricSync.ts`                                 |
| Member-app bridges | `functions/src/{verifyQrScan,createJoinRequest,linkMemberProfile,finalizeMemberLink}.ts`             |
| AI                 | `functions/src/{analyzeFitness,analyzeFood}.ts`                                                      |
| QR                 | `src/components/BrandedQrCard.tsx`, `src/features/tenant-settings/components/TenantSettingsPage.tsx` |
| Storage            | `src/firebase/storagePaths.ts`, `storage.rules`                                                      |
| WhatsApp links     | `src/features/leads/components/LeadsPage.tsx`, `src/.../billGenerator.ts`                            |
| Rules              | `firestore.rules` (appusers 1207-1214, joinRequests 604-606), `storage.rules`                        |
