# 03 — Members

## 1. Module Overview

### Purpose

The Members module manages the **member directory** — the people who buy memberships and use the facility. It owns member identity, demographics, lifecycle status, the link between a member and their consumer app account, and the **derived entitlement state** that reflects whether a member currently has active access.

### Scope

- Member CRUD (create, read, update, soft-delete) within a branch.
- Derived member **status** (`active`/`inactive`/`suspended`/`expired`) computed from subscriptions, member sessions, and pauses.
- Member **pause** (freeze) of subscriptions, member-sessions, facility bookings, and legacy facility reservations.
- Member-app account linking (`uid` linkage, consent-based).
- Inactivity nudges and last-visit denormalization.
- Bulk import.

Subscriptions, member-sessions (PT packs), and facility entitlements (facility-bookings and legacy facility-reservations) are specified in their own chapters (`06`, `05`, `20`, and `19` respectively); this chapter documents how they roll up into member status and pause behavior.

### Business Objectives

- Maintain a single source of truth per member with an accurate, automatically-derived access status.
- Let members freeze entitlements within tenant policy without losing paid time.
- Bridge the staff CRM member record and the member's own app identity.

### Responsibilities

- Persist member records and enforce member-count tier limits.
- Recompute member status whenever entitlements change.
- Coordinate pause/reactivate operations and their projections.
- Soft-delete members while retaining historical records.

---

## 2. Business Concepts

| Concept                         | Definition                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Member**                      | A person record under a branch (`tenants/{t}/branches/{b}/members/{id}`). Identified primarily by `phone`.                                                                                                                                                                                                                                         |
| **Member status**               | `active`, `inactive`, `suspended`, `expired`, `deleted` — mostly **derived** from entitlements, not set manually (except suspend/delete).                                                                                                                                                                                                          |
| **Entitlement**                 | A grant of access: a subscription, a member-session pack, a facility booking (plan-first), or a legacy facility reservation (asset-first).                                                                                                                                                                                                         |
| **Derived entitlement state**   | The computed `{ status, subscriptionId, clearSubscriptionId }` from active/paused entitlement docs.                                                                                                                                                                                                                                                |
| **subscriptionId pointer**      | The member's "current" subscription (keeper) used by UI; cleared when none qualifies.                                                                                                                                                                                                                                                              |
| **Member pause**                | A freeze applied to selected entitlements for up to a policy-defined number of days.                                                                                                                                                                                                                                                               |
| **Pause projection**            | Summary written onto the member: `pauseState` (`none`/`partially_paused`/`paused_inactive`), `activePauseIds[]`, `pauseMaxEndDate`.                                                                                                                                                                                                                |
| **App user (`appusers/{uid}`)** | The member's consumer-app identity, linked to the CRM member via `member.uid`.                                                                                                                                                                                                                                                                     |
| **Soft delete**                 | Member retained with `deletedAt`/`deletedBy`/`deleteReason`/`deleteSource`; status `deleted`.                                                                                                                                                                                                                                                      |
| **Access separation**           | Tenant flag `salesSettings.accessRequiresMembership` (default off) plus per-entitlement `accessPolicy` on session-plan and facility-plan snapshots (`none` \| `during_service`). When flag on, session-only or facility-booking-only members do not grant `active` unless at least one active entitlement has `accessPolicy === 'during_service'`. |

---

## 3. Actors

| Actor                      | Responsibilities / Permissions                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Staff with `members:*`** | Create/read/update members; change status; export; link branch. Physical delete is **not** allowed (soft-delete callable only). |
| **Owner (admin)**          | All member operations.                                                                                                          |
| **Super Admin**            | Full access incl. physical delete; bypasses branch/tenant gates.                                                                |
| **Member (app user)**      | Reads own member doc (matched by `uid`); may self-link via `linkMemberProfile` with consent and phone match.                    |
| **Scheduled jobs**         | Inactivity nudges, paused-item expiry checks.                                                                                   |
| **Cloud Functions**        | Recompute entitlement status, pause/reactivate, soft-delete.                                                                    |

