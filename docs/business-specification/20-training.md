# 20 — Training (Member Sessions, Workout Charts & Assignments)

## 1. Module Overview

### Purpose

The Training module covers the **service-delivery** side of fitness: **member sessions** (PT/class session packs sold from session-plans, redeemed per visit), **workout charts** (reusable training-plan templates), and **workout assignments** (charts assigned to members).

### Scope

- Member sessions: lifecycle, redemption, sale fulfillment, pause, entitlement projection.
- Workout charts: rich-text training-plan library.
- Workout assignments: chart-to-member linkage with snapshot.

> Session-plan catalog is `05` (Services in UI). This chapter covers the entitlements created from them (`member-sessions`) and the training-plan content.

### Business Objectives

- Track and redeem prepaid PT/class sessions.
- Provide reusable workout plans and assign them to members.

### Responsibilities

- Persist member-session, workout-chart, workout-assignment docs.
- Enforce redemption rules and session lifecycle.
- Project session entitlement onto member status.

---

## 2. Business Concepts

| Concept                | Definition                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Member session**     | `.../member-sessions/{id}`: a sold PT/class pack — `totalSessions`, `redeemedSessions`, validity window, trainer. |
| **Validity-only pass** | `includeSessions: false` → `totalSessions: 0`; calendar access only.                                              |
| **Redemption**         | Consuming one session (increments `redeemedSessions`; receipt written).                                           |
| **Workout chart**      | `.../workout-charts/{id}`: reusable training-plan template (rich-text content).                                   |
| **Workout assignment** | `.../workoutAssignments/{id}`: a chart assigned to a member (with snapshot).                                      |
| **Trainer**            | Staff (role includes `trainer`) assigned to a session; not modeled on charts/assignments.                         |
| **Business today**     | Date-only "now" in `Asia/Kolkata`.                                                                                |

---

## 3. Actors

| Actor                                   | Responsibilities / Permissions                      |
| --------------------------------------- | --------------------------------------------------- |
| **Staff with `member-sessions:*`**      | View/edit/redeem sessions.                          |
| **Staff with `workout-charts:*`**       | Manage chart templates.                             |
| **Staff with `workoutAssignments:*`**   | Assign charts to members.                           |
| **Trainer (staff)**                     | Assigned to sessions; delivers redemptions.         |
| **Linked member**                       | Read own sessions/assignments (and via member app). |
| **Cron (`checkExpiredMemberSessions`)** | Activate/expire sessions.                           |
| **Super Admin**                         | Full access.                                        |

---

## 4. Entry Points

| Entry point                                      | Type           | Trigger                            |
| ------------------------------------------------ | -------------- | ---------------------------------- |
| `/member-sessions`, `/member-sessions/:id`       | Routes         | Session list/detail/redeem.        |
| `/workout-charts` (`WorkoutChartsPage`)          | Route          | Chart CRUD.                        |
| `/workoutAssignments` (`WorkoutAssignmentsPage`) | Route          | Assignment CRUD.                   |
| `AssignWorkoutDialog` / `MemberWorkoutsList`     | UI             | Assign chart from member surfaces. |
| `RedeemSessionDialog`                            | UI             | Redeem a session.                  |
| `completeSale` (sessionPlan line)                | Cloud Function | Create member session.             |
| `checkExpiredMemberSessions`                     | Cron 00:45 IST | Activate/expire.                   |
| `onMemberSessionEntitlementWritten`              | Trigger        | Recompute member entitlement.      |

---

## 5. Features

### 5.1 Member session creation (at sale)

- **Purpose:** Grant a PT/class pack on purchase.
- **Description:** `completeSale` session line creates a member-session with `totalSessions`, validity window, trainer, status.
- **Preconditions:** Active session-plan; trainer assigned when catalog `assignment !== 'optional'`; member active.
- **Postconditions:** Session created with service config snapshotted (`assignment`, `accessPolicy`, etc.); entitlement recompute (respects access flag + `accessPolicy`).

### 5.2 Session redemption

- **Purpose:** Consume a session.
- **Description:** Transaction validates active/non-paused/within-validity/remaining; increments `redeemedSessions`; sets `completed` when exhausted; writes a redemption receipt with validity window (1h/12h/24h).
- **Preconditions:** `canRedeemMemberSession` (active session + active member + remaining + not past end).
- **Postconditions:** Redemption recorded; receipt printable.

### 5.3 Session lifecycle

- **Purpose:** Keep status accurate.
- **Description:** Cron activates due `upcoming` and expires past-end `active` sessions (skipping fully-redeemed count packs).

### 5.4 Workout charts

