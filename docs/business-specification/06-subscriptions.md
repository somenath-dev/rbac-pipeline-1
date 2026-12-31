# 06 — Subscriptions

> **Live UI Audit:** Audited `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). All backend/Firestore/Cloud Function/cron/schema details retained from prior source documentation are explicitly labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

A **subscription** is a member's time-bound membership entitlement created when a **Plan** is sold. It governs whether a member is "active" and drives expiry, renewal queueing, pausing, and entitlement projection onto the member record.

### Scope

- Live UI management under the unified `Sales` workspace at `/sales/memberships` (legacy `/subscriptions` redirects here), plus embedded `Subscriptions` tab on `/members/:id`, POS `New Sale` (`Memberships` tab), renewal policies in `/sales-access`, and pause policy in `/member-settings`.
- Subscription lifecycle: `active`, `upcoming` (queued), `expired`, `paused`, `cancelled` *(lifecycle mechanics are legacy code reference — not directly observable in browser UI)*.
- Queue/stacking of consecutive subscriptions per member *(legacy code reference — not directly observable in browser UI)*.
- Daily expiry + activation cron *(legacy code reference — not directly observable in browser UI)*.
- Pause/extend integration.
- Projection onto `member.status` and `member.subscriptionId` *(legacy code reference — not directly observable in browser UI)*.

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

> **Note (Live UI vs legacy code reference):** Live `/sales/memberships` displays status filters `All` (`77`), `Active` (`20`), `Upcoming` (`1`), `Expired` (`52`), and `Cancelled` (`4`), and the `Edit subscription` dialog renders `Status` and `Payment Status` as view-only disabled fields. *(Legacy code reference — not directly observable in browser UI)*: No `queued` or `future` status exists in code — the queued state is `upcoming`. `pending` and `suspended` existed in legacy schema/UI form options with no automated backend lifecycle.

---

## 3. Actors

| Actor | Responsibilities / Permissions |
| --- | --- |
| **Admin / Staff (`subscriptions:*` — legacy code reference)** | Live `Admin` role manages memberships at `/sales/memberships`, edits start/end dates via `Edit subscription`, configures renewal rules in `/sales-access`, and pause policy in `/member-settings`. *(Legacy code reference — not directly observable in browser UI)*: `subscriptions:*` permission gating. |
| **Linked member** | Read own subscriptions *(legacy code reference — not directly observable in browser UI)*. |
| **Sale engine (Cloud Function)** | Creates subscriptions during checkout (server-owned) *(legacy code reference — not directly observable in browser UI)*. |
| **Cron (`checkExpiredSubscriptions`)** | Enqueue branch lifecycle tasks that expire active subs, activate due upcoming subs, and send simplified lifecycle alerts *(legacy code reference — not directly observable in browser UI)*. |
| **Pause functions** | Set/clear `paused` and extend `endDate` *(legacy code reference — not directly observable in browser UI)*. |
| **Guard triggers** | Auto-cancel invalid subscriptions *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin** | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point | Type | Trigger / Live Observation |
| --- | --- | --- |
| `/sales/memberships` *(legacy `/subscriptions` redirects here)* | Live Route | Unified `Sales` workspace with top view radios: `Orders`, `Memberships`, `Services`, `Facilities`. Status filters: `All 77`, `Active 20`, `Upcoming 1`, `Expired 52`, `Cancelled 4`. Button `Subscription settings` *(quirk/bug: navigates to `/plans`, NOT `/sales-access`)*. |
| `/subscriptions/:id` | Legacy Route | *(Legacy code reference — not directly observable in browser UI)* Detail route referenced by prior docs. |
| `/members/:id` (`Subscriptions` tab) & `Pause member items` dialog | Live UI | Embedded subscription history and pause action on member detail. |
| POS `New Sale` (`Memberships` tab) | Live UI | `Subscription Start Date`: `Auto` (`"Starts after the current subscription"`) vs `Custom Date`. |
| `/sales-access` | Live Route | Renewal policy configuration (`Suggest what to renew`, start date rule, late-renewal grace period & fine). |
| `/member-settings` | Live Route | Member pause policy configuration (`Enable member pause`, min/max days, reason, partial pause, auto-select access items). |
| `completeSale` (POS) | Cloud Function | Creates subscriptions from sold plans *(legacy code reference — not directly observable in browser UI)*. |
| `checkExpiredSubscriptions` | Cron `30 0 * * *` IST | Starts per-branch subscription lifecycle tasks *(legacy code reference — not directly observable in browser UI)*. |
| `processBranchSubscriptionLifecycle` | Cloud Tasks worker | Paged expiry, activation, and lifecycle alerts *(legacy code reference — not directly observable in browser UI)*. |
| `onSubscriptionWritten` | Trigger | Activation/renewal push notifications *(legacy code reference — not directly observable in browser UI)*. |
| `onSubscriptionQueueGuard` | Trigger | Auto-cancel overlapping upcoming *(legacy code reference — not directly observable in browser UI)*. |
| `onSubscriptionStatusDateGuard` | Trigger | Auto-cancel inconsistent active/expired dates *(legacy code reference — not directly observable in browser UI)*. |
| `onSubscriptionEntitlementWritten` | Trigger | Recompute member entitlement *(legacy code reference — not directly observable in browser UI)*. |
| Pause/refund/void callables | Cloud Functions | Pause/cancel subscriptions *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Subscription list & edit (live UI)

- **Workspace:** `/sales/memberships` inside the `Sales` workspace (top view radios: `Orders`, `Memberships`, `Services`, `Facilities`). Legacy `/subscriptions` redirects here.
- **Status filter pills (observed `2026-12-30`):** `All 77`, `Active 20`, `Upcoming 1`, `Expired 52`, `Cancelled 4`.
- **Table columns:** `MEMBER`, `CODE`, `PLAN`, `START DATE` (sortable), `END DATE`, `STATUS`, `PAYMENT`, `ACTIONS` (`Edit`, `View`, `more`).
- **Header button quirk/bug:** `Subscription settings` navigates to `/plans`, NOT `/sales-access`.
- **`Edit subscription` dialog:**
  - `Plan` — **view-only disabled**.
  - `Start Date` — editable (helper text: `"A new start date moves the end date to match the plan."`).
  - `End Date` — editable (helper text: `"Pick a later date to extend this membership."`).
  - `Status` — **view-only disabled**.
  - `Payment Status` — **view-only disabled**.

### 5.2 Subscription creation at sale

- **Live POS UI (`New Sale` → `Memberships` tab):** Provides `Subscription Start Date` choice: `Auto` (`"Starts after the current subscription"`) vs `Custom Date`.
- **Purpose:** Grant membership when a plan is purchased.
- **Description:** *(Legacy code reference — not directly observable in browser UI)* POS checkout (`completeSale`) creates a subscription per plan line with plan snapshot, computed dates, and status (active or upcoming).
- **Preconditions:** Valid active plan; member eligible.
- **Postconditions:** Subscription persisted; member entitlement recomputed.

### 5.3 Queueing (stacking)

- **Purpose:** Sell renewals before current expires without overlap.
- **Description:** *(Legacy code reference — not directly observable in browser UI)* If member has an active/paused subscription, the new one is `upcoming`, starting `activeEnd + 1 day`, `endDate: null` until activated.
- **Preconditions:** Existing blocking subscription or future manual start.
- **Postconditions:** Upcoming subscription queued by `createdAt`.

### 5.4 Renewal policies (`/sales-access`, live UI)

- `Suggest what to renew`: **ON**
- Renewal start date rule: `On the day they renew` vs `The day after the old plan ended` (**selected**)
- `Charge a fine for late renewal`: **ON**
- `Grace period`: `5` days
- `Fine per late day`: `₹20 / day`

### 5.5 Daily expiry *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Mark lapsed memberships.
- **Description:** Cron sets active subs with `endDate < businessToday` to `expired` and notifies members.

### 5.6 Upcoming activation *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Promote queued subscription when prior ends.
- **Description:** Cron activates one due `upcoming` sub per member per run, computing `endDate = today + plan.duration`.

### 5.7 Expiring-soon alerts *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Renewal nudges.
- **Description:** Member notifications at 7 and 3 days before expiry; staff summary for next 7 days.

### 5.8 Manual cancel *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Staff termination.
- **Description:** Legacy UI sets `status: 'cancelled'` and triggers member recompute. *(On live `Edit subscription`, `Status` is view-only disabled.)*

### 5.9 Pause/extend

- **Live UI policy (`/member-settings`):** `Enable member pause` **ON**, max `90` days, min `1` day, `Require pause reason` **ON**, `Allow partial pause` **ON**, `Auto-select access items` **OFF**.
- **Live UI trigger:** `Pause member items` dialog on member detail (`/members/:id`).
- **Description:** *(Legacy code reference — not directly observable in browser UI)* Pause sets `status: 'paused'` + pause fields; reactivation extends `endDate` by paused days and restores `active`. (See `03`.)

---

## 6. Business Workflows

> *(Backend steps, triggers, and crons in §6.1–§6.6 are legacy code reference — not directly observable in browser UI.)*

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

> *(All source-file rules below are legacy code reference — not directly observable in browser UI.)*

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

### Client (Live UI + Legacy Zod / UI)

- **Live `Edit subscription` dialog (`2026-12-30`):** `Plan`, `Status`, and `Payment Status` are view-only disabled; only `Start Date` and `End Date` are editable.
- **Live `/member-settings` pause policy:** `Enable member pause` ON, min `1` day, max `90` days, `Require pause reason` ON, `Allow partial pause` ON, `Auto-select access items` OFF.
- **Live `/sales-access` renewal policy:** `Suggest what to renew` ON, start date rule `The day after the old plan ended` (vs `On the day they renew`), `Charge a fine for late renewal` ON, `Grace period` `5` days, `Fine per late day` `₹20 / day`.
- *(Legacy code reference — not directly observable in browser UI)*: `SubscriptionSchema`: `memberId`, `planId` required; status enum; dates nullable strings; `.passthrough()`.
- *(Legacy code reference — not directly observable in browser UI)*: Legacy form defaults: 30-day window, `status: 'active'`, `paymentStatus: 'pending'`; payment-status menu adds `paid/refunded/waived/partial/overdue`.
- *(Legacy code reference — not directly observable in browser UI)*: Queue rules mirrored client-side (`subscriptionQueueRules.ts`).

### Server *(legacy code reference — not directly observable in browser UI)*

- Sale: duration fallback, queue-overlap rejection, date computation.
- Guards: active/expired date consistency; queue-overlap.

### Firestore Rules (`firestore.rules` ~505-551) *(legacy code reference — not directly observable in browser UI)*

| Op           | Rule                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Read         | superAdmin / staff `subscriptions:read` / linked member / app-user branch context.                                                            |
| Create       | staff `subscriptions:create`; if status active/upcoming → member must exist + `status=='active'` + not deleted.                               |
| Update       | staff `subscriptions:update` + `!isClientPauseFieldUpdate()` + same member-eligibility check.                                                 |
| Delete       | staff `subscriptions:delete`.                                                                                                                 |
| Pause fields | Client cannot write `pauseStatus/activePauseId/pauseStartDate/pauseMaxEndDate/pauseMaxDays/pausedAt/pausedBy/prePauseStatus/prePauseEndDate`. |

---

## 9. Permission Matrix

> *(Permission matrix reflects legacy code reference — not directly observable in browser UI; only `Admin` role was audited live.)*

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

> *(Legacy code reference — not directly observable in browser UI. Live `/sales/memberships` filter pills show `All 77`, `Active 20`, `Upcoming 1`, `Expired 52`, `Cancelled 4`.)*

States: `active`, `upcoming`, `expired`, `paused`, `cancelled` (active lifecycle); `pending`, `suspended` existed in legacy schema/UI with no automated transitions.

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

> *(Schema, relationships, and ID format below are legacy code reference — not directly observable in browser UI.)*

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

> *(Formulas below are legacy code reference — not directly observable in browser UI.)*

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

> *(Backend trigger/cron side effects below are legacy code reference — not directly observable in browser UI.)*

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
- **`pending`/`suspended` status:** *(legacy code reference)* legacy UI-only; no automated handling; not shown in live `/sales/memberships` filter pills.
- **Idempotent IDs:** retried sale won't duplicate subscriptions.

---

## 17. External Integrations

> *(Integrations below are legacy code reference — not directly observable in browser UI.)*

| Integration              | Purpose                                                                        |
| ------------------------ | ------------------------------------------------------------------------------ |
| Firebase Cloud Messaging | Activation, renewal, expiry, expiring-soon notifications, and owner summaries. |
| Cloud Scheduler (cron)   | Daily lifecycle orchestration at 00:30 IST.                                    |
| Cloud Tasks              | Per-branch paged expiry, activation, and notification work.                    |

---

## 18. Known Functional Limitations

| Item | Status | Evidence |
| --- | --- | --- |
| `Subscription settings` button target | **Live UI quirk/bug (`2026-12-30`)** | Button on `/sales/memberships` navigates to `/plans`, NOT `/sales-access`. |
| Status / Payment Status in `Edit subscription` | **View-only in live UI (`2026-12-30`)** | `Plan`, `Status`, and `Payment Status` are disabled; only `Start Date` and `End Date` are editable. |
| Legacy `/subscriptions` route | **Redirects (`2026-12-30`)** | Redirects to `/sales/memberships` inside unified `Sales` workspace. |
| `pending` / `suspended` subscription status | **UI-only, no backend lifecycle *(legacy code reference)*** | No CF writes these to subscriptions; not shown as filter tabs on live `/sales/memberships`. |
| `queued` / `future` status | **Do not exist *(legacy code reference)*** | Queue uses `upcoming`. |
| Auto-renewal / recurring billing | **Not implemented *(legacy code reference)*** | Cron only activates pre-sold queued subs; no charge. |
| Proration on mid-cycle change | **Not implemented *(legacy code reference)*** | No proration logic. |
| Manual subscription create via client | **Allowed by rules but bypasses sale engine *(legacy code reference)*** | Has no order/invoice linkage unless via POS. |

---

## 19. Traceability

> *(Source file paths below are legacy code reference — not directly observable in browser UI.)*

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