---

## 4. Entry Points

| Entry point                                        | Type                        | Trigger                                                                     |
| -------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------- |
| `/members` (`MembersPage`)                         | Route                       | List/create/edit members.                                                   |
| `/members/:id` (`MemberDetailsPage`)               | Route                       | Member profile, tabs (subscriptions, payments, sessions, pauses, workouts). |
| `membersApi`                                       | Client service              | CRUD via `createResource`.                                                  |
| `softDeleteMember`                                 | Cloud Function (callable)   | Soft-delete a member.                                                       |
| `recomputeMemberEntitlementCallable`               | Cloud Function (callable)   | Force member-status projection after edits.                                 |
| `pauseMemberItems` / `reactivatePausedMemberItems` | Cloud Functions (callable)  | Pause/reactivate entitlements.                                              |
| `linkMemberProfile` / `finalizeMemberLink`         | Cloud Functions (callable)  | Member-app account linking.                                                 |
| `checkInactivity`                                  | Scheduled (02:00 IST daily) | Inactivity nudges.                                                          |
| `checkPausedMemberItems`                           | Scheduled                   | Auto-expire/reactivate paused items.                                        |
| Subscription/session/payment writes                | Triggers                    | Re-derive member status.                                                    |

---

## 5. Features

### 5.1 Member Directory CRUD

- **Purpose:** Maintain member records.
- **Description:** `membersApi` CRUD scoped to active tenant+branch; Zod-validated; timestamps injected.
- **Preconditions:** `members:create/read/update`; active branch match; member count below `maxMembers` for create.
- **Postconditions:** Member doc persisted; lists invalidated.

### 5.2 Derived Member Status

- **Purpose:** Reflect real access without manual status juggling.
- **Description:** `deriveMemberEntitlementState` computes status from active/paused subscriptions, member-sessions, and facility bookings; `recomputeMemberEntitlement` writes the patch and the pause projection. When `accessRequiresMembership` is off (default), active member-sessions or facility bookings alone grant `active` (legacy). When on, session-only or facility-booking-only members stay `inactive` unless an active entitlement snapshot has `accessPolicy === 'during_service'`.
- **Preconditions:** Member not deleted.
- **Postconditions:** `status` and `subscriptionId` updated only when changed.

### 5.3 Member Pause (Freeze)

- **Purpose:** Temporarily freeze entitlements within policy.
- **Description:** `pauseMemberItems` freezes selected subscriptions, sessions, facility bookings (`itemKey: facilityBooking:{id}`), and legacy facility reservations up to `maxPauseDays`; `reactivatePausedMemberItems` resumes them, extending end dates by actual paused days.
- **Preconditions:** Tenant pause policy enabled; valid item refs; within min/max pause days.
- **Postconditions:** Pause record created; projection updated; entitlement end dates extended on reactivation.

### 5.4 Member-App Linking

- **Purpose:** Connect a CRM member to their app account.
- **Description:** `linkMemberProfile` verifies the caller's phone matches the member's phone and consent is given, then sets `member.uid` and updates `appusers/{uid}`.
- **Preconditions:** Authenticated; consent true; phone match; member not already linked to another account.
- **Postconditions:** `member.uid = caller`; app-user membership updated. Idempotent if already linked to caller.

### 5.5 Inactivity Nudges

- **Purpose:** Re-engage lapsed active members.
- **Description:** Daily job pushes a nudge to active members whose `lastVisitedAt` is older than 7 days (and who joined > 7 days ago).
- **Preconditions:** Member `active`, has `uid`, `lastVisitedAt < 7 days ago`.
- **Postconditions:** Push notification sent.

### 5.6 Soft Delete

- **Purpose:** Remove a member while keeping history.
- **Description:** `softDeleteMember` marks the member deleted with audit fields; physical delete reserved for super admin.
- **Preconditions:** `members` write authority via callable.
- **Postconditions:** Member excluded from active operations; record retained.

