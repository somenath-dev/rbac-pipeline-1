# 17 — Notifications

## 1. Module Overview

### Purpose

Delivers **push notifications** (Firebase Cloud Messaging) to members, staff, and gym owners, and persists **in-app notification** documents for a CRM notification feed. Notifications are triggered by Firestore triggers, scheduled jobs, and inline calls from business operations.

### Scope

- 26 notification types (16 sent, 10 defined-but-unused).
- FCM push to `users` and member-app `appusers` tokens.
- In-app feed (`users/{uid}/notifications`) with bell UI.
- Gym-owner mirroring of member notifications.
- User push on/off preference (no per-type muting).

> **No transactional email** channel exists (only auth/invite emails).

### Business Objectives

- Timely member engagement (payments, expiries, offers, inactivity).
- Staff operational alerts (overdue payments, expiries, follow-ups, hot leads).

### Responsibilities

- Resolve recipient FCM tokens.
- Persist in-app docs and send batched push.
- Mirror key member events to owners.

---

## 2. Business Concepts

| Concept                  | Definition                                                          |
| ------------------------ | ------------------------------------------------------------------- |
| **Notification type**    | Constant from `NOTIFICATION_TYPES` (e.g. `payment_received`).       |
| **Push**                 | FCM message to a device token.                                      |
| **In-app notification**  | `{collection}/{uid}/notifications/{id}` doc rendered in bell feed.  |
| **Recipient resolution** | UID → `appusers/{uid}.fcmToken` first, then `users/{uid}.fcmToken`. |
| **Owner mirror**         | Duplicate of member notifications to gym owners (admins).           |
| **persistInApp**         | Flag controlling whether an in-app doc is written.                  |

---

## 3. Actors

| Actor                        | Responsibilities / Permissions                                     |
| ---------------------------- | ------------------------------------------------------------------ |
| **Member (app user)**        | Receives member notifications; reads own feed.                     |
| **Staff (CRM user)**         | Receives staff alerts; reads own `users/{uid}/notifications` bell. |
| **Gym owner (admin)**        | Receives mirrored member events.                                   |
| **Cloud Functions (server)** | Send all notifications (Admin SDK).                                |
| **Super Admin**              | Read any user's notifications.                                     |

---

## 4. Entry Points

| Entry point                             | Type        | Trigger                                  |
| --------------------------------------- | ----------- | ---------------------------------------- |
| `sendPushNotificationsInBatch`          | Server util | Resolve tokens, persist, push.           |
| `sendBulkNotifications`                 | Callable    | Authenticated bulk send.                 |
| Firestore triggers                      | Server      | Order/subscription/offer/lead events.    |
| Scheduled jobs (cron)                   | Server      | Overdue/expiry/inactivity/follow-up.     |
| Inline calls                            | Server      | Payment received, member welcome.        |
| `NotificationBell`/`NotificationCenter` | UI          | CRM feed.                                |
| `App.tsx` FCM init                      | Client      | Token registration + foreground handler. |

---

## 5. Features

### 5.1 Push notifications

- **Purpose:** Real-time alerts.
- **Description:** Server resolves tokens and sends FCM in chunks of 100.
- **Preconditions:** Recipient has `fcmToken`.

### 5.2 In-app feed

- **Purpose:** CRM notification history.
- **Description:** Realtime list (limit 50) of `users/{uid}/notifications`; bell with unread; mark read / mark all read.
- **Preconditions:** Signed-in staff.

### 5.3 Owner mirroring

- **Purpose:** Owners track member lifecycle.
- **Description:** Subscription events mirrored to gym owners' in-app + branch archive; push with `persistInApp: false`.

### 5.4 Push preference

- **Purpose:** Opt in/out.
- **Description:** `NotificationSettings` toggles browser push by saving/deleting FCM token. No per-type muting.

---

## 6. Business Workflows

### 6.1 Event → push (primary)

1. Business event (trigger/cron/inline) calls sender.
2. Resolve UID token (`appusers` then `users`).
3. Persist in-app doc (unless `persistInApp: false`).
4. Send FCM batch.

### 6.2 In-app read (primary)

1. Staff opens bell; realtime feed renders.
2. Mark read updates doc; unread count decrements.

### 6.3 Scheduled alerts (alternate)

- Daily crons emit overdue/expiry/inactivity/follow-up notifications.

### 6.4 Exceptional flows

- **No token:** push skipped (in-app may still persist).
- **Foreground:** `onMessageListener` shows native Notification.

---

## 7. Business Rules

| #    | Rule                                                           | Source                             |
| ---- | -------------------------------------------------------------- | ---------------------------------- |
| BR-1 | Token resolution order: `appusers` then `users`.               | `sendBulkNotifications.ts:45-67`   |
| BR-2 | In-app docs persisted unless `persistInApp: false`.            | `sendBulkNotifications.ts:86-119`  |
| BR-3 | FCM sent in chunks of 100.                                     | `sendBulkNotifications.ts:144-198` |
| BR-4 | Client writes own `fcmToken` to `users/{uid}`.                 | `messaging.ts:69-75`               |
| BR-5 | Owner mirror avoids double-write via `persistInApp: false`.    | `gymOwnerNotifications.ts:151`     |
| BR-6 | Lead conversion sends `member_welcome` (not `lead_converted`). | `onLeadConvertedNotifyMember`      |
| BR-7 | In-app docs are user-owned; users read/update own state.       | `firestore.rules:1217-1219`        |
| BR-8 | No per-type muting; only global push on/off.                   | `NotificationSettings.tsx`         |
| BR-9 | 10 notification types defined but never sent.                  | `notificationTypes.ts`             |

