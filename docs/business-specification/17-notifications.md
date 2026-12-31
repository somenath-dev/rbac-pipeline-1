# 17 — Notifications

> **Live UI Audit:** Audited `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, cron, and security rule details retained from prior codebase documentation are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Delivers **push notifications** (Firebase Cloud Messaging) to members, staff, and gym owners, and persists **in-app notification** documents rendered in the CRM notification bell drawer. A dedicated **`/notification-settings`** page now provides per-category in-app and push toggles, an urgent pop-up override, and quiet hours.

### Scope

- **Live UI — Dedicated preferences (`/notification-settings`):** 7 notification categories with independent `Show in the app` and `Push notifications` toggles, `Urgent notifications` (`Pop-up for urgent ones`), and `Quiet hours` (`No push from 10 pm to 7 am`).
- **Live UI — Bell drawer (`Notifications, 72 unread`):** `Mark all as read`, 4 filter tabs (`Recent`, `Unread <N>`, `This week`, `Last week`), inline action buttons (`Renew`, `Call now`), and footer links (`See previous notifications`, `Settings`, `See all`).
- **Live UI — Browser push toggle:** Global permission switch remains under `/settings` (`Notification Preferences`).
- **Broken legacy URL:** `/settings/notifications` returns raw React Router **404 Not Found** (`"💿 Hey developer 👋"`).
- **Backend delivery** *(legacy code reference — not directly observable in browser UI)*: FCM push to `users` and member-app `appusers` tokens, in-app feed (`users/{uid}/notifications`), Firestore triggers, daily crons, and gym-owner mirroring.

> **No transactional email** channel exists *(legacy code reference — not directly observable in browser UI)*.

### Business Objectives

- Timely member engagement (payments, expiries, offers, inactivity).
- Staff operational alerts (overdue payments, expiries, session packs, bookings, follow-ups, hot leads, revenue milestones, low attendance, daily summaries, and AI churn insights).

### Responsibilities

- Enforce user-selected category preferences, urgent pop-up override, and quiet hours.
- Resolve recipient FCM tokens, persist in-app docs, and send batched push *(legacy code reference — not directly observable in browser UI)*.
- Mirror key member events to owners *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                  | Definition                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Notification category**| One of 7 user-configurable groups on `/notification-settings` (`Money`, `Memberships`, `Leads`, `Sales & payments in`, `Milestones`, `AI insights`, `Other`). |
| **In-app toggle**        | Per-category `Show in the app` setting on `/notification-settings`.                                                                      |
| **Push toggle**          | Per-category `Push notifications` setting on `/notification-settings` (paired with global browser permission switch on `/settings`).      |
| **Urgent pop-up**        | `Pop-up for urgent ones` checkbox (observed ON) — overrides per-category toggles above it.                                               |
| **Quiet hours**          | `No push from 10 pm to 7 am` checkbox (observed OFF) — fixed window with no custom time pickers.                                         |
| **Notification type**    | Constant from `NOTIFICATION_TYPES` (e.g. `payment_received`) *(legacy code reference — not directly observable in browser UI)*.        |
| **Push**                 | FCM message to a device token *(legacy code reference — not directly observable in browser UI)*.                                         |
| **In-app notification**  | `{collection}/{uid}/notifications/{id}` doc rendered in bell feed *(legacy code reference — not directly observable in browser UI)*.     |
| **Recipient resolution** | UID → `appusers/{uid}.fcmToken` first, then `users/{uid}.fcmToken` *(legacy code reference — not directly observable in browser UI)*.    |
| **Owner mirror**         | Duplicate of member notifications to gym owners (admins) *(legacy code reference — not directly observable in browser UI)*.              |
| **persistInApp**         | Flag controlling whether an in-app doc is written *(legacy code reference — not directly observable in browser UI)*.                     |

---

## 3. Actors

| Actor                        | Responsibilities / Permissions                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Staff / Admin (CRM user)** | Configure `/notification-settings`, toggle global push in `/settings`, read/act on bell drawer feed.        |
| **Member (app user)**        | Receives member notifications; reads own feed *(legacy code reference — not directly observable in browser UI)*. |
| **Gym owner (admin)**        | Receives mirrored member events *(legacy code reference — not directly observable in browser UI)*.          |
| **Cloud Functions (server)** | Send all notifications (Admin SDK) *(legacy code reference — not directly observable in browser UI)*.       |
| **Super Admin**              | Read any user's notifications *(legacy code reference — not directly observable in browser UI)*.            |

---

## 4. Entry Points

| Entry point                                  | Type           | Trigger / Status                                                                           |
| -------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------ |
| `/notification-settings`                     | Route (Live)   | Dedicated settings page (under `/workspace-settings` → `PROFILES`, or bell `Settings` link). |
| Bell drawer (`Notifications, 72 unread`)     | UI (Live)      | CRM header bell; tabs `Recent`, `Unread <N>`, `This week`, `Last week`.                    |
| `/settings` (`Notification Preferences`)     | Route (Live)   | Global browser push permission toggle.                                                     |
| `/settings/notifications`                    | Legacy URL     | Returns raw React Router **404 Not Found** (`"💿 Hey developer 👋"`).                      |
| `sendPushNotificationsInBatch`               | Server util    | Resolve tokens, persist, push *(legacy code reference)*.                                   |
| `sendBulkNotifications`                      | Callable       | Authenticated bulk send *(legacy code reference)*.                                         |
| Firestore triggers                           | Server         | Order/subscription/offer/lead events *(legacy code reference)*.                            |
| Scheduled jobs (cron)                        | Server         | Overdue/expiry/inactivity/follow-up *(legacy code reference)*.                             |
| Inline calls                                 | Server         | Payment received, member welcome *(legacy code reference)*.                                |
| `App.tsx` FCM init                           | Client         | Token registration + foreground handler *(legacy code reference)*.                         |

---

## 5. Features

### 5.1 Per-category notification settings (`/notification-settings`) — Live UI

Each of the **7 categories** exposes separate **`Show in the app`** and **`Push notifications`** toggles:

| # | Category              | Description                       | Observed Live State      |
| - | --------------------- | --------------------------------- | ------------------------ |
| 1 | `Money`               | `"Overdue payments, billing, refunds"` | Category toggles present |
| 2 | `Memberships`         | `"Expired and ending soon"`       | Category toggles present |
| 3 | `Leads`               | `"Follow-ups and join requests"`  | Category toggles present |
| 4 | `Sales & payments in` | `"Sales and payments received"`   | Category toggles present |
| 5 | `Milestones`          | `"Summaries and goals"`           | Category toggles present |
| 6 | `AI insights`         | `"Members who may stop coming"`   | In-app **ON**, Push **OFF** |
| 7 | `Other`               | `"Everything else"`               | Category toggles present |

Additional global controls on `/notification-settings`:
- **`Urgent notifications`:** `Pop-up for urgent ones` checkbox (observed **ON** — overrides the category toggles above).
- **`Quiet hours`:** `No push from 10 pm to 7 am` checkbox (observed **OFF**; fixed window, no time pickers).
- **Copy mismatch:** Links/refers to `/settings` as `"My profile"`, while the `/settings` page header calls it `"Account settings"`.

### 5.2 In-app Bell Drawer — Live UI

- **Header:** Shows unread count (observed: `Notifications, 72 unread`) and `Mark all as read` action.
- **4 filter tabs:** `Recent`, `Unread <N>`, `This week`, `Last week`.
- **Footer links:** `See previous notifications`, `Settings` (routes to `/notification-settings`), `See all`.
- **Live notification kinds observed in drawer:**
  - Sales today
  - Inactive members
  - Revenue milestone *(corresponds to `branch_revenue_milestone`)*
  - Low attendance *(corresponds to `branch_low_attendance`)*
  - Daily summary *(corresponds to `branch_daily_summary`)*
  - Memberships ending in 7 days / expired today / activated today
  - Session pack ends soon / expired today (**with inline `Renew` & `Call now` actions!**)
  - Bookings ended today

### 5.3 Global browser push preference (`/settings`) — Live UI

- `Notification Preferences` switch on `/settings` toggles browser push permission *(persists/clears FCM token in `users/{uid}` — legacy code reference)*.

### 5.4 Push delivery & owner mirroring *(legacy code reference — not directly observable in browser UI)*

- **Push delivery:** Server resolves tokens (`appusers` then `users`) and sends FCM in chunks of 100.
- **In-app backing store:** Realtime list (limit 50) of `users/{uid}/notifications`.
- **Owner mirroring:** Subscription events mirrored to gym owners' in-app + branch archive; push with `persistInApp: false`.

---

## 6. Business Workflows

### 6.1 Configure notification preferences (primary — Live UI)

1. User opens `/notification-settings` (via `/workspace-settings` or bell drawer `Settings`).
2. Toggles `Show in the app` and `Push notifications` per category across the 7 categories.
3. Optionally toggles `Pop-up for urgent ones` (overrides category toggles) and `No push from 10 pm to 7 am` quiet hours.
4. For browser-level push permission, user navigates to `/settings` (`Notification Preferences`).

### 6.2 In-app review & inline action (primary — Live UI)

1. Staff opens header bell drawer (`Notifications, <N> unread`).
2. Switches between `Recent`, `Unread <N>`, `This week`, and `Last week`.
3. Acts inline on eligible items (e.g., `Renew`, `Call now` on session-pack alerts), clicks `Mark all as read`, or follows footer links (`See previous notifications`, `Settings`, `See all`).

### 6.3 Event → push (server) *(legacy code reference — not directly observable in browser UI)*

1. Business event (trigger/cron/inline) calls sender.
2. Resolve UID token (`appusers` then `users`).
3. Persist in-app doc (unless `persistInApp: false`).
4. Send FCM batch.

### 6.4 Scheduled alerts (alternate) *(legacy code reference — not directly observable in browser UI)*

- Daily crons emit overdue/expiry/inactivity/follow-up notifications.

### 6.5 Exceptional flows

- **Legacy URL `/settings/notifications`:** Returns raw React Router **404 Not Found**.
- **No token:** push skipped (in-app may still persist) *(legacy code reference)*.
- **Foreground:** `onMessageListener` shows native Notification *(legacy code reference)*.

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                       | Source                                                              |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| BR-1  | Token resolution order: `appusers` then `users`.                                                                                                                           | `sendBulkNotifications.ts:45-67` *(legacy code reference)*          |
| BR-2  | In-app docs persisted unless `persistInApp: false`.                                                                                                                        | `sendBulkNotifications.ts:86-119` *(legacy code reference)*         |
| BR-3  | FCM sent in chunks of 100.                                                                                                                                                 | `sendBulkNotifications.ts:144-198` *(legacy code reference)*        |
| BR-4  | Client writes own `fcmToken` to `users/{uid}`.                                                                                                                             | `messaging.ts:69-75` *(legacy code reference)*                      |
| BR-5  | Owner mirror avoids double-write via `persistInApp: false`.                                                                                                                | `gymOwnerNotifications.ts:151` *(legacy code reference)*            |
| BR-6  | Lead conversion sends `member_welcome` (not `lead_converted`).                                                                                                             | `onLeadConvertedNotifyMember` *(legacy code reference)*             |
| BR-7  | In-app docs are user-owned; users read/update own state.                                                                                                                   | `firestore.rules:1217-1219` *(legacy code reference)*               |
| BR-8  | Per-category muting IS supported on `/notification-settings` across 7 categories with separate In-app and Push toggles *(supersedes legacy global-only limitation)*.      | Live UI (`/notification-settings`)                                  |
| BR-9  | `Pop-up for urgent ones` overrides per-category toggles when enabled.                                                                                                      | Live UI (`/notification-settings`)                                  |
| BR-10 | Quiet hours window is fixed (`10 pm to 7 am`); no custom time pickers exist.                                                                                               | Live UI (`/notification-settings`)                                  |
| BR-11 | `branch_daily_summary`, `branch_low_attendance`, and `branch_revenue_milestone` are live in the bell drawer *(supersedes prior "defined, unused" classification for these 3)*. | Live UI (Bell drawer)                                               |

---

## 8. Validation Rules

### Client *(legacy code reference — not directly observable in browser UI)*

- In-app notification schema: `title`, `message`, `read`, `readAt?`, `type?`, `data?`, `timestamp?`.
- FCM token save requires VAPID key + permission grant.

### Server *(legacy code reference — not directly observable in browser UI)*

- `sendBulkNotifications` callable requires auth.
- Recipient must resolve to a token for push.

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

| Resource                    | Read              | Write                                    |
| --------------------------- | ----------------- | ---------------------------------------- |
| `users/{uid}/notifications` | self / superAdmin | self / superAdmin (server via Admin SDK) |
| `appusers/{uid}/**`         | owner             | owner; server writes                     |
| `users/{uid}.fcmToken`      | —                 | self (not in restricted-fields block)    |

---

## 9. Permission Matrix

*(Legacy code reference — not directly observable in browser UI.)*

| Operation            | Member   | Staff              | Owner  | Server  | Super Admin |
| -------------------- | -------- | ------------------ | ------ | ------- | ----------- |
| Receive member push  | ✅       | —                  | mirror | ✅ send | —           |
| Receive staff push   | —        | ✅                 | ✅     | ✅ send | —           |
| Read own in-app feed | ✅ (app) | ✅ (CRM)           | ✅     | —       | ✅ any      |
| Toggle push / prefs  | ✅       | ✅                 | ✅     | —       | ✅          |
| Send bulk            | —        | (callable, authed) | —      | ✅      | ✅          |

---

## 10. State Model

- In-app notification: `read: false → true` (with `readAt`) *(legacy code reference — not directly observable in browser UI)*. No deletion lifecycle observed in UI beyond `Mark all as read` / marking read.

---

## 11. Data Model

*(All collection paths, schemas, and constant lists below are legacy code references — not directly observable in browser UI — unless annotated as observed live.)*

### `{users|appusers}/{uid}/notifications/{id}`

`title`, `message`, `read`, `readAt?`, `type?`, `data?`, `timestamp?`/`createdAt`.

### `tenants/{tid}/branches/{bid}/notifications/{id}`

Gym-owner branch archive (mirror only).

### Token storage

`users/{uid}.fcmToken` + `fcmTokenUpdatedAt`; member-app `appusers/{uid}.fcmToken`.

### Notification type map (legacy sent list)

`payment_received`, `order_completed`, `payment_overdue`, `admin_pending_payments_summary`, `subscription_activated`, `subscription_renewed`, `subscription_expired`, `subscription_expiring_soon`, `admin_expiry_summary`, `member_inactivity`, `lead_followup_due`, `lead_followup_overdue`, `offer_published`, `member_welcome`, `member_profile_linked`, `lead_hot_assigned`.

### Status of previously "defined-but-unused" types

- **Now observed LIVE in bell drawer (`2026-12-30`):** `branch_daily_summary` (daily summary), `branch_low_attendance` (low attendance), `branch_revenue_milestone` (revenue milestone). Additionally, live bell drawer showed sales today, session pack ends soon / expired today, and bookings ended today alerts, and `/notification-settings` includes `AI insights` (`"Members who may stop coming"`).
- **Not verified live *(still listed in legacy `notificationTypes.ts` as unused)*:** `subscription_suspended`, `subscription_cancelled`, `lead_converted`, `attendance_checkin`, `attendance_milestone`, `attendance_expired_attempt`, `offer_expiring`.

---

## 12. Notification Senders (master map)

*(Legacy code reference — not directly observable in browser UI. Server senders for newly observed live branch/session/booking/AI notifications are not in the legacy map below.)*

| Type                             | Sender                                         | Recipient      | Trigger                                                  |
| -------------------------------- | ---------------------------------------------- | -------------- | -------------------------------------------------------- |
| `payment_received`               | `sendPaymentReceivedNotification`              | Member         | Inline after payment (sales handler / recordSalePayment) |
| `order_completed`                | `onOrderWritten`                               | Member         | Order fully paid                                         |
| `payment_overdue`                | `checkPendingPayments`                         | Member         | Cron `0 1 * * *` IST                                     |
| `admin_pending_payments_summary` | `checkPendingPayments`                         | Branch staff   | Same cron, overdue > 0                                   |
| `subscription_activated`         | `onSubscriptionWritten`                        | Member         | upcoming→active                                          |
| `subscription_renewed`           | `onSubscriptionWritten`                        | Member         | endDate extended                                         |
| `subscription_expired`           | `checkExpiredSubscriptions`                    | Member         | Cron `30 0 * * *` IST                                    |
| `subscription_expiring_soon`     | `checkExpiredSubscriptions`                    | Member         | Same cron (7/3 days)                                     |
| `admin_expiry_summary`           | `checkExpiredSubscriptions`                    | Branch staff   | Same cron (next 7 days)                                  |
| `member_inactivity`              | `checkInactivity`                              | Member         | Cron `0 2 * * *` IST                                     |
| `lead_followup_due`              | `checkLeadFollowUps`                           | Assigned staff | Cron `0 4 * * *` IST                                     |
| `lead_followup_overdue`          | `checkLeadFollowUps`                           | Branch staff   | Same cron (unassigned)                                   |
| `offer_published`                | `onOfferWritten`                               | Branch members | Offer → public                                           |
| `member_welcome`                 | `onLeadConvertedNotifyMember` / `verifyQrScan` | App user       | Lead won / phone match                                   |
| `member_profile_linked`          | `finalizeMemberLink` / `verifyQrScan`          | App user       | Join approved / QR lead                                  |
| `lead_hot_assigned`              | `verifyQrScan`                                 | Branch staff   | New hot QR lead                                          |
| _(owner mirror)_                 | `mirrorMemberNotificationsToGymOwners`         | Gym owners     | After subscription notifications                         |

---

## 13. Side Effects

*(Legacy code reference — not directly observable in browser UI.)*

| Operation          | Side effects                             |
| ------------------ | ---------------------------------------- |
| Send notification  | In-app doc(s) written; FCM push.         |
| Subscription event | Owner mirror to owners + branch archive. |
| Mark read          | Doc `read`/`readAt` updated.             |
| Push toggle off    | FCM token removed.                       |

---

## 14. Dependencies

**Upstream:** Sales/Payments (`07`/`08`), Subscriptions (`06`), Member-sessions (`10`/`20`), Facility bookings (`19`), Score.fit AI insights (`18`), Offers (`05`/`14`), Leads (`04`), Members (`03`), Settings (`16`, token/preference).

**Downstream:**

- **Member app:** push delivery via `appusers` *(legacy code reference)*.
- **Owners/staff:** operational alerts and inline `Renew` / `Call now` actions in bell drawer.

---

## 15. Failure Conditions

| Scenario                        | Behavior                                                                 |
| ------------------------------- | ------------------------------------------------------------------------ |
| Legacy `/settings/notifications`| Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`) (live UI).  |
| No FCM token                    | Push skipped (in-app may persist) *(legacy code reference)*.             |
| Permission denied (browser)     | No token saved; no push *(legacy code reference)*.                       |
| Member-app vs CRM feed mismatch | CRM bell reads `users`, not `appusers` *(legacy code reference)*.        |

---

## 16. Edge Cases & Live UI Quirks

- **Copy mismatch:** `/notification-settings` links/refers to `/settings` as `"My profile"`, while the `/settings` header displays `"Account settings"`.
- **Fixed quiet hours:** `No push from 10 pm to 7 am` cannot be customized (no time pickers).
- **Split preference locations:** Per-category and quiet-hours preferences live on `/notification-settings`; the global browser push switch remains on `/settings` (`Notification Preferences`).
- **CRM bell does not read `appusers`** — member notifications not shown in CRM *(legacy code reference)*.
- **Owner mirror** uses `persistInApp: false` to avoid double in-app writes *(legacy code reference)*.
- **Lead conversion** uses `member_welcome`, leaving `lead_converted` unused *(legacy code reference)*.
- **Foreground push** rendered via native Notification API with PWA icons *(legacy code reference)*.

---

## 17. External Integrations

| Integration                       | Purpose                                                      |
| --------------------------------- | ------------------------------------------------------------ |
| Firebase Cloud Messaging          | Push delivery *(legacy code reference)*.                     |
| Cloud Scheduler                   | Daily notification crons *(legacy code reference)*.          |
| Firestore triggers                | Event-driven notifications *(legacy code reference)*.        |
| Service worker / Notification API | Foreground/background display *(legacy code reference)*.     |

> No email/SMS notification channel *(legacy code reference)*.

---

## 18. Known Functional Limitations

| Item                                    | Status                      | Evidence                                                                                          |
| --------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| Legacy `/settings/notifications` route  | **404 Not Found**           | Raw React Router error page; active page is `/notification-settings`.                             |
| Customizable quiet-hours window         | **Not implemented**         | Fixed `10 pm to 7 am` checkbox only; no time pickers.                                             |
| Label mismatch with `/settings`         | **Copy mismatch**           | `/notification-settings` calls `/settings` `"My profile"` vs header `"Account settings"`.         |
| Email notifications                     | **Not implemented**         | No mail provider in functions *(legacy code reference)*.                                          |
| 7 remaining legacy notification types   | **Not verified / unused**   | `subscription_suspended`, `subscription_cancelled`, `lead_converted`, `attendance_checkin`, `attendance_milestone`, `attendance_expired_attempt`, `offer_expiring` *(legacy code reference)*. |
| CRM feed for member notifications       | **Not surfaced**            | Bell reads `users` only *(legacy code reference)*.                                                |
| Tenant notification templates           | **Superseded / unverified** | Old `GymSettingsNotifications` dummy removed at `/settings/notifications` (now 404); invoice message template lives on `/tenant-settings` instead. |

---

## 19. Traceability

*(Legacy code reference — not directly observable in browser UI.)*

| Behavior       | Implementation                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types          | `functions/src/notificationTypes.ts`                                                                                                                 |
| Send infra     | `functions/src/sendBulkNotifications.ts` (`sendPushNotificationsInBatch`, callable)                                                                  |
| Owner mirror   | `functions/src/gymOwnerNotifications.ts`                                                                                                             |
| Triggers       | `functions/src/triggers/{paymentTriggers,subscriptionTriggers,offerTriggers,leadTriggers}.ts`                                                        |
| Crons          | `functions/src/{checkPendingPayments,checkExpiredSubscriptions,checkInactivity,checkLeadFollowUps}.ts`                                               |
| Inline senders | `functions/src/sales/{paymentReceivedNotification.ts,handler.ts,recordSalePaymentHandler.ts}`, `verifyQrScan.ts`, `finalizeMemberLink.ts`            |
| Client token   | `src/firebase/messaging.ts`, `src/App.tsx`                                                                                                           |
| In-app feed    | `src/features/notifications/{model/schema.ts,notificationsService.ts}`, `InAppNotificationContext.tsx`, `NotificationCenter.tsx`, `NotificationBell` |
| Preference     | `NotificationSettings.tsx`                                                                                                                           |
| Rules          | `firestore.rules` (users subcollections 1217-1219, appusers 1207-1214)                                                                               |
