# 20 — Training (Member Sessions, Workout Charts & Assignments)

> **Live UI Audit:** Audited `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, cron, Zod schema, and security rule details retained from prior codebase documentation are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

The Training module has undergone a **major overhaul** from legacy Tiptap-only workout charts into **structured builders across 4 tracks** (**Workout**, **Yoga**, **Cardio**, **Diet**), alongside **member sessions** (`/sales/services`, PT/class packs sold from session plans and redeemed per visit) and the **new Calendar & Public Events module** (`/calendar`, `/calendar/events`, `/calendar/public-events`).

### Scope

- **4 structured training tracks** under `/training/*`:
  - **Workout** (`/training/workouts/plans`, `/workout-charts/new`)
  - **Yoga** (`/training/yoga/plans`, `/yoga-charts/new`)
  - **Cardio** (`/training/cardio/plans`, `/cardio-charts/new`)
  - **Diet** (`/training/diet/plans`, `/diet-charts/new`)
- **Member sessions (`/sales/services`):** lifecycle, redemption, edit start date/staff, scan QR CTA, sale fulfillment, pause, entitlement projection.
- **Calendar & Public Events (`/calendar`, `/calendar/events`, `/calendar/public-events`):** internal branch calendar with member reminders, annual event list, and `score.fit` public competitions/shows with 5-step wizard & registration management.
- **Legacy redirects verified live:**
  - `/workout-charts` → `/training/workouts/plans`
  - `/workoutAssignments` → `/training/workouts/assigned`
  - `/member-sessions` → `/sales/services`

> Session-plan catalog is `05` (Services in UI). This chapter covers the entitlements created from them (`member-sessions`), the 4 structured training tracks, and Calendar & Public Events.

### Business Objectives

- Track and redeem prepaid PT/class sessions.
- Build structured, reusable Workout, Yoga, Cardio, and Diet plans and assign them to members.
- Schedule branch calendar events/closures with member reminders and host public competitions/shows on `score.fit`.

### Responsibilities

- Persist member-session, plan/chart, assignment, and event docs.
- Enforce redemption rules and session lifecycle *(legacy code reference — not directly observable in browser UI)*.
- Project session entitlement onto member status *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                | Definition                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Member session**     | Sold PT/class pack on `/sales/services` — `totalSessions`, `redeemedSessions`, validity window, `STAFF` (`.../member-sessions/{id}` *(legacy code ref)*). |
| **Validity-only pass** | `includeSessions: false` → `totalSessions: 0`; calendar access only *(legacy code reference — not directly observable in browser UI)*.        |
| **Redemption**         | Consuming one session (`Valid within`: `1 hour`, `12 hours` default, `1 day`; increments `redeemedSessions`; receipt written *(legacy code ref)*). |
| **Workout plan**       | Structured multi-day week plan (`Level`, `Goal`, `Runs for`, days, rest days, exercise sets/reps/time/weight/rest/note) created at `/workout-charts/new`. |
| **Yoga plan**          | Structured single-session pose sequence (`Level`, `Style`, `Session length`, poses with `Hold` s and `Note`) created at `/yoga-charts/new`.     |
| **Cardio plan**        | Structured single-session interval sequence (`Level`, `Type`, `Session length`, exercises with `Work` s, `Rest` s, `Reps`, `Note`) created at `/cardio-charts/new`. |
| **Diet plan**          | Structured **7-day (`Mon`–`Sun`) × meal matrix** (`Breakfast`, `Lunch`, `Snacks`, `Dinner` + custom meals; foods with autocomplete `Name`, `Amount`, `Unit`) created at `/diet-charts/new`. |
| **Workout assignment** | A plan assigned to a member via 2-step `Assign Plan` wizard (`.../workoutAssignments/{id}` *(legacy code ref)*).                                |
| **Public event**       | Competition or show published on `score.fit` (`Draft → Registration open → Registration closed → Event day`), managed under `/calendar/public-events`. |
| **Trainer / Staff**    | Staff assigned to a session pack; **not modeled on any of the 4 `New Plan` editors**.                                                           |
| **Business today**     | Date-only "now" in `Asia/Kolkata` *(legacy code reference — not directly observable in browser UI)*.                                            |

---

## 3. Actors

| Actor                                   | Responsibilities / Permissions                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Admin / Staff**                       | Manage Workout, Yoga, Cardio, Diet plans, member sessions, and Calendar/Public Events. *(Note: `/staff/roles` lists `Workout`/`Yoga`/`Cardio` permissions only — `Diet Plans`/`Assigned Diets` are missing!)* |
| **Staff with `member-sessions:*`**      | View/edit/redeem sessions *(legacy code reference — not directly observable in browser UI)*.                     |
| **Staff with `workout-charts:*`**       | Manage chart templates *(legacy code reference — not directly observable in browser UI)*.                        |
| **Staff with `workoutAssignments:*`**   | Assign charts to members *(legacy code reference — not directly observable in browser UI)*.                      |
| **Trainer (staff)**                     | Assigned to sessions; delivers redemptions *(legacy code reference — not directly observable in browser UI)*.    |
| **Linked member**                       | Read own sessions/assignments (and via member app) *(legacy code reference — not directly observable in browser UI)*. |
| **Cron (`checkExpiredMemberSessions`)** | Activate/expire sessions *(legacy code reference — not directly observable in browser UI)*.                      |
| **Super Admin**                         | Full access *(legacy code reference — not directly observable in browser UI)*.                                   |

---

## 4. Entry Points

### Live Routes & Redirects (Audited 2026-12-30)

| Route                           | Type          | Behavior / Notes                                                                              |
| ------------------------------- | ------------- | --------------------------------------------------------------------------------------------- |
| Sidebar `Training`              | Nav           | Lands on `/training/diet/assigned`.                                                           |
| `/training/workouts/plans`      | Route (Live)  | Workout `Plans` sub-tab (top view radio `Workout`; also `Assigned members` sub-tab).          |
| `/workout-charts/new`           | Route (Live)  | Structured Workout plan builder.                                                              |
| `/training/yoga/plans`          | Route (Live)  | Yoga `Plans` sub-tab (top view radio `Yoga`; also `Assigned members` sub-tab).                |
| `/yoga-charts/new`              | Route (Live)  | Structured Yoga plan builder.                                                                 |
| `/training/cardio/plans`        | Route (Live)  | Cardio `Plans` sub-tab (top view radio `Cardio`; also `Assigned members` sub-tab).            |
| `/cardio-charts/new`            | Route (Live)  | Structured Cardio plan builder.                                                               |
| `/training/diet/plans`          | Route (Live)  | Diet `Plans` sub-tab (top view radio `Diet`; also `Assigned members` sub-tab).                |
| `/diet-charts/new`              | Route (Live)  | Structured 7-day × meal matrix Diet plan builder.                                             |
| `/sales/services`               | Route (Live)  | Member sessions list, `Scan session QR`, `View session pack`, `Edit session pack`, `Redeem`.  |
| `/calendar`                     | Route (Live)  | Branch calendar (`Month` \| `Week` \| `Day`, `Show: All`, `Add event`).                       |
| `/calendar/events`              | Route (Live)  | Annual event list (`Upcoming`, `Past`, `All`, year nav).                                      |
| `/calendar/public-events`       | Route (Live)  | Competitions and shows on `score.fit` (`Live`, `Drafts`, `Past`, `All`).                      |
| `/calendar/public-events/new`   | Route (Live)  | 5-step `Add public event` wizard.                                                             |
| `/calendar/public-events/<id>`  | Route (Live)  | Public event detail (`Overview`, `Categories`, `Registrations`).                              |
| `/workout-charts`               | Redirect      | Redirects to `/training/workouts/plans`.                                                      |
| `/workoutAssignments`           | Redirect      | Redirects to `/training/workouts/assigned`.                                                   |
| `/member-sessions`              | Redirect      | Redirects to `/sales/services`.                                                               |

### Legacy / Backend Entry Points *(legacy code reference — not directly observable in browser UI)*

| Entry point                         | Type           | Trigger                       |
| ----------------------------------- | -------------- | ----------------------------- |
| `completeSale` (sessionPlan line)   | Cloud Function | Create member session.        |
| `checkExpiredMemberSessions`        | Cron 00:45 IST | Activate/expire.              |
| `onMemberSessionEntitlementWritten` | Trigger        | Recompute member entitlement. |

---

## 5. Features

### 5.1 Shared Training Hub Controls (Live UI)

- Sidebar `Training` lands on `/training/diet/assigned`.
- Top view radios switch tracks: **`Workout`** (`/training/workouts/plans`), **`Yoga`** (`/training/yoga/plans`), **`Cardio`** (`/training/cardio/plans`), **`Diet`** (`/training/diet/plans`).
- All 4 tracks share **`New Plan`**, **`Plans` | `Assigned members`** sub-tabs, and a **`Show card view`** toggle.
- **Absence across all 4 `New Plan` editors:** None have **media upload** or **trainer** fields.

### 5.2 Track 1 — Workout (`/training/workouts/plans`, `/workout-charts/new`)

- **Table columns:** `PLAN`, `GOAL`, `SPLIT`, `DURATION`, `EXERCISES`, `SETS`, `ACTIVE`, `ACTIONS` (`View`, `Edit`, `Duplicate`, `more`).
- **Builder (`/workout-charts/new`):**
  - `Use Templates`
  - `Name`
  - `Level`: `Beginner` / `Intermediate` / `Advanced`
  - `Goal`: `Muscle Gain`, `Fat Loss`, `Strength`, `Powerlifting`, `General Fitness`, `Endurance`, `Rehabilitation`
  - `Runs for`: `4` / `6` / `8` / `12 weeks`
  - `Note`
  - Multi-day **`Week plan`**: `Add a day`, `Day name`, `Rest day` switch, `Duplicate`
  - Structured **`Add exercises`** picker: `Sets` (default `3`), `Reps` (default `10`) or `Count time instead`, `Weight` (kg), `Rest` (s), `Note`, auto-duration estimate.
- **`Assign Plan`:** 2-step wizard (`Member`, `Search plans`, plan template → `Next: adjust for this member`).

### 5.3 Track 2 — Yoga (`/training/yoga/plans`, `/yoga-charts/new`)

- **Table columns:** `CHART`, `CATEGORY`, `DURATION (MIN)`, `POSES`, `ACTIVE`, `ACTIONS`.
- **Builder (`/yoga-charts/new` — single-session flow):**
  - `Use Templates`
  - `Name`
  - `Level` (`Beginner` / `Intermediate` / `Advanced`)
  - `Style`: `Flow`, `Stretch`, `Power`, `Restorative`, `Balance`, `Other`
  - `Session length`: `15` / `20` / `30` / `45` / `60` / `90 min`
  - `Note`
  - `Show this plan when assigning` switch
  - Structured **`Add poses`** picker: `Hold` s (default `30`), `Note`, duration summary.

### 5.4 Track 3 — Cardio (`/training/cardio/plans`, `/cardio-charts/new`)

- **Table columns:** `CHART`, `CATEGORY`, `DURATION (MIN)`, `EXERCISES`, `ACTIVE`, `ACTIONS`.
- **Builder (`/cardio-charts/new` — single-session flow):**
  - `Use Templates`
  - `Name`
  - `Level` (`Beginner` / `Intermediate` / `Advanced`)
  - `Type`: `HIIT`, `Steady state`, `Interval`, `Warm-up`, `Cool-down`, `Other`
  - `Session length` (`15` / `20` / `30` / `45` / `60` / `90 min`)
  - `Note`
  - `Show this plan when assigning` switch
  - Structured **`Add exercises`** picker: `Work` s (default `60`), `Rest` s (default `15`), `Reps` (default `0`), `Note`, duration summary.

### 5.5 Track 4 — Diet (`/training/diet/plans`, `/diet-charts/new`)

- **Table columns:** `CHART`, `MEALS`, `FOODS`, `DAYS PLANNED`, `ASSIGNED`, `ACTIONS` (`View`, `Edit`, `Assign`, `more`).
- **Builder (`/diet-charts/new`):**
  - `Use Templates`, `Name`, `Note` (**no** goal, difficulty, active toggle, calories, or macros).
  - Structured **7-day (`Mon`–`Sun`) × meal matrix**: `Breakfast`, `Lunch`, `Snacks`, `Dinner` + `Add meal` / `Edit meal`, `Copy <Day> to other days`.
  - Cell editor: `Name` (autocomplete), `Amount` (default `100`), `Unit` (`g`, `ml`, `piece`, `cup`, `bowl`, `tbsp`, `tsp`, `slice`, `glass`), `+ Add food`, `Remove food`.
- **Shortcuts & RBAC gaps:** Member row `more` menu has `Assign Workout`, `Assign Yoga Session`, `Assign Cardio Session` — **no `Assign Diet` shortcut**. `/staff/roles` lists `Workout`/`Yoga`/`Cardio` permissions only — **`Diet Plans`/`Assigned Diets` are missing!**

### 5.6 Member Sessions (`/sales/services` — Live UI)

- **Header CTA:** `Scan session QR` (note: QR scanner is in the header, **not** inside the Redeem modal).
- **Filters:** `All 15`, `Personal Training 15`, status `Active`.
- **Table columns:** `MEMBER`, `PLAN`, `STAFF`, `REDEEMED` (`x/y`), `EXPIRY`, `VALID UNTIL`, `STATUS`, `PAYMENT`, `ACTIONS` (`Edit session pack`, `View session pack`, `Redeem`).
- **`View session pack`:** Shows `x of y sessions left`, `Redemptions` history, `Edit`, `Redeem session`.
- **`Edit session pack`:** Only `Start date` and `Staff *`.
- **`Redeem Session` modal:** `Valid within` (`1 hour`, `12 hours` default, `1 day`), `Confirm Redeem` (no QR inside modal).
- **Backend lifecycle** *(legacy code reference — not directly observable in browser UI)*: `completeSale` creates session packs with snapshotted service config; redemption transaction validates eligibility and writes receipt; daily cron (`00:45 IST`) activates `upcoming` and expires past-end `active` (skipping fully-redeemed count packs).

### 5.7 Calendar & Public Events (`/calendar`, `/calendar/events`, `/calendar/public-events`) — NEW Module (Live UI)

- **`/calendar`:**
  - Views: `Month` | `Week` | `Day`; filter `Show: All`.
  - **`Add event` dialog:** `Title *`, `Type` (`Holiday` / `Event` / `Maintenance` / `Unforeseen` / `Others`), `Tag`, `Description`, `All day` switch, `Branch closed` switch, `Start date` / `End date`, `Remind members before this event` (`Same day (2 hours before)`, `1/2/3/7 days before`).
- **`/calendar/events`:**
  - Annual list with `Upcoming`, `Past`, `All` filters and year navigation.
- **`/calendar/public-events` (`Competitions and shows on score.fit.`):**
  - Tabs: `Live`, `Drafts`, `Past`, `All`.
  - Actions: `Copy link`, `Open page`, `QR code` (public pages live on `https://scorefit-website-dev.web.app/events/...`).
  - **`Add public event` (`/calendar/public-events/new`):** **5-step wizard**:
    1. `Event details`
    2. `Dates & schedule`
    3. `Venue & contacts`
    4. `Disciplines & categories`
    5. `Requirements`
  - **Event detail (`/calendar/public-events/<id>`):**
    - `Overview`: Lifecycle stages (`Draft → Registration open → Registration closed → Event day`), documents, readiness checklist, share/QR.
    - `Categories`: Disciplines & categories with age / weight / fee / capacity.
    - `Registrations`: Search, pass code, payment status (e.g., `Waived`), approval status (e.g., `Approved`), WhatsApp link.

---

## 6. Business Workflows

### 6.1 Sell session pack (primary) *(legacy code reference — not directly observable in browser UI)*

1. POS Services tab session line → `processSessionPlanLine`: `totalSessions = includeSessions ? (numberOfClasses or 1) : 0`; `validityDays or 90`; trainer required when catalog `assignment !== 'optional'`.
2. `endDate = startDate + validityDays`; status derived; session created with `orderId`/`invoiceId` and `sessionPlan` snapshot (includes `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`).
3. Member entitlement recompute (session-only → `active` only when access flag off or `accessPolicy === 'during_service'`).

### 6.2 Redeem session (primary)

1. Staff opens `Redeem` from `/sales/services` (or `View session pack` → `Redeem session`), chooses `Valid within` (`1 hour`, `12 hours` default, `1 day`), clicks `Confirm Redeem` (live UI). *(QR scanning is triggered from the header `Scan session QR` button.)*
2. Transaction validates and increments; `completed` if exhausted *(legacy code reference)*.
3. Redemption receipt doc written; printable token = last 8 chars of id *(legacy code reference)*.

### 6.3 Build & assign a structured training plan (primary — Live UI)

1. Navigate via `Training` sidebar (lands on `/training/diet/assigned`) and select `Workout`, `Yoga`, `Cardio`, or `Diet` top radio.
2. Click `New Plan` (opens `/workout-charts/new`, `/yoga-charts/new`, `/cardio-charts/new`, or `/diet-charts/new`), optionally click `Use Templates`, populate track-specific fields and structured exercises/poses/meals, and save.
3. For Workout, click `Assign Plan` to launch the 2-step wizard (`Member`, `Search plans`, plan template → `Next: adjust for this member`).

### 6.4 Lifecycle cron (scheduled) *(legacy code reference — not directly observable in browser UI)*

1. `upcoming → active` when `startDate <= today` (and not already past end).
2. `active → expired` when `endDate < today` (skip fully-redeemed count packs); set `expiredAt`.

### 6.5 Pause & refund/cancel *(legacy code reference — not directly observable in browser UI)*

1. Active session paused → `status: paused` + pause fields, `prePauseEndDate`; reactivation extends `endDate` by paused days and restores `active`.
2. Order refund/void → session `status: cancelled`, `paymentStatus: refunded`; member recompute.

### 6.6 Create & publish a public event (Live UI)

1. Open `/calendar/public-events` → `Add public event` (`/calendar/public-events/new`).
2. Complete the 5-step wizard: `Event details` → `Dates & schedule` → `Venue & contacts` → `Disciplines & categories` → `Requirements`.
3. Manage event lifecycle in `/calendar/public-events/<id>` across `Draft → Registration open → Registration closed → Event day`, share via `Copy link` / `Open page` / `QR code`, and monitor `Categories` and `Registrations`.

### 6.7 State Diagram — Member session *(legacy code reference — not directly observable in browser UI)*

```
[sale] --start>today--> upcoming --cron--> active
[sale] --immediate--> active --redeem all--> completed
active --endDate<today (cron)--> expired
active --pause--> paused --reactivate(+extend)--> active
active|upcoming --refund/void--> cancelled
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                                                                                                      | Source                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| BR-1  | Session requires `memberId`, `sessionPlanId`; status enum active/upcoming/completed/cancelled/expired/suspended/paused; paymentStatus pending/paid.                                                                                                       | `member-sessions/model/schema.ts` *(legacy code reference)*                                          |
| BR-2  | `totalSessions = includeSessions ? (numberOfClasses or 1) : 0`; `validityDays` defaults to `90`.                                                                                                                                                          | `fulfillment.ts:115-181` *(legacy code reference)*                                                   |
| BR-3  | Session sale requires an assigned trainer when catalog `assignment !== 'optional'` (else throws).                                                                                                                                                         | `fulfillment.ts` *(legacy code reference)*                                                           |
| BR-4  | `endDate = addCalendarDaysToYmd(startDate, validityDays)`.                                                                                                                                                                                                | `fulfillment.ts`, `subscriptionQueueValidation.ts:120-127` *(legacy code reference)*                 |
| BR-5  | Status derived: end<today→expired, start>today→upcoming, else active.                                                                                                                                                                                     | `memberSessionStatus.ts:11-18` *(legacy code reference)*                                             |
| BR-6  | Redemption requires active, non-paused/suspended, within validity, remaining sessions.                                                                                                                                                                    | `redemptionService.ts:29-68`, `memberSessionRedeemability.ts` *(legacy code reference)*              |
| BR-7  | Redemption increments `redeemedSessions`; `completed` when `>= total`; writes receipt.                                                                                                                                                                    | `redemptionService.ts` *(legacy code reference)*                                                     |
| BR-8  | Cron activates upcoming and expires past-end active (skip fully-redeemed count packs).                                                                                                                                                                    | `checkExpiredMemberSessions.ts` *(legacy code reference)*                                            |
| BR-9  | Cron never sets `completed` (redemption-only).                                                                                                                                                                                                            | `checkExpiredMemberSessions.ts` *(legacy code reference)*                                            |
| BR-10 | Only `active` member-sessions count toward `member.status: active`; upcoming does not. Session-only members are `active` when flag off (default) or when `accessPolicy === 'during_service'`; otherwise `inactive` when `accessRequiresMembership` is on. | `deriveMemberEntitlementState.ts:76-114` *(legacy code reference)*                                   |
| BR-11 | Status/endDate/memberId change recomputes member entitlement.                                                                                                                                                                                             | `onMemberSessionEntitlementWritten` *(legacy code reference)*                                        |
| BR-12 | Client cannot write session pause fields.                                                                                                                                                                                                                 | `firestore.rules:734` *(legacy code reference)*                                                      |
| BR-13 | Training plans now use **structured builders** across 4 tracks (`Workout`, `Yoga`, `Cardio`, `Diet`) — *supersedes prior limitation stating plans were rich-text Tiptap `description` only*.                                                              | Live UI (`/workout-charts/new`, `/yoga-charts/new`, `/cardio-charts/new`, `/diet-charts/new`)        |
| BR-14 | Workout assignment has no `status` field; trainer is not modeled on any of the 4 `New Plan` editors (legacy doc noted `assignedBy` only).                                                                                                                 | Live UI + `workout-assignments/model/schema.ts` *(legacy code reference)*                            |
| BR-15 | Refund/void reverses session → cancelled + refunded.                                                                                                                                                                                                      | `fulfillmentReversal.ts:141-145` *(legacy code reference)*                                           |
| BR-16 | `Edit session pack` on `/sales/services` exposes only `Start date` and `Staff *`.                                                                                                                                                                         | Live UI (`/sales/services`)                                                                          |
| BR-17 | Public events progress through `Draft → Registration open → Registration closed → Event day`.                                                                                                                                                             | Live UI (`/calendar/public-events/<id>`)                                                             |

---

## 8. Validation Rules

### Live UI Defaults & Options (Audited 2026-12-30)

- **Workout:** `Level` (`Beginner`/`Intermediate`/`Advanced`), `Goal` (7 options), `Runs for` (`4`/`6`/`8`/`12 weeks`), exercise defaults `Sets: 3`, `Reps: 10` (or `Count time instead`).
- **Yoga:** `Level`, `Style` (6 options), `Session length` (`15/20/30/45/60/90 min`), pose default `Hold: 30` s.
- **Cardio:** `Level`, `Type` (6 options), `Session length`, defaults `Work: 60` s, `Rest: 15` s, `Reps: 0`.
- **Diet:** Food `Amount` default `100`, `Unit` (9 options: `g`, `ml`, `piece`, `cup`, `bowl`, `tbsp`, `tsp`, `slice`, `glass`). No goal/difficulty/active toggle/calories/macros.
- **Redeem Session:** `Valid within` (`1 hour`, `12 hours` default, `1 day`).
- **Edit session pack:** `Start date`, `Staff *`.
- **Calendar `Add event`:** `Title *`, `Type` (`Holiday`/`Event`/`Maintenance`/`Unforeseen`/`Others`), reminder options (`Same day (2 hours before)`, `1/2/3/7 days before`).

### Client (Zod), Server & Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- `MemberSessionSchema`: `memberId`/`sessionPlanId` required; counts ≥0; status/paymentStatus enums; `.passthrough()` snapshot.
- `RedemptionSchema`: receipt fields; `.passthrough()`.
- Legacy `WorkoutChartSchema` / `WorkoutAssignmentSchema`: predated structured 4-track overhaul.
- Sale: trainer required when `assignment !== 'optional'`; date/total derivation; service config snapshotted.
- Redemption: transactional eligibility checks.
- Cron: date-based activation/expiry.

| Resource (perm idx)           | Read                                                           | Write                                                                                                                                |
| ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| member-sessions (17) ~704-774 | staff `member-sessions:read` / linked member / app-user branch | create `member-sessions:create` (+eligible member for active); update (+not pause-field, +eligible); delete `member-sessions:delete` |
| redemptions (nested)          | staff perm / linked member                                     | `member-sessions:write`                                                                                                              |
| workoutCharts ~776-778        | `workoutCharts` perm                                           | `workoutCharts` perm                                                                                                                 |
| workoutAssignments ~781-792   | `workout-assignments:read` / linked member / app-user          | `workoutAssignments:write`                                                                                                           |

> **Path/permission mismatch** *(legacy code reference)*: charts were written to `workout-charts` (hyphen) while rules matched `workoutCharts` (camelCase) — see §18. **Live RBAC gap:** `/staff/roles` lists `Workout`/`Yoga`/`Cardio` permissions only (`Diet Plans`/`Assigned Diets` are missing).

---

## 9. Permission Matrix

*(Legacy code reference — not directly observable in browser UI; live RBAC gap verified on `/staff/roles`.)*

| Operation      | Staff                      | Member              | Server | Super Admin |
| -------------- | -------------------------- | ------------------- | ------ | ----------- |
| View sessions  | `member-sessions:read`     | ✅ own              | ✅     | ✅          |
| Redeem session | `member-sessions:write`    | ❌                  | ✅     | ✅          |
| Edit session   | `member-sessions:update`   | ❌                  | ✅     | ✅          |
| Create session | (sale engine)              | ❌                  | ✅     | ✅          |
| Manage charts  | `workout-charts:*`         | read own (assigned) | —      | ✅          |
| Assign chart   | `workoutAssignments:write` | ❌                  | —      | ✅          |
| Diet Plans / Assigned Diets RBAC | **Missing from `/staff/roles`** (only `Workout`/`Yoga`/`Cardio` listed) | — | — | ✅ |

Tier: MemberSessions Growth+; WorkoutCharts Basic+; WorkoutAssignments Growth+ *(legacy code reference)*.

---

## 10. State Model

### Member session `status` *(legacy code reference — not directly observable in browser UI)*

`upcoming → active → completed` (redemption); `active → expired` (cron); `paused` (pause); `cancelled` (refund/void). `suspended` exists in enum/redeem-guard but no server writer.

### Member session `paymentStatus` *(legacy code reference)*

`pending → paid`; `refunded` on reversal.

### Plans (Workout / Yoga / Cardio / Diet)

- **Workout, Yoga, Cardio:** Active/visibility switch (`ACTIVE` column; Yoga/Cardio editor label: `Show this plan when assigning`).
- **Diet:** **No active toggle** observed on table or editor.

### Public Event (Live UI)

`Draft → Registration open → Registration closed → Event day`.

---

## 11. Data Model

*(All Firestore collection paths and field lists below are legacy code references — not directly observable in browser UI. Schema additions for Yoga, Cardio, Diet, Calendar, and Public Events were not documented in the legacy backend reference.)*

### `.../member-sessions/{id}` (+ `/redemptions/{id}`)

`memberId`, `sessionPlanId`, `includeSessions?`, `sessionType?`, `totalSessions`, `redeemedSessions`, `assignedTrainerId?`, `startDate?`, `endDate?`, `expiredAt?`, `lastRedeemedAt?`, `originalSessions?`, `status`, `paymentStatus`, `orderId?`, `paymentId?`, `invoiceId?` (runtime), `sessionPlan` snapshot (includes `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`), pause fields, timestamps. Redemption: `redeemedAt`, `validUntil`, `validityHours`, `trainerName?`, `memberName?`, `sessionPlanName?`, `redeemedSessionsAfter`, `totalSessions`.

### `.../workout-charts/{id}` (legacy schema before structured builder overhaul)

`title`, `goal?`, `difficulty?`, `scheduleType?`, `description` (Tiptap JSON), `isActive`, audit.

### `.../workoutAssignments/{id}`

`memberId`, `workoutChartId`, `snapshot?`, `assignedAt?`, `assignedBy?`.

### IDs

Member session: `stableId('member_session', `${orderId}_${lineId}`)`.

### Relationships

- Session → member, session-plan (`05`), trainer (staff), order/invoice (`07`/`09`).
- Assignment → member + workout/yoga/cardio/diet plan.
- Public events → `https://scorefit-website-dev.web.app/events/...` (live UI).

---

## 12. Business Calculations

*(Legacy code reference — not directly observable in browser UI.)*

### 12.1 Session pack

`totalSessions = includeSessions ? (numberOfClasses or 1) : 0`; `endDate = startDate + (validityDays or 90)`.

### 12.2 Redemption

`redeemedSessionsAfter = redeemedSessions + 1`; `status = redeemedSessionsAfter >= total ? 'completed' : 'active'`.

### 12.3 Redemption validity window

`validityHours ∈ {1,12,24}` → `validUntil = redeemedAt + validityHours`.

### 12.4 Pause extension

Reactivation: `endDate += actualPausedDays`.

---

## 13. Side Effects

*(Legacy code reference — not directly observable in browser UI.)*

| Operation                      | Side effects                                               |
| ------------------------------ | ---------------------------------------------------------- |
| Session sale                   | Session created; member entitlement recompute.             |
| Redemption                     | `redeemedSessions`++, possible `completed`, receipt doc.   |
| Cron                           | Activate/expire; entitlement projection via trigger.       |
| Status/end/member change       | `onMemberSessionEntitlementWritten` → member recompute.    |
| Pause/reactivate               | Pause fields; `endDate` extended; member pause projection. |
| Refund/void                    | Session cancelled/refunded; member recompute.              |
| Workout chart/assignment write | None documented in legacy triggers.                        |

---

## 14. Dependencies

**Upstream:** Session-plans / Services catalog (`05`, snapshot + service config), Sales (`07`, creation), Members (`03`, eligibility/status), Settings (`16`, `accessRequiresMembership`), Staff (`13`, trainer & `/staff/roles`), Tenant (tier/branch), Member-pause functions.

**Downstream:**

- **Members (`03`):** active-session status projection; pause; member row assignment shortcuts (`Workout`, `Yoga`, `Cardio`).
- **Attendance/Reports (`10`/`15`):** PT utilization from sessions.
- **Sales (`07`):** refund reversal.
- **Integrations (`18`):** public event pages hosted on `scorefit-website-dev.web.app/events/...`.

---

## 15. Failure Conditions

*(Legacy code reference — not directly observable in browser UI.)*

| Scenario                                                  | Behavior                            |
| --------------------------------------------------------- | ----------------------------------- |
| Session sale without trainer (when `assignment` required) | Fulfillment throws.                 |
| Redeem expired/upcoming/completed/cancelled session       | Transaction rejects.                |
| Redeem paused/suspended session                           | Rejected.                           |
| Redeem with no remaining sessions                         | Rejected.                           |
| Redeem for inactive member                                | Blocked (`canRedeemMemberSession`). |
| Client writes session pause fields                        | Rule denies.                        |
| Assign duplicate chart to member                          | UI blocks (member-dialog flows).    |

---

## 16. Edge Cases & Live UI Quirks

- **Sidebar `Training` default route:** Lands directly on `/training/diet/assigned` rather than Workout plans.
- **Missing `Assign Diet` shortcut:** Member row `more` menu includes `Assign Workout`, `Assign Yoga Session`, and `Assign Cardio Session`, but **no `Assign Diet`**.
- **Missing Diet RBAC permissions:** `/staff/roles` lists `Workout`/`Yoga`/`Cardio` permissions only; `Diet Plans` and `Assigned Diets` are absent.
- **No media upload or trainer field:** None of the 4 `New Plan` editors include media upload or trainer assignment.
- **Diet plan omissions:** `/diet-charts/new` has no goal, difficulty, active toggle, calories, or macros.
- **Redeem modal vs QR button:** `Scan session QR` lives in the `/sales/services` header; there is **no QR scanner inside the `Redeem Session` modal**.
- **Legacy redirects preserved:** `/workout-charts` → `/training/workouts/plans`, `/workoutAssignments` → `/training/workouts/assigned`, `/member-sessions` → `/sales/services`.
- **Validity-only pass / upcoming sessions / `suspended` writer** *(legacy code references)*: `totalSessions: 0` grants calendar access only; upcoming sessions do not make a member `active`; `suspended` has no known server writer.

---

## 17. External Integrations

| Integration                         | Purpose                                                         |
| ----------------------------------- | --------------------------------------------------------------- |
| `scorefit-website-dev.web.app`      | Hosts public event pages (`/events/...`) (live UI).             |
| WhatsApp (`wa.me`)                  | Contact link in public event `Registrations` tab (live UI).     |
| Firestore transactions              | Atomic redemption + receipt *(legacy code reference)*.          |
| Cloud Scheduler                     | Session lifecycle cron (00:45 IST) *(legacy code reference)*.   |
| Firestore triggers                  | Entitlement projection on session change *(legacy code ref)*.   |

---

## 18. Known Functional Limitations

| Item                                        | Status                  | Evidence                                                                                                                                                                                                                                           |
| ------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Diet Plans`/`Assigned Diets` in RBAC       | **Missing**             | `/staff/roles` lists `Workout`/`Yoga`/`Cardio` permissions only.                                                                                                                                                                                   |
| `Assign Diet` member shortcut               | **Missing**             | Member row `more` menu has `Assign Workout`, `Assign Yoga Session`, `Assign Cardio Session` only.                                                                                                                                                  |
| Media upload & trainer on `New Plan` editors| **Not implemented**     | Absent across all 4 tracks (Workout, Yoga, Cardio, Diet).                                                                                                                                                                                          |
| Diet calories, macros, goal, level, active  | **Not implemented**     | Absent on `/diet-charts/new` and Diet table.                                                                                                                                                                                                       |
| QR scanner inside `Redeem Session` modal    | **Header only**         | `Scan session QR` is on `/sales/services` header, not inside modal.                                                                                                                                                                                |
| Member session `suspended` writer           | **None**                | Enum/redeem-guard only *(legacy code reference)*.                                                                                                                                                                                                  |
| MemberSessionsPage create/delete            | **Disabled**            | Read-only; creation via sale *(legacy code reference)*.                                                                                                                                                                                            |
| Workout-chart Firestore rules path          | **Mismatch**            | Rules match `workoutCharts`, collection is `workout-charts` *(legacy code reference)*.                                                                                                                                                             |
| `membershipRequirement` enforcement         | **Partially enforced**  | Field stored/snapshotted; `assertSaleLinePolicy` enforces at checkout for session and facility lines; client POS pre-check for sessions only *(legacy code reference)*. See also ch. `19` for facility access parity.                              |
| Scheduling-based services                   | **Deferred**            | Appointment/class/assessment delivery types have no fulfillment path *(legacy code reference)*.                                                                                                                                                    |
| `getRedemptionsApi`                         | **Unused**              | Path omits session id segment *(legacy code reference)*.                                                                                                                                                                                           |

---

## 19. Traceability

*(File paths and line numbers below are legacy code references — not directly observable in browser UI — and predate the live 4-track overhaul and Calendar/Public Events module.)*

| Behavior                      | Implementation                                                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Member session schema/service | `src/features/member-sessions/{model/schema.ts,model/redemptionSchema.ts,memberSessionsService.ts}`                                                                                      |
| Redemption                    | `src/features/member-sessions/services/redemptionService.ts`, `components/RedeemSessionDialog.tsx`, `utils/memberSessionRedeemability.ts`                                                |
| Session sale                  | `functions/src/sales/fulfillment.ts:115-181`                                                                                                                                             |
| Status derivation             | `functions/src/memberSessions/memberSessionStatus.ts`, `src/features/member-sessions/utils/memberSessionDates.ts`                                                                        |
| Lifecycle cron                | `functions/src/checkExpiredMemberSessions.ts`                                                                                                                                            |
| Entitlement projection        | `functions/src/triggers/entitlementProjection.ts:54-71`, `members/deriveMemberEntitlementState.ts`                                                                                       |
| Pause                         | `functions/src/members/memberPause/{listPausableMemberItems.ts,itemOperations.ts,entitlementPause.ts}`                                                                                   |
| Reversal                      | `functions/src/sales/fulfillmentReversal.ts:141-145`                                                                                                                                     |
| Session UI                    | `src/features/member-sessions/components/{MemberSessionsPage,MemberSessionDetailPage,MemberSessionEditDialog}.tsx`                                                                       |
| Workout charts                | `src/features/workout-charts/{model/schema.ts,workoutChartsService.ts,components/WorkoutChartsPage.tsx}`                                                                                 |
| Workout assignments           | `src/features/workout-assignments/{model/schema.ts,workoutAssignmentsService.ts,components/WorkoutAssignmentsPage.tsx}`, `members/.../AssignWorkoutDialog.tsx`, `MemberWorkoutsList.tsx` |
| Tier gating                   | `src/configs/workspaceTiers.ts`                                                                                                                                                          |
| Rules                         | `firestore.rules` (member-sessions 704-774, workoutCharts 776-778, workoutAssignments 781-792)                                                                                           |