---

## 8. Validation Rules

### Client

- In-app notification schema: `title`, `message`, `read`, `readAt?`, `type?`, `data?`, `timestamp?`.
- FCM token save requires VAPID key + permission grant.

### Server

- `sendBulkNotifications` callable requires auth.
- Recipient must resolve to a token for push.

### Firestore Rules

| Resource                    | Read              | Write                                    |
| --------------------------- | ----------------- | ---------------------------------------- |
| `users/{uid}/notifications` | self / superAdmin | self / superAdmin (server via Admin SDK) |
| `appusers/{uid}/**`         | owner             | owner; server writes                     |
| `users/{uid}.fcmToken`      | —                 | self (not in restricted-fields block)    |

---

## 9. Permission Matrix

| Operation            | Member   | Staff              | Owner  | Server  | Super Admin |
| -------------------- | -------- | ------------------ | ------ | ------- | ----------- |
| Receive member push  | ✅       | —                  | mirror | ✅ send | —           |
| Receive staff push   | —        | ✅                 | ✅     | ✅ send | —           |
| Read own in-app feed | ✅ (app) | ✅ (CRM)           | ✅     | —       | ✅ any      |
| Toggle own push      | ✅       | ✅                 | ✅     | —       | ✅          |
| Send bulk            | —        | (callable, authed) | —      | ✅      | ✅          |

---

## 10. State Model

In-app notification: `read: false → true` (with `readAt`). No deletion lifecycle in UI beyond mark-read.

---

## 11. Data Model

### `{users|appusers}/{uid}/notifications/{id}`

`title`, `message`, `read`, `readAt?`, `type?`, `data?`, `timestamp?`/`createdAt`.

### `tenants/{tid}/branches/{bid}/notifications/{id}`

Gym-owner branch archive (mirror only).

### Token storage

`users/{uid}.fcmToken` + `fcmTokenUpdatedAt`; member-app `appusers/{uid}.fcmToken`.

### Notification type map (sent)

`payment_received`, `order_completed`, `payment_overdue`, `admin_pending_payments_summary`, `subscription_activated`, `subscription_renewed`, `subscription_expired`, `subscription_expiring_soon`, `admin_expiry_summary`, `member_inactivity`, `lead_followup_due`, `lead_followup_overdue`, `offer_published`, `member_welcome`, `member_profile_linked`, `lead_hot_assigned`.

### Defined-but-unused

`subscription_suspended`, `subscription_cancelled`, `lead_converted`, `attendance_checkin`, `attendance_milestone`, `attendance_expired_attempt`, `offer_expiring`, `branch_daily_summary`, `branch_low_attendance`, `branch_revenue_milestone`.

---

## 12. Notification Senders (master map)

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

| Operation          | Side effects                             |
| ------------------ | ---------------------------------------- |
| Send notification  | In-app doc(s) written; FCM push.         |
| Subscription event | Owner mirror to owners + branch archive. |
| Mark read          | Doc `read`/`readAt` updated.             |
| Push toggle off    | FCM token removed.                       |

---

## 14. Dependencies

**Upstream:** Sales/Payments (`07`/`08`), Subscriptions (`06`), Member-sessions (`10`), Offers (`05`/`14`), Leads (`04`), Members (`03`), Settings (`16`, token/preference).

**Downstream:**

- **Member app:** push delivery via `appusers`.
- **Owners/staff:** operational alerts.

---

## 15. Failure Conditions

| Scenario                        | Behavior                                |
| ------------------------------- | --------------------------------------- |
| No FCM token                    | Push skipped (in-app may persist).      |
| Permission denied (browser)     | No token saved; no push.                |
| Member-app vs CRM feed mismatch | CRM bell reads `users`, not `appusers`. |
| Defined-unused type emitted     | Never (no sender).                      |

---

## 16. Edge Cases

- **CRM bell does not read `appusers`** — member notifications not shown in CRM.
- **Owner mirror** uses `persistInApp: false` to avoid double in-app writes.
- **Lead conversion** uses `member_welcome`, leaving `lead_converted` unused.
- **No per-type preferences** — global toggle only.
- **Foreground push** rendered via native Notification API with PWA icons.

---

## 17. External Integrations

| Integration                       | Purpose                        |
| --------------------------------- | ------------------------------ |
| Firebase Cloud Messaging          | Push delivery.                 |
| Cloud Scheduler                   | Daily notification crons.      |
| Firestore triggers                | Event-driven notifications.    |
| Service worker / Notification API | Foreground/background display. |

> No email/SMS notification channel.

---

## 18. Known Functional Limitations

| Item                              | Status              | Evidence                       |
| --------------------------------- | ------------------- | ------------------------------ |
| Email notifications               | **Not implemented** | No mail provider in functions. |
| Per-type notification preferences | **Not implemented** | Global toggle only.            |
| Tenant notification templates     | **Dummy**           | `GymSettingsNotifications`.    |
| 10 notification types             | **Defined, unused** | `notificationTypes.ts`.        |
| CRM feed for member notifications | **Not surfaced**    | Bell reads `users` only.       |
| Branch summary notifications      | **Defined, unused** | `branch_*` types.              |

---

## 19. Traceability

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