### 5.7 Bulk Import

- **Purpose:** Onboard many members at once.
- **Description:** `importMembersService` ingests member rows. (See §19.)

---

## 6. Business Workflows

### 6.1 Create Member (primary)

1. Staff opens `/members`, fills form (name, phone required).
2. On submit, Rules check `members:create`, branch match, and member-count < `maxMembers`.
3. Member created `status: inactive` (until an entitlement is added).

### 6.2 Entitlement Change → Status Recompute (primary)

1. A subscription, member-session, or facility entitlement is created, updated, expires, or is paused.
2. A trigger (or `recomputeMemberEntitlementCallable`) runs `recomputeMemberEntitlement`.
3. `deriveMemberEntitlementState` evaluates:
   - **deleted** → no change (returns null).
   - **suspended** → keep suspended; keeper subscription pointer maintained.
   - active subscriptions exist → `active` with keeper subscription.
   - else active member-sessions → if `accessRequiresMembership === false` (default): `active`, no subscription pointer; if flag on: `active` only when any session has `accessPolicy === 'during_service'`, else `inactive`.
   - else active facility bookings → same access rules as sessions (reads `facilityPlan.accessPolicy` from snapshot).
   - else paused access exists → `inactive`, keeper pointer if any.
   - else any entitlement doc ever existed → `expired`.
   - else → `inactive`.
4. Member patched only if status/pointer changed; pause projection rewritten.

### 6.3 Pause → Reactivate (alternate)

1. Staff selects pausable items and `maxPauseDays`; calls `pauseMemberItems`.
2. Server computes `maxEndDate = start + (maxPauseDays - 1)`, freezes items, writes pause record + projection.
3. On `reactivatePausedMemberItems`, server computes `actualPausedDays` (capped at reactivation date and `maxPauseDays`) and extends entitlement end dates by that many days.
4. Member status re-derived.

### 6.4 Member-App Link (alternate)

1. App user calls `linkMemberProfile` with tenant/branch/member + consent.
2. Server verifies phone match (token `phone_number` or `appusers` phone, E.164-normalized).
3. Transactionally sets `member.uid` and updates `appusers/{uid}` memberships.

### 6.5 Exceptional Flows

- **Member count at limit:** create denied by Rules.
- **Phone mismatch on link:** `permission-denied`.
- **Already linked to another account:** `failed-precondition`.
- **Client attempts to write derived/pause/archive fields:** Rules reject (those are server-owned).

### 6.6 State Diagram — Member Status