- **Purpose:** Reusable training-plan templates.
- **Description:** CRUD charts: `title`, `goal`, `difficulty` (beginner/intermediate/advanced), `scheduleType` (weekly/split/custom), rich-text `description` (Tiptap), `isActive`.

### 5.5 Workout assignments

- **Purpose:** Assign a chart to a member.
- **Description:** Create assignment (`memberId`, `workoutChartId`, optional `snapshot`, `assignedAt`, `assignedBy`); unassign by delete.

---

## 6. Business Workflows

### 6.1 Sell session pack (primary)

1. POS Services tab session line → `processSessionPlanLine`: `totalSessions = includeSessions ? (numberOfClasses||1) : 0`; `validityDays||90`; trainer required when catalog `assignment !== 'optional'`.
2. `endDate = startDate + validityDays`; status derived; session created with `orderId`/`invoiceId` and `sessionPlan` snapshot (includes `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`).
3. Member entitlement recompute (session-only → `active` only when access flag off or `accessPolicy === 'during_service'`).

### 6.2 Redeem session (primary)

1. Staff opens `RedeemSessionDialog`, picks validity window, confirms.
2. Transaction validates and increments; `completed` if exhausted.
3. Redemption receipt doc written; printable token = last 8 chars of id.

### 6.3 Lifecycle cron (scheduled)

1. `upcoming → active` when `startDate <= today` (and not already past end).
2. `active → expired` when `endDate < today` (skip fully-redeemed count packs); set `expiredAt`.

### 6.4 Assign workout chart (alternate)

1. From `AssignWorkoutDialog`/`MemberWorkoutsList`: pick chart (duplicate-blocked) → create assignment with snapshot + `assignedBy`.
2. (`WorkoutAssignmentsPage` create sets `assignedAt` only — no snapshot/assignedBy.)

### 6.5 Pause (alternate)

1. Active session paused → `status: paused` + pause fields, `prePauseEndDate`.
2. Reactivation extends `endDate` by paused days; restores `active`.

### 6.6 Refund/cancel (exceptional)

1. Order refund/void → session `status: cancelled`, `paymentStatus: refunded`; member recompute.

### 6.7 State Diagram — Member session

