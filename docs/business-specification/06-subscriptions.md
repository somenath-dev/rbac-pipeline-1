# 06 — Subscriptions

## 1. Module Overview

### Purpose

A **subscription** is a member's time-bound membership entitlement created when a **Plan** is sold. It governs whether a member is "active" and drives expiry, renewal queueing, pausing, and entitlement projection onto the member record.

### Scope

- Subscription lifecycle: `active`, `upcoming` (queued), `expired`, `paused`, `cancelled`.
- Queue/stacking of consecutive subscriptions per member.
- Daily expiry + activation cron.
- Pause/extend integration.
- Projection onto `member.status` and `member.subscriptionId`.

Plan catalog is `05`. Sale creation is `07`. Member status derivation is `03`.

### Business Objectives

- Single source of truth for "is this member currently entitled?".
- Allow back-to-back renewals via queueing without overlapping windows.
- Preserve sold values via plan snapshot (non-retroactive).

### Responsibilities

- Persist subscriptions per branch.
- Compute start/end dates and status at sale and via cron.
- Recompute member entitlement on every subscription change.

---

## 2. Business Concepts

| Concept                 | Definition                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Subscription**        | `.../subscriptions/{id}`: member's membership entitlement with `planId`, plan snapshot, `startDate`/`endDate`, `status`. |
| **Active**              | Currently entitled: `status == 'active'`, `endDate >= businessToday`.                                                    |
| **Upcoming (queued)**   | Future entitlement waiting behind an active/paused subscription; `endDate: null` until activated.                        |
| **Expired**             | Past `endDate`; set at sale (backdated) or by daily cron.                                                                |
| **Paused**              | Temporarily suspended via member-pause functions; `endDate` extended on reactivation.                                    |
| **Cancelled**           | Terminated manually, by guard triggers, or by refund/void reversal.                                                      |
| **Business today**      | Date-only "now" in `Asia/Kolkata` (override via `SUBSCRIPTION_BUSINESS_TIMEZONE`).                                       |
| **Plan snapshot**       | Copy of the plan (`duration`, `price`) stored on the subscription at sale.                                               |
| **Keeper subscription** | The single subscription whose id is projected onto `member.subscriptionId`.                                              |

> **Note:** No `queued` or `future` status exists in code — the queued state is `upcoming`. `pending` and `suspended` are selectable in the UI form but have no automated backend lifecycle.

---

## 3. Actors

| Actor                                  | Responsibilities / Permissions                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Staff with `subscriptions:*`**       | View/create/update/cancel subscriptions (subject to rules).                                                               |
| **Linked member**                      | Read own subscriptions.                                                                                                   |
| **Sale engine (Cloud Function)**       | Creates subscriptions during checkout (server-owned).                                                                     |
| **Cron (`checkExpiredSubscriptions`)** | Enqueue branch lifecycle tasks that expire active subs, activate due upcoming subs, and send simplified lifecycle alerts. |
| **Pause functions**                    | Set/clear `paused` and extend `endDate`.                                                                                  |
| **Guard triggers**                     | Auto-cancel invalid subscriptions.                                                                                        |
| **Super Admin**                        | Full access.                                                                                                              |

---

## 4. Entry Points

| Entry point                            | Type                  | Trigger                                            |
| -------------------------------------- | --------------------- | -------------------------------------------------- |
| `/subscriptions`, `/subscriptions/:id` | Routes                | List + detail; manual cancel/edit.                 |
| Member detail / drawer / timeline      | UI                    | Embedded subscription history, active-plan banner. |
| `completeSale` (POS)                   | Cloud Function        | Creates subscriptions from sold plans.             |
| `checkExpiredSubscriptions`            | Cron `30 0 * * *` IST | Starts per-branch subscription lifecycle tasks.    |
| `processBranchSubscriptionLifecycle`   | Cloud Tasks worker    | Paged expiry, activation, and lifecycle alerts.    |
| `onSubscriptionWritten`                | Trigger               | Activation/renewal push notifications.             |
| `onSubscriptionQueueGuard`             | Trigger               | Auto-cancel overlapping upcoming.                  |
| `onSubscriptionStatusDateGuard`        | Trigger               | Auto-cancel inconsistent active/expired dates.     |
| `onSubscriptionEntitlementWritten`     | Trigger               | Recompute member entitlement.                      |
| Pause/refund/void callables            | Cloud Functions       | Pause/cancel subscriptions.                        |