```
[inactive] --add active subscription/session--> [active]
[active] --all entitlements expire--> [expired]
[active/expired] --only paused access remains--> [inactive]
[any] --manual suspend--> [suspended] --resume--> (re-derived)
[any] --softDeleteMember--> [deleted]
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                                                                                                                                              | Source                                                 |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| BR-1  | Member requires `name` and `phone` (≥ 10 digits). Default `country: India`, default `status: inactive`.                                                                                                                                                                                           | `members/model/schema.ts`                              |
| BR-2  | Member creation blocked when `tenant.memberCount >= maxMembers` (unless `-1`).                                                                                                                                                                                                                    | `firestore.rules`                                      |
| BR-3  | Member status is derived from entitlements; staff cannot directly write derived status, pause projection, or archive fields.                                                                                                                                                                      | `firestore.rules`, `deriveMemberEntitlementState.ts`   |
| BR-4  | `suspended` is preserved across recompute; suspension is a manual override.                                                                                                                                                                                                                       | `deriveMemberEntitlementState.ts`                      |
| BR-5  | Active subscriptions → `active`; if none but active member-sessions → session access rules (see BR-5a); if none but active facility bookings → same access rules from `facilityPlan.accessPolicy` snapshot (see BR-5a). No subscription pointer for session-only or facility-booking-only access. | `deriveMemberEntitlementState.ts`                      |
| BR-5a | When `accessRequiresMembership` is off (default), active sessions or facility bookings alone → `active`. When on, `active` only if any has `accessPolicy === 'during_service'`, else `inactive`.                                                                                                  | `deriveMemberEntitlementState.ts`                      |
| BR-6  | Only paused access remaining → `inactive`; any past entitlement but none now → `expired`; nothing ever → `inactive`.                                                                                                                                                                              | `deriveMemberEntitlementState.ts`                      |
| BR-7  | `subscriptionId` keeper is chosen via `pickKeeperSubscriptionId`; cleared when no keeper qualifies.                                                                                                                                                                                               | `deriveMemberEntitlementState.ts`, `entitlementPicker` |
| BR-8  | Pause `maxEndDate = start + (maxPauseDays - 1)` inclusive; `maxPauseDays ≥ 1`.                                                                                                                                                                                                                    | `pauseMath.ts`                                         |
| BR-9  | Reactivation paused days = inclusive days from start to min(reactivationDate, maxEndDate), capped at `maxPauseDays`; entitlement end dates extended by that amount.                                                                                                                               | `pauseMath.ts`                                         |
| BR-10 | Member-app linking requires consent and a phone match (E.164).                                                                                                                                                                                                                                    | `linkMemberProfile.ts`                                 |
| BR-11 | A member already linked to another `uid` cannot be re-linked.                                                                                                                                                                                                                                     | `linkMemberProfile.ts`                                 |
| BR-12 | Physical member delete is super-admin only; staff use `softDeleteMember`.                                                                                                                                                                                                                         | `firestore.rules`, `softDeleteMember.ts`               |
| BR-13 | Inactivity nudge targets active members with `lastVisitedAt` older than 7 days and joined > 7 days ago.                                                                                                                                                                                           | `checkInactivity.ts`                                   |
| BR-14 | A member may read their own member doc when `member.uid == auth.uid`.                                                                                                                                                                                                                             | `firestore.rules`                                      |
| BR-15 | Pause operations are idempotent via `idempotencyKey`.                                                                                                                                                                                                                                             | `memberPauseCallables.ts`, pause idempotency           |

---

## 8. Validation Rules

### Client-side (Zod)

| Field       | Rule                                                              | Source         |
| ----------- | ----------------------------------------------------------------- | -------------- |
| `name`      | required                                                          | `MemberSchema` |
| `phone`     | min 10 chars                                                      | `MemberSchema` |
| `email`     | valid email or empty                                              | `MemberSchema` |
| `gender`    | enum Male/Female/Other (empty→undefined)                          | `MemberSchema` |
| `country`   | enum India/Other (default India)                                  | `MemberSchema` |
| `status`    | enum active/inactive/suspended/expired/deleted (default inactive) | `MemberSchema` |
| `joinDate`  | required ISO date                                                 | `MemberSchema` |
| `stateCode` | max 2 chars                                                       | `MemberSchema` |

(Schema is `.passthrough()` — extra denormalized fields allowed.)

### Server-side

| Flow                | Rule                                                | Source                       |
| ------------------- | --------------------------------------------------- | ---------------------------- |
| `pauseMemberItems`  | valid item refs; `maxPauseDays ≥ 1`; policy enabled | `pauseMath.ts`, pause guards |
| `linkMemberProfile` | tenant+member required; consent true; phone match   | `linkMemberProfile.ts`       |
| `softDeleteMember`  | tenant/branch/member required                       | `softDeleteMember.ts`        |

### Firestore Rules

- Read: own `uid` or `members:read` + branch match.
- Create: `members:create` + branch + under member limit.
- Update: `members:update` + branch, **excluding** derived-status / pause-projection / archive field changes; or member self-link (`canLinkOwnMemberUid`).
- Delete: super admin only.

---

## 9. Permission Matrix

| Operation                                | Member (self)  | Staff `members:*`   | Owner | Super Admin |
| ---------------------------------------- | -------------- | ------------------- | ----- | ----------- |
| Read own member                          | ✅             | ✅                  | ✅    | ✅          |
| Read others                              | ❌             | ✅ (`members:read`) | ✅    | ✅          |
| Create member                            | ❌             | ✅ (≤ limit)        | ✅    | ✅          |
| Update member (non-derived)              | self-link only | ✅                  | ✅    | ✅          |
| Change derived status / pause projection | ❌             | ❌ (server only)    | ❌    | via server  |
| Soft delete                              | ❌             | ✅ (callable)       | ✅    | ✅          |
| Physical delete                          | ❌             | ❌                  | ❌    | ✅          |
| Pause/reactivate                         | ❌             | ✅ (callable)       | ✅    | ✅          |

---

## 10. State Model

- **Member status:** inactive ↔ active, active → expired, → inactive (paused-only), manual → suspended, → deleted (soft).
- **Pause state (`pauseState`):** `none` → `partially_paused` (some items paused) / `paused_inactive` (access frozen) → back to `none` on reactivation.
- **Link state:** unlinked → linked (`uid` set); ALREADY_LINKED idempotent path.
- **Status authority:** entitlement-derived for active/inactive/expired; manual for suspended/deleted.

---

## 11. Data Model

### `tenants/{t}/branches/{b}/members/{memberId}`

Identity (`name`, `phone`, `email`, `pin`), demographics (`dateOfBirth`, `gender`), location (`address`, `city`, `state`, `country`, `gstin`, `stateCode`), `status`, `joinDate`, `emergencyContact`, system (`uid`, `subscriptionId`, `photoURL`, `lastVisitedAt`), soft-delete audit (`deletedAt`, `deletedBy`, `deleteReason`, `deleteSource`), pause projection (`pauseState`, `activePauseIds[]`, `pauseMaxEndDate`), `tenantId`, `createdAt`, `updatedAt`. (`members/model/schema.ts`)

### Related

- `appusers/{uid}`: consumer-app identity (`tenantIds[]`, `activeGym`, `activeBranchId`, `branchIds[]`). (`linkMemberProfile.ts`)
- Member pause records and idempotency docs: `.../member-pauses/{id}`, `.../member-pause-idempotency/{key}`. (`firestore.rules`)
- Entitlements: subscriptions, member-sessions, facility-bookings, and legacy facility-reservations under the same branch.

### Derived / calculated

- `status` and `subscriptionId` (from `deriveMemberEntitlementState`).
- `pauseState`, `activePauseIds`, `pauseMaxEndDate` (from pause projection).
- `lastVisitedAt` (denormalized from attendance).
- Tenant `memberCount` (used for limit enforcement).

### Transactions

- `linkMemberProfile` updates member + appuser atomically.
- Pause/reactivate operate transactionally over entitlement docs + pause record.

---

## 12. Business Calculations

### 12.1 Member status derivation

Priority: deleted → suspended(keep) → active-subs(active) → active-sessions(active if flag off or `during_service`; else inactive) → active-facility-bookings(same rules) → paused-access(inactive) → any-entitlement(expired) → none(inactive). (`deriveMemberEntitlementState.ts`; `recomputeMemberEntitlement.ts` reads `tenant.salesSettings.accessRequiresMembership` and `accessPolicy` from session/facility-plan snapshots.)

### 12.2 Pause math

- `inclusivePausedDays(start,end) = max(0, diffDays) + 1`.
- `maxEndDate = start + (maxPauseDays - 1)`.
- `actualPausedDays = min(inclusiveDays(start, min(reactivation,maxEnd)), maxPauseDays)`.
- `extendEndDateByDays(endDate, days)` adds the consumed pause days back to entitlement end. (`pauseMath.ts`)

### 12.3 Inactivity cutoff

`cutoff = todayStart - 7 days`; nudge if `lastVisitedAt < cutoff` and `joinDate <= cutoff`. (`checkInactivity.ts`)

### 12.4 Keeper subscription

`pickKeeperSubscriptionId` selects the representative active/paused subscription for the member pointer. (`entitlementPicker`)

---

## 13. Side Effects

| Operation                                                            | Side effects                                                                                         |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Subscription/session/facility entitlement create/update/expire/pause | Triggers `recomputeMemberEntitlement` → patches member `status`/`subscriptionId` + pause projection. |
| `pauseMemberItems`                                                   | Freezes entitlements; writes pause record + idempotency; updates projection; re-derives status.      |
| `reactivatePausedMemberItems`                                        | Extends entitlement end dates by actual paused days; updates projection; re-derives status.          |
| `linkMemberProfile`                                                  | Sets `member.uid`; updates `appusers/{uid}` memberships.                                             |
| `softDeleteMember`                                                   | Sets deletion audit fields; status `deleted`.                                                        |
| `checkInactivity`                                                    | Sends inactivity push notifications.                                                                 |
| `checkPausedMemberItems`                                             | Auto-reactivates/expires paused items past `maxEndDate`.                                             |
| Member create/update                                                 | `createResource` timestamps + list cache invalidation.                                               |

---

## 14. Dependencies

**Upstream:** Tenant Management (branch scope, `maxMembers` limit), Authentication (claims, member self-read), `createResource`.

**Downstream / lateral:**

- **Subscriptions / Plans / Member-sessions:** entitlements that drive member status (`06`, `05`).
- **Payments / Sales / Invoices:** reference `memberId`.
- **Attendance:** updates `lastVisitedAt`, gated by member status.
- **Facilities (`19`):** facility bookings and legacy reservations participating in pause and (for bookings with `during_service`) access derivation.
- **Notifications:** inactivity nudges, push to `member.uid`.
- **Member-app (appusers):** linked identity.

---

## 15. Failure Conditions

| Scenario                                   | Behavior                              | Source                                                  |
| ------------------------------------------ | ------------------------------------- | ------------------------------------------------------- |
| Member limit reached                       | Create denied                         | `firestore.rules`                                       |
| Client writes derived/pause/archive fields | Update denied                         | `firestore.rules`                                       |
| Phone mismatch on link                     | `permission-denied`                   | `linkMemberProfile.ts`                                  |
| Member already linked                      | `failed-precondition`                 | `linkMemberProfile.ts`                                  |
| Member not found on link/recompute         | `not-found` / no-op                   | `linkMemberProfile.ts`, `recomputeMemberEntitlement.ts` |
| Pause beyond policy                        | Rejected by pause guards              | pause guards                                            |
| Physical delete by staff                   | Denied (use soft-delete)              | `firestore.rules`                                       |
| Recompute partial failure                  | Logged; member unchanged when no diff | `recomputeMemberEntitlement.ts`                         |

---

## 16. Edge Cases

- **Active member-sessions but no subscription:** member is `active` with a cleared `subscriptionId` when `accessRequiresMembership` is off (legacy). When flag on and no session has `accessPolicy === 'during_service'`, member is `inactive` despite active sessions; biometric/attendance follow `member.status`.
- **Active facility bookings only:** same access rules as session-only (flag off → `active`; flag on → `active` only when `facilityPlan.accessPolicy === 'during_service'`).
- **Suspended member with active subs:** stays `suspended` but keeps a keeper pointer.
- **Paused sessions ignored when active subs exist:** paused-access only counts sessions if there are no active subscriptions.
- **Idempotent re-link:** re-calling `linkMemberProfile` for the same uid returns `ALREADY_LINKED` and refreshes app-user membership.
- **Join-date guard on inactivity:** brand-new members (joined within 7 days) are skipped.
- **Schema passthrough:** denormalized/legacy fields persist without breaking validation.
- **Facility entitlements in pause:** facility bookings and legacy reservations participate in pause; only facility bookings with `during_service` can grant gym access when access separation is on; legacy reservations alone do not grant access.

---

## 17. External Integrations

| Integration                          | Purpose                                     | Source                                           |
| ------------------------------------ | ------------------------------------------- | ------------------------------------------------ |
| Firebase Cloud Messaging             | Inactivity nudges to members.               | `checkInactivity.ts`, `sendBulkNotifications.ts` |
| Firebase Cloud Functions (scheduler) | Status recompute, pause checks, inactivity. | `functions/src/*`                                |
| Member consumer app (`appusers`)     | Profile linking and member self-service.    | `linkMemberProfile.ts`                           |
| Firestore                            | Member storage, entitlement queries.        | `createResource`, repository                     |

---

## 18. Known Functional Limitations

| Item                           | Status                                       | Evidence                                                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Manual status override         | **Limited to suspend/delete**                | Active/inactive/expired are derived; staff cannot set them directly (Rules block derived-status writes).                                                                                                                               |
| Member self-edit               | **Self-link only**                           | Member can set own `uid` via link; broader self-service edits not in CRM rules.                                                                                                                                                        |
| Member-count limit enforcement | **Depends on `memberCount` denormalization** | Rules compare against `tenant.memberCount`; accuracy relies on that field being maintained.                                                                                                                                            |
| Hard delete                    | **Super admin only**                         | No staff-facing physical delete.                                                                                                                                                                                                       |
| Access separation flag         | **Opt-in (default off)**                     | `salesSettings.accessRequiresMembership` defaults `false`; recommend `scripts/debug/audit-session-only-access-members.ts` before enable. Toggling affects members on next recompute (sale/refund/trigger), not a retroactive bulk job. |

---

## 19. Traceability

| Behavior                     | Implementation                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Member schema                | `src/features/members/model/schema.ts`                                                                                                                                            |
| Member service (CRUD)        | `src/features/members/membersService.ts`                                                                                                                                          |
| Member pages                 | `src/features/members/components/{MembersPage,MemberDetailsPage}.tsx`                                                                                                             |
| Status derivation            | `functions/src/members/deriveMemberEntitlementState.ts`                                                                                                                           |
| Status recompute             | `functions/src/members/recomputeMemberEntitlement.ts` (reads `tenant.salesSettings`, session and facility-plan `accessPolicy` snapshots), `recomputeMemberEntitlementCallable.ts` |
| Client recompute trigger     | `src/features/members/services/syncMemberWithPlanSubscription.ts`                                                                                                                 |
| Pause math                   | `functions/src/members/memberPause/pauseMath.ts`                                                                                                                                  |
| Pause handlers               | `functions/src/members/memberPause/{pauseMemberItemsHandler,reactivatePausedMemberItemsHandler,callables}.ts`                                                                     |
| Pause client callables       | `src/features/member-pause/services/memberPauseCallables.ts`                                                                                                                      |
| Pausable/reactivatable hooks | `src/features/member-pause/hooks/*`, `src/features/member-pause/utils/buildPausableMemberItems.ts`                                                                                |
| Facility bookings client     | `src/features/facilities/facilityBookingsService.ts`                                                                                                                              |
| List pausable items          | `functions/src/members/memberPause/listPausableMemberItems.ts`                                                                                                                    |
| Soft delete                  | `functions/src/members/softDeleteMember.ts`; `src/features/members/services/softDeleteMemberService.ts`                                                                           |
| Member-app linking           | `functions/src/linkMemberProfile.ts`, `functions/src/finalizeMemberLink.ts`                                                                                                       |
| Inactivity job               | `functions/src/checkInactivity.ts`                                                                                                                                                |
| Paused-item check job        | `functions/src/checkPausedMemberItems.ts`                                                                                                                                         |
| Bulk import                  | `src/features/members/services/importMembersService.ts`                                                                                                                           |
| Access rules                 | `firestore.rules` (members ~460–488, member-pauses ~554–579)                                                                                                                      |