```
[sale] --start>today--> upcoming --cron--> active
[sale] --immediate--> active --redeem all--> completed
active --endDate<today (cron)--> expired
active --pause--> paused --reactivate(+extend)--> active
active|upcoming --refund/void--> cancelled
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                                                                                                      | Source                                                        |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------- | --- | ---- | ------------------------ |
| BR-1  | Session requires `memberId`, `sessionPlanId`; status enum active/upcoming/completed/cancelled/expired/suspended/paused; paymentStatus pending/paid.                                                                                                       | `member-sessions/model/schema.ts`                             |
| BR-2  | `totalSessions = includeSessions ? (numberOfClasses                                                                                                                                                                                                       |                                                               | 1) : 0`; `validityDays |     | 90`. | `fulfillment.ts:115-181` |
| BR-3  | Session sale requires an assigned trainer when catalog `assignment !== 'optional'` (else throws).                                                                                                                                                         | `fulfillment.ts`                                              |
| BR-4  | `endDate = addCalendarDaysToYmd(startDate, validityDays)`.                                                                                                                                                                                                | `fulfillment.ts`, `subscriptionQueueValidation.ts:120-127`    |
| BR-5  | Status derived: end<today→expired, start>today→upcoming, else active.                                                                                                                                                                                     | `memberSessionStatus.ts:11-18`                                |
| BR-6  | Redemption requires active, non-paused/suspended, within validity, remaining sessions.                                                                                                                                                                    | `redemptionService.ts:29-68`, `memberSessionRedeemability.ts` |
| BR-7  | Redemption increments `redeemedSessions`; `completed` when `>= total`; writes receipt.                                                                                                                                                                    | `redemptionService.ts`                                        |
| BR-8  | Cron activates upcoming and expires past-end active (skip fully-redeemed count packs).                                                                                                                                                                    | `checkExpiredMemberSessions.ts`                               |
| BR-9  | Cron never sets `completed` (redemption-only).                                                                                                                                                                                                            | `checkExpiredMemberSessions.ts`                               |
| BR-10 | Only `active` member-sessions count toward `member.status: active`; upcoming does not. Session-only members are `active` when flag off (default) or when `accessPolicy === 'during_service'`; otherwise `inactive` when `accessRequiresMembership` is on. | `deriveMemberEntitlementState.ts:76-114`                      |
| BR-11 | Status/endDate/memberId change recomputes member entitlement.                                                                                                                                                                                             | `onMemberSessionEntitlementWritten`                           |
| BR-12 | Client cannot write session pause fields.                                                                                                                                                                                                                 | `firestore.rules:734`                                         |
| BR-13 | Workout chart content is rich-text `description`; no structured exercises/sets/reps.                                                                                                                                                                      | `workout-charts/model/schema.ts`                              |
| BR-14 | Workout assignment has no `status` field; trainer not modeled (only `assignedBy`).                                                                                                                                                                        | `workout-assignments/model/schema.ts`                         |
| BR-15 | Refund/void reverses session → cancelled + refunded.                                                                                                                                                                                                      | `fulfillmentReversal.ts:141-145`                              |

---

## 8. Validation Rules

### Client (Zod)

- `MemberSessionSchema`: `memberId`/`sessionPlanId` required; counts ≥0; status/paymentStatus enums; `.passthrough()` snapshot.
- `RedemptionSchema`: receipt fields; `.passthrough()`.
- `WorkoutChartSchema`: `title` required; difficulty/scheduleType enums; `description` any (Tiptap); `isActive` default true.
- `WorkoutAssignmentSchema`: `memberId`, `workoutChartId` required; optional snapshot/assignedAt/assignedBy.

### Server

- Sale: trainer required when `assignment !== 'optional'`; date/total derivation; service config snapshotted.
- Redemption: transactional eligibility checks.
- Cron: date-based activation/expiry.

### Firestore Rules

| Resource (perm idx)           | Read                                                           | Write                                                                                                                                |
| ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| member-sessions (17) ~704-774 | staff `member-sessions:read` / linked member / app-user branch | create `member-sessions:create` (+eligible member for active); update (+not pause-field, +eligible); delete `member-sessions:delete` |
| redemptions (nested)          | staff perm / linked member                                     | `member-sessions:write`                                                                                                              |
| workoutCharts ~776-778        | `workoutCharts` perm                                           | `workoutCharts` perm                                                                                                                 |
| workoutAssignments ~781-792   | `workout-assignments:read` / linked member / app-user          | `workoutAssignments:write`                                                                                                           |

> **Path/permission mismatch:** charts are written to `workout-charts` (hyphen) but rules match `workoutCharts` (camelCase) — see §18.

---

## 9. Permission Matrix

| Operation      | Staff                      | Member              | Server | Super Admin |
| -------------- | -------------------------- | ------------------- | ------ | ----------- |
| View sessions  | `member-sessions:read`     | ✅ own              | ✅     | ✅          |
| Redeem session | `member-sessions:write`    | ❌                  | ✅     | ✅          |
| Edit session   | `member-sessions:update`   | ❌                  | ✅     | ✅          |
| Create session | (sale engine)              | ❌                  | ✅     | ✅          |
| Manage charts  | `workout-charts:*`         | read own (assigned) | —      | ✅          |
| Assign chart   | `workoutAssignments:write` | ❌                  | —      | ✅          |

Tier: MemberSessions Growth+; WorkoutCharts Basic+; WorkoutAssignments Growth+.

---

## 10. State Model

### Member session `status`

`upcoming → active → completed` (redemption); `active → expired` (cron); `paused` (pause); `cancelled` (refund/void). `suspended` exists in enum/redeem-guard but no server writer.

### Member session `paymentStatus`

`pending → paid`; `refunded` on reversal.

### Workout chart

`isActive` boolean; no lifecycle.

### Workout assignment

No status field; exists until deleted (unassign).

---

## 11. Data Model

### `.../member-sessions/{id}` (+ `/redemptions/{id}`)

`memberId`, `sessionPlanId`, `includeSessions?`, `sessionType?`, `totalSessions`, `redeemedSessions`, `assignedTrainerId?`, `startDate?`, `endDate?`, `expiredAt?`, `lastRedeemedAt?`, `originalSessions?`, `status`, `paymentStatus`, `orderId?`, `paymentId?`, `invoiceId?` (runtime), `sessionPlan` snapshot (includes `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`), pause fields, timestamps. Redemption: `redeemedAt`, `validUntil`, `validityHours`, `trainerName?`, `memberName?`, `sessionPlanName?`, `redeemedSessionsAfter`, `totalSessions`.

### `.../workout-charts/{id}`

`title`, `goal?`, `difficulty?`, `scheduleType?`, `description` (Tiptap JSON), `isActive`, audit.

### `.../workoutAssignments/{id}`

`memberId`, `workoutChartId`, `snapshot?` (`title`/`goal`/`difficulty`/`scheduleType`/`description`/`isActive`), `assignedAt?`, `assignedBy?`.

### IDs

Member session: `stableId('member_session', `${orderId}_${lineId}`)`.

### Relationships

- Session → member, session-plan (`05`), trainer (staff), order/invoice (`07`/`09`).
- Assignment → member + workout chart (with snapshot copy).

### Derived

- Session `status` from dates; `completed` from redemption count.
- Member `status` partly from active sessions (`03`).

---

## 12. Business Calculations

### 12.1 Session pack

`totalSessions = includeSessions ? (numberOfClasses||1) : 0`; `endDate = startDate + (validityDays||90)`.

### 12.2 Redemption

`redeemedSessionsAfter = redeemedSessions + 1`; `status = redeemedSessionsAfter >= total ? 'completed' : 'active'`.

### 12.3 Redemption validity window

`validityHours ∈ {1,12,24}` → `validUntil = redeemedAt + validityHours`.

### 12.4 Pause extension

Reactivation: `endDate += actualPausedDays`.

---

## 13. Side Effects

| Operation                      | Side effects                                               |
| ------------------------------ | ---------------------------------------------------------- |
| Session sale                   | Session created; member entitlement recompute.             |
| Redemption                     | `redeemedSessions`++, possible `completed`, receipt doc.   |
| Cron                           | Activate/expire; entitlement projection via trigger.       |
| Status/end/member change       | `onMemberSessionEntitlementWritten` → member recompute.    |
| Pause/reactivate               | Pause fields; `endDate` extended; member pause projection. |
| Refund/void                    | Session cancelled/refunded; member recompute.              |
| Workout chart/assignment write | None (no triggers/notifications).                          |

---

## 14. Dependencies

**Upstream:** Session-plans / Services catalog (`05`, snapshot + service config), Sales (`07`, creation), Members (`03`, eligibility/status), Settings (`16`, `accessRequiresMembership`), Staff (`13`, trainer), Tenant (tier/branch), Member-pause functions.

**Downstream:**

- **Members (`03`):** active-session status projection; pause.
- **Attendance/Reports (`10`/`15`):** PT utilization from sessions.
- **Sales (`07`):** refund reversal.

> Workout charts/assignments have no downstream automation (no triggers/notifications).

---

## 15. Failure Conditions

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

## 16. Edge Cases

- **Validity-only pass:** `totalSessions: 0`; calendar access, no redemption.
- **Upcoming sessions** do not make a member `active`; only active sessions do.
- **MemberSessionsPage read-only:** no create/delete (comment: pending sales-flow migration); creation only via sale.
- **`suspended` session status:** in enum + redeem guard, but no server writer sets it.
- **Workout charts have no structured exercises** — content is Tiptap rich text only.
- **`WorkoutAssignmentsPage` create** omits snapshot/`assignedBy` (member-dialog flows include them).
- **`getRedemptionsApi`** path appears unused (hook reads Firestore directly).

---

## 17. External Integrations

| Integration            | Purpose                                   |
| ---------------------- | ----------------------------------------- |
| Firestore transactions | Atomic redemption + receipt.              |
| Cloud Scheduler        | Session lifecycle cron (00:45 IST).       |
| Firestore triggers     | Entitlement projection on session change. |

> No notifications or external services for charts/assignments.

---

## 18. Known Functional Limitations

| Item                                        | Status                 | Evidence                                                                                                                                                                                                                                           |
| ------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structured exercises/sets/reps on charts    | **Not modeled**        | Content is Tiptap `description`.                                                                                                                                                                                                                   |
| Workout assignment `status`                 | **Not implemented**    | No field.                                                                                                                                                                                                                                          |
| Trainer on charts/assignments               | **Not modeled**        | Only `assignedBy` (generic staff).                                                                                                                                                                                                                 |
| Member session `suspended` writer           | **None**               | Enum/redeem-guard only.                                                                                                                                                                                                                            |
| MemberSessionsPage create/delete            | **Disabled**           | Read-only; creation via sale.                                                                                                                                                                                                                      |
| `WorkoutAssignmentsPage` snapshot on create | **Incomplete**         | Missing vs member-dialog flows.                                                                                                                                                                                                                    |
| Workout-chart Firestore rules path          | **Mismatch**           | Rules match `workoutCharts`, collection is `workout-charts`.                                                                                                                                                                                       |
| Cloud Functions for workouts                | **None**               | No triggers/scheduled/notifications.                                                                                                                                                                                                               |
| `getRedemptionsApi`                         | **Unused**             | Path omits session id segment.                                                                                                                                                                                                                     |
| `membershipRequirement` enforcement         | **Partially enforced** | Field stored/snapshotted; `assertSaleLinePolicy` enforces at checkout for session and facility lines; client POS pre-check for sessions only (`memberEntitlementGuard.ts`, `posItemDefinitions.ts`). See also ch. `19` for facility access parity. |
| Scheduling-based services                   | **Deferred**           | Appointment/class/assessment delivery types have no fulfillment path.                                                                                                                                                                              |

---

## 19. Traceability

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