---

## 5. Features

### 5.1 Subscription creation at sale

- **Purpose:** Grant membership when a plan is purchased.
- **Description:** POS checkout (`completeSale`) creates a subscription per plan line with plan snapshot, computed dates, and status (active or upcoming).
- **Preconditions:** Valid active plan; member eligible.
- **Postconditions:** Subscription persisted; member entitlement recomputed.

### 5.2 Queueing (stacking)

- **Purpose:** Sell renewals before current expires without overlap.
- **Description:** If member has an active/paused subscription, the new one is `upcoming`, starting `activeEnd + 1 day`, `endDate: null` until activated.
- **Preconditions:** Existing blocking subscription or future manual start.
- **Postconditions:** Upcoming subscription queued by `createdAt`.

### 5.3 Daily expiry

- **Purpose:** Mark lapsed memberships.
- **Description:** Cron sets active subs with `endDate < businessToday` to `expired` and notifies members.

### 5.4 Upcoming activation

- **Purpose:** Promote queued subscription when prior ends.
- **Description:** Cron activates one due `upcoming` sub per member per run, computing `endDate = today + plan.duration`.

### 5.5 Expiring-soon alerts

- **Purpose:** Renewal nudges.
- **Description:** Member notifications at 7 and 3 days before expiry; staff summary for next 7 days.

### 5.6 Manual cancel

- **Purpose:** Staff termination.
- **Description:** UI sets `status: 'cancelled'` and triggers member recompute.

### 5.7 Pause/extend

- **Purpose:** Freeze membership.
- **Description:** Pause sets `status: 'paused'` + pause fields; reactivation extends `endDate` by paused days and restores `active`. (See `03`.)

---

## 6. Business Workflows

### 6.1 Sale → subscription (primary)

1. POS resolves plan line; `duration = plan.duration || 30`.
2. Engine loads blocking subs (`status in ['active','paused']`), takes max effective end.
3. If a blocking active end exists → `upcoming`, `startDate = manualStart ?? activeEnd + 1 day`, `endDate: null`.
4. Else if `manualStart > today` → `upcoming`, `endDate: null`.
5. Else → `active`, `startDate = manualStart ?? today`, `endDate = startDate + duration`; if `endDate < today` → `expired`.
6. Write subscription with `orderId`/`invoiceId`/`paymentStatus`; recompute member.

### 6.2 Daily cron

1. **Expire:** active subs `endDate < businessToday` → `expired` + member push.
2. **Activate:** sort `upcoming` by `createdAt` asc; for each member/branch (one per run), if `startDate <= today` and no remaining active/paused blocker → set `active`, `startDate = today`, `endDate = today + plan.duration`.
3. **Expiring soon:** notify members 7/3 days out; staff summary next 7 days.

### 6.3 Pause (alternate)

1. Pause active subscription → `paused`, store `prePauseEndDate`/`prePauseStatus`, `pauseMaxEndDate`.
2. Reactivate (manual or `checkPausedMemberItems` cron when max elapsed) → `endDate = prePauseEndDate + actualPausedDays`, `status: 'active'`; revalidate downstream upcoming subs.

### 6.4 Cancel/refund (alternate)

- Manual UI cancel → `cancelled`.
- Order refund/cancel/void → `reverseFulfillmentForOrder` sets linked subs `status: 'cancelled'`, `paymentStatus: 'refunded'` + refund metadata; member recompute.

### 6.5 Exceptional flows

- **Overlapping upcoming start:** `onSubscriptionQueueGuard` cancels with `queueValidationError`.
- **Inconsistent active/expired dates:** `onSubscriptionStatusDateGuard` cancels.
- **Pause extends active end past an upcoming start:** `revalidateUpcomingSubscriptionsAfterActiveEndChange` cancels overlapping upcoming.

### 6.6 State Diagram

```
[sale] --immediate--> active --endDate<today (cron/sale)--> expired
[sale] --blocked/future--> upcoming --cron activation--> active
upcoming --overlap guard / pause revalidation--> cancelled
active --pause--> paused --reactivate(+extend end)--> active
active|upcoming|paused --manual cancel / refund / void / status-date guard--> cancelled
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                           | Source                                                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| BR-1  | Required: `memberId`, `planId`.                                                                                                                                                | `subscriptions/model/schema.ts`                                            |
| BR-2  | Status ∈ active/upcoming/pending/expired/cancelled/suspended/paused.                                                                                                           | schema                                                                     |
| BR-3  | Duration default 30 days if plan snapshot lacks `duration`.                                                                                                                    | `fulfillment.ts:47-49`                                                     |
| BR-4  | Blocking subs for queueing = `status in ['active','paused']`.                                                                                                                  | `repository.ts:379-389`                                                    |
| BR-5  | Queued start ≥ `activeEnd + 1 calendar day`; violation → HttpsError at sale.                                                                                                   | `fulfillment.ts:60-65`, `subscriptionQueueValidation.ts`                   |
| BR-6  | Upcoming subs have `endDate: null` until cron activation.                                                                                                                      | `fulfillment.ts`, `checkExpiredSubscriptions.ts`                           |
| BR-7  | Branch lifecycle tasks expire active subs with `endDate < businessToday` in 500-document pages.                                                                                | `checkExpiredSubscriptions.ts`, `subscriptionLifecycle/branchMutations.ts` |
| BR-8  | Branch lifecycle tasks activate ≤1 upcoming per member/branch per run, ordered by start date and `createdAt`; requires `plan.duration` and no remaining active/paused blocker. | `checkExpiredSubscriptions.ts`, `subscriptionLifecycle/branchMutations.ts` |
| BR-9  | Active requires `endDate >= businessToday`; expired requires `endDate < businessToday` (guard auto-cancels violations).                                                        | `onSubscriptionStatusDateGuard`, `subscriptionQueueValidation.ts:139-151`  |
| BR-10 | Reactivation extends `endDate` by actual paused days.                                                                                                                          | `itemOperations.ts`, `pauseMath.ts`                                        |
| BR-11 | Refund/void/cancel of order reverses linked subs → `cancelled` + `refunded`.                                                                                                   | `fulfillmentReversal.ts`                                                   |
| BR-12 | `paymentStatus` at sale = `paid` only if order fully paid, else `pending`.                                                                                                     | `helpers.ts:158-161`                                                       |
| BR-13 | Plan snapshot stored on subscription; later plan edits non-retroactive.                                                                                                        | `fulfillment.ts:84-98`                                                     |
| BR-14 | Every status/endDate/memberId change recomputes member entitlement.                                                                                                            | `onSubscriptionEntitlementWritten`                                         |
| BR-15 | Business calendar is `Asia/Kolkata` (date-only).                                                                                                                               | `subscriptionQueueValidation.ts:82-112`                                    |

---

## 8. Validation Rules

### Client (Zod / UI)

- `SubscriptionSchema`: `memberId`, `planId` required; status enum; dates nullable strings; `.passthrough()`.
- Form defaults: 30-day window, `status: 'active'`, `paymentStatus: 'pending'`; payment-status menu adds `paid/refunded/waived/partial/overdue`.
- Queue rules mirrored client-side (`subscriptionQueueRules.ts`).

### Server

- Sale: duration fallback, queue-overlap rejection, date computation.
- Guards: active/expired date consistency; queue-overlap.

### Firestore Rules (`firestore.rules` ~505-551)

| Op           | Rule                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Read         | superAdmin / staff `subscriptions:read` / linked member / app-user branch context.                                                            |
| Create       | staff `subscriptions:create`; if status active/upcoming → member must exist + `status=='active'` + not deleted.                               |
| Update       | staff `subscriptions:update` + `!isClientPauseFieldUpdate()` + same member-eligibility check.                                                 |
| Delete       | staff `subscriptions:delete`.                                                                                                                 |
| Pause fields | Client cannot write `pauseStatus/activePauseId/pauseStartDate/pauseMaxEndDate/pauseMaxDays/pausedAt/pausedBy/prePauseStatus/prePauseEndDate`. |

---

## 9. Permission Matrix

| Operation          | Staff (`subscriptions:*`)   | Linked member | Server         | Super Admin   |
| ------------------ | --------------------------- | ------------- | -------------- | ------------- |
| Read               | ✅ read                     | ✅ own        | ✅             | ✅            |
| Create (manual)    | ✅ create (eligible member) | ❌            | ✅ (sale)      | ✅            |
| Update / cancel    | ✅ update (no pause fields) | ❌            | ✅             | ✅            |
| Pause / reactivate | ❌ direct                   | ❌            | ✅ (callables) | via callables |
| Expire / activate  | ❌                          | ❌            | ✅ (cron)      | —             |
| Delete             | ✅ delete                   | ❌            | ✅             | ✅            |

---

## 10. State Model

States: `active`, `upcoming`, `expired`, `paused`, `cancelled` (active lifecycle); `pending`, `suspended` exist in schema/UI but no automated transitions.

| From                   | To        | Trigger                                    |
| ---------------------- | --------- | ------------------------------------------ |
| (new)                  | active    | Sale immediate                             |
| (new)                  | upcoming  | Sale blocked/future start                  |
| (new)                  | expired   | Sale backdated end                         |
| upcoming               | active    | Cron activation                            |
| upcoming               | cancelled | Queue guard / pause revalidation           |
| active                 | expired   | Cron / sale                                |
| active                 | paused    | Pause function                             |
| paused                 | active    | Reactivation (+extend end)                 |
| active/upcoming/paused | cancelled | Manual / refund / void / status-date guard |

---

## 11. Data Model

### `.../subscriptions/{id}`

Required: `memberId`, `planId`. Plus `plan` (snapshot), `startDate`, `endDate` (nullable), `status`, `paymentStatus`, `amountPaid`, `orderId`, `invoiceId`, `createdBy`, timestamps. Pause fields (server): `pauseStatus`, `activePauseId`, `pauseStartDate`, `pauseMaxEndDate`, `pauseMaxDays`, `pausedAt`, `pausedBy`, `prePauseStatus`, `prePauseEndDate`. Reversal fields: `refundedAt/By`, `refundPaymentId`, `refundReasonCode/Note`, `cancelledAt/By`, `queueValidationError/At`.

### Relationships

- `memberId` → member (`member.subscriptionId` points back to keeper).
- `planId` + `plan` snapshot → plan catalog (`05`).
- `orderId`/`invoiceId` → sale order/invoice (`07`/`09`).

### Derived / projected

- `member.status` (`active/inactive/suspended/expired`) and `member.subscriptionId` via entitlement derivation.
- Effective end while paused = `prePauseEndDate`.

### ID

`stableId('subscription', `${orderId}_${lineId}`)` → deterministic, idempotent across retries.

---

## 12. Business Calculations

### 12.1 Active end date

`endDate = addCalendarDaysToYmd(startDate, duration)`, `duration = plan.duration || 30`. (`fulfillment.ts`)

### 12.2 Queue start

`startDate = manualStart ?? addCalendarDaysToYmd(activeEnd, 1)`; `endDate = null`. (`fulfillment.ts:52-81`)

### 12.3 Cron activation

`startDate = max(storedStartDate, businessToday, latestPriorEndDate + 1)`; `endDate = addCalendarDaysToYmd(startDate, plan.duration)`. Activation runs inside branch lifecycle tasks.

### 12.4 Pause extension

`extendEndDateByDays(prePauseEndDate, actualPausedDays)`; `actualPausedDays = inclusivePausedDays(start,end)`. (`pauseMath.ts`)

### 12.5 Effective end (queue blocking while paused)

`effectiveSubscriptionEndDate = paused ? prePauseEndDate : endDate`. (`entitlementPause.ts:34-41`)

### 12.6 Member keeper selection

Prefer existing `member.subscriptionId` if still active; else latest `endDate` (fallback `createdAt`). (`entitlementPicker.ts:36-51`)

---

## 13. Side Effects

| Operation                      | Side effects                                                             |
| ------------------------------ | ------------------------------------------------------------------------ |
| Create/update subscription     | `onSubscriptionEntitlementWritten` → member recompute.                   |
| Activation (`upcoming→active`) | `onSubscriptionWritten` push notification.                               |
| Renewal (endDate extended)     | `onSubscriptionWritten` renewal push.                                    |
| Cron expire                    | `expired` + member expiry push.                                          |
| Expiring soon                  | Member 7/3-day push; staff summary push.                                 |
| Pause/reactivate               | Member pause-projection fields updated; downstream upcoming revalidated. |
| Refund/void/cancel order       | Linked subs cancelled/refunded; member recompute.                        |

---

## 14. Dependencies

**Upstream:** Plans (`05`, snapshot + duration), Sales (`07`, creation), Members (`03`, eligibility), Tenant (branch scope, timezone), Pause functions.

**Downstream:**

- **Members (`03`):** status + `subscriptionId` projection.
- **Notifications (`17`):** activation/renewal pushes, no-upcoming expiry warnings, and branch owner lifecycle summaries.
- **Reports (`15`):** active/expiring counts, revenue via order/payment.
- **Sales (`07`):** refund/void reversal.

---

## 15. Failure Conditions

| Scenario                                     | Behavior                                                |
| -------------------------------------------- | ------------------------------------------------------- |
| Queued start overlaps active window          | Sale rejects (HttpsError); or guard cancels post-write. |
| Create active/upcoming for ineligible member | Firestore rule denies.                                  |
| Client attempts pause-field write            | Rule denies (`isClientPauseFieldUpdate`).               |
| Inconsistent active/expired dates            | Guard auto-cancels.                                     |
| Upcoming activation without `plan.duration`  | Activation skipped.                                     |
| Member already has active/paused blocker     | Activation skipped that run.                            |

---

## 16. Edge Cases

- **Backdated sale:** computed `endDate < today` → created `expired`.
- **Multi-line same cart:** `latestKnownActiveEnd` updates per line so later plan lines queue after earlier ones.
- **One activation per member per run:** multiple queued subs activate across successive daily runs, not all at once.
- **Paused effective end:** queue blocking uses `prePauseEndDate`, not extended end.
- **`pending`/`suspended` status:** UI-only; no automated handling.
- **Idempotent IDs:** retried sale won't duplicate subscriptions.

---

## 17. External Integrations

| Integration              | Purpose                                                                        |
| ------------------------ | ------------------------------------------------------------------------------ |
| Firebase Cloud Messaging | Activation, renewal, expiry, expiring-soon notifications, and owner summaries. |
| Cloud Scheduler (cron)   | Daily lifecycle orchestration at 00:30 IST.                                    |
| Cloud Tasks              | Per-branch paged expiry, activation, and notification work.                    |

---

## 18. Known Functional Limitations

| Item                                        | Status                                        | Evidence                                             |
| ------------------------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| `pending` / `suspended` subscription status | **UI-only, no backend lifecycle**             | No CF writes these to subscriptions.                 |
| `queued` / `future` status                  | **Do not exist**                              | Queue uses `upcoming`.                               |
| Auto-renewal / recurring billing            | **Not implemented**                           | Cron only activates pre-sold queued subs; no charge. |
| Proration on mid-cycle change               | **Not implemented**                           | No proration logic.                                  |
| Manual subscription create via client       | **Allowed by rules but bypasses sale engine** | Has no order/invoice linkage unless via POS.         |

---

## 19. Traceability

| Behavior                    | Implementation                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Schema                      | `src/features/subscriptions/model/schema.ts`                                                                              |
| Service                     | `src/features/subscriptions/subscriptionsService.ts`                                                                      |
| Backend repo                | `functions/src/sales/repository.ts` (`createSubscription` 451, `updateSubscription` 832)                                  |
| Sale creation/date math     | `functions/src/sales/fulfillment.ts:47-104`                                                                               |
| Queue validation            | `functions/src/utils/subscriptionQueueValidation.ts`                                                                      |
| Expiry/activation lifecycle | `functions/src/checkExpiredSubscriptions.ts`, `functions/src/subscriptionLifecycle/`                                      |
| Paused-item cron            | `functions/src/checkPausedMemberItems.ts`                                                                                 |
| Triggers                    | `functions/src/triggers/subscriptionTriggers.ts`, `entitlementProjection.ts`                                              |
| Member derivation           | `functions/src/members/deriveMemberEntitlementState.ts`, `recomputeMemberEntitlement.ts`, `entitlementPicker.ts`          |
| Pause math/patches          | `functions/src/members/memberPause/{pauseMath.ts,itemOperations.ts,entitlementPause.ts}`                                  |
| Reversal                    | `functions/src/sales/fulfillmentReversal.ts`                                                                              |
| UI                          | `src/features/subscriptions/components/{SubscriptionsPage,SubscriptionDetailPage,SubscriptionForm,SubscriptionsList}.tsx` |
| Rules                       | `firestore.rules` ~505-551                                                                                                |
