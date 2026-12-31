# 03 — Members

> **Live UI Audit:** Verified on `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, cron, Security Rules, and source-file references below are retained as *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

The Members module manages the **member directory** — the people who buy memberships and use the facility. It owns member identity, demographics, vitals, guardian/emergency contacts, custom additional fields, lifecycle status, AI churn insights, the link between a member and their consumer app account, and the **derived entitlement state** that reflects whether a member currently has active access.

### Scope

- Top-level radio switcher between **`Members`** (`Directory, profiles and status.`) and **`Community`** (`Posts, leaderboard and badges.` → `/members/community`).
- Member directory filtering, sorting (`Sort & filter`), AI churn insights column, quick actions (`Sell`, `Renew`, `WhatsApp`, `Call`, `more`), and Member Detail (drawer on `/members` + full page `/members/:id`) with **9 tabs**.
- Member CRUD (create, read, update, delete) within a branch, plus dynamic custom fields configured in `/member-settings`.
- Member **pause** (`Pause member items` dialog with item-level partial pause) for subscriptions, member-sessions, facility bookings, and legacy facility reservations.
- Derived member **status** (`active`/`inactive`/`suspended`/`expired`), member-app account linking (`uid` linkage), inactivity nudges, last-visit denormalization, and bulk import *(legacy code reference — not directly observable in browser UI)*.

Subscriptions, member-sessions (PT packs), and facility entitlements (facility-bookings and legacy facility-reservations) are specified in their own chapters (`06`, `05`, `20`, and `19` respectively); this chapter documents how they roll up into member status and pause behavior.

### Business Objectives

- Maintain a single source of truth per member with an accurate, automatically-derived access status and AI-assisted churn risk visibility.
- Let members freeze selected entitlements within tenant policy (1–90 days per `/member-settings`) without losing paid time.
- Bridge the staff CRM member record and the member's own app identity (`Mobile app linked`).

### Responsibilities

- Persist member records and enforce member-count tier limits.
- Recompute member status whenever entitlements change *(legacy code reference — not directly observable in browser UI)*.
- Coordinate pause/reactivate operations and their projections.
- Soft-delete members while retaining historical records *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                         | Definition                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Member**                      | A person record under a branch (`tenants/{t}/branches/{b}/members/{id}`). Identified primarily by `phone` and member code.                                                                                                                                                                                                                          |
| **Member status**               | `active`, `inactive`, `suspended`, `expired`, `deleted` — mostly **derived** from entitlements *(legacy code reference — not directly observable in browser UI)*. Live directory filter tabs: `All`, `Active`, `Inactive`, `Expired`.                                                                                                              |
| **AI Insights / Churn Risk**    | Live UI surface in directory (`AI INSIGHTS` column) and member detail default tab (`Insights`), showing risk score (e.g., `Medium 53`; thresholds `High 70+, Medium 40–69`), additive risk factors, visit heatmap, suggested action, AI-drafted WhatsApp message, and inline chat.                                                                     |
| **Entitlement**                 | A grant of access: a subscription, a member-session pack, a facility booking (plan-first), or a legacy facility reservation (asset-first) *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                        |
| **Derived entitlement state**   | The computed `{ status, subscriptionId, clearSubscriptionId }` from active/paused entitlement docs *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                                                               |
| **subscriptionId pointer**      | The member's "current" subscription (keeper) used by UI; cleared when none qualifies *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                                                                             |
| **Member pause**                | A freeze applied to selected entitlements (`item`-level checkboxes, partial pause enabled) for `1–90` days per `/member-settings`.                                                                                                                                                                                                                  |
| **Pause projection**            | Summary written onto the member: `pauseState` (`none`/`partially_paused`/`paused_inactive`), `activePauseIds[]`, `pauseMaxEndDate` *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                               |
| **App user (`appusers/{uid}`)** | The member's consumer-app identity, linked to the CRM member via `member.uid` *(legacy code reference — not directly observable in browser UI)*. Surfaced live via `Mobile app linked` icon and `Mobile app: Linked` on `Overview`.                                                                                                                 |
| **Soft delete**                 | Member retained with `deletedAt`/`deletedBy`/`deleteReason`/`deleteSource`; status `deleted` *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                                                                     |
| **Access separation**           | Tenant flag `salesSettings.accessRequiresMembership` (default off) plus per-entitlement `accessPolicy` on session-plan and facility-plan snapshots (`none` \| `during_service`). When flag on, session-only or facility-booking-only members do not grant `active` unless at least one active entitlement has `accessPolicy === 'during_service'` *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                      | Responsibilities / Permissions                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Staff with `members:*`** | Create/read/update members; export; link branch. Physical delete is **not** allowed (soft-delete callable only) *(legacy code reference — not directly observable in browser UI)*. |
| **Owner (`Admin`)**        | Observed on `Demogym`: full directory access, `Add Member`, `Edit`, `Assign Workout`/`Yoga Session`/`Cardio Session`, `Delete member`, `Sell`, `Pause`, `WhatsApp`, `Call`.     |
| **Super Admin**            | Full access incl. physical delete; bypasses branch/tenant gates *(legacy code reference — not directly observable in browser UI)*.                                            |
| **Member (app user)**      | Reads own member doc (matched by `uid`); may self-link via `linkMemberProfile` with consent and phone match *(legacy code reference — not directly observable in browser UI)*.|
| **Scheduled jobs**         | Inactivity nudges, paused-item expiry checks *(legacy code reference — not directly observable in browser UI)*.                                                                 |
| **Cloud Functions**        | Recompute entitlement status, pause/reactivate, soft-delete *(legacy code reference — not directly observable in browser UI)*.                                                  |

---

## 4. Entry Points

| Entry point                                        | Type                        | Trigger / Live UI Behavior                                                                                                                                     |
| -------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/members`                                         | Route (live UI)             | Directory (`Members` radio: `Directory, profiles and status.`), `Add Member`, `Sort & filter`, row actions, Member Detail drawer.                              |
| `/members/community`                               | Route (live UI)             | `Community` radio (`Posts, leaderboard and badges.`); tabs: `Posts`, `Community Members`.                                                                      |
| `/members/:id`                                     | Route (live UI)             | Full-page Member Detail with **9 tabs**: `Insights` (default), `Overview`, `Attendance`, `Orders`, `Payments`, `Subscriptions`, `Session Plans`, `Facilities`, `Trainings`. |
| `/member-settings`                                 | Route (live UI)             | Pause config (`1–90` days), join QR (`https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`), custom fields builder.           |
| `membersApi`                                       | Client service              | CRUD via `createResource` *(legacy code reference — not directly observable in browser UI)*.                                                                   |
| `softDeleteMember`                                 | Cloud Function (callable)   | Soft-delete a member *(legacy code reference — not directly observable in browser UI)*.                                                                        |
| `recomputeMemberEntitlementCallable`               | Cloud Function (callable)   | Force member-status projection after edits *(legacy code reference — not directly observable in browser UI)*.                                                  |
| `pauseMemberItems` / `reactivatePausedMemberItems` | Cloud Functions (callable)  | Pause/reactivate entitlements *(legacy code reference — not directly observable in browser UI)*.                                                               |
| `linkMemberProfile` / `finalizeMemberLink`         | Cloud Functions (callable)  | Member-app account linking *(legacy code reference — not directly observable in browser UI)*.                                                                  |
| `checkInactivity`                                  | Scheduled (02:00 IST daily) | Inactivity nudges *(legacy code reference — not directly observable in browser UI)*.                                                                           |
| `checkPausedMemberItems`                           | Scheduled                   | Auto-expire/reactivate paused items *(legacy code reference — not directly observable in browser UI)*.                                                         |
| Subscription/session/payment writes                | Triggers                    | Re-derive member status *(legacy code reference — not directly observable in browser UI)*.                                                                     |

---

## 5. Features

### 5.1 Member Directory (`/members`) & Community Switcher

- **View switcher radios:** **`Members`** (`Directory, profiles and status.`) and **`Community`** (`Posts, leaderboard and badges.` → `/members/community`, with `Posts` and `Community Members`).
- **Status filter tabs (live audit snapshot):** `All 94`, `Active 22`, `Inactive 48`, `Expired 15`.
- **Table columns:**
  - `MEMBER` (name, member code, `Mobile app linked` icon, phone).
  - **`AI INSIGHTS`** (priority badge + recommended action + `AI insights for ...`).
  - `STATUS`.
  - `PLAN` (`Started ...`).
  - `LAST VISIT`.
  - `EXPIRY`.
  - `ACTIONS`: `Sell`, `Renew` (shown on expired rows), `WhatsApp`, `Call`, `more`.
- **Row `more` menu:** `Edit`, `Assign Workout`, `Assign Yoga Session`, `Assign Cardio Session`, `Delete member`. *(No `Assign Diet` shortcut and no `Suspend` action visible.)*
- **`Sort & filter` dialog:**
  - **Sort by:** `Needs attention first` (default), `Ending soonest`, `Ending last`, `Visited recently`, `Away the longest`, `Newest joined`, `Oldest joined`, `Name A–Z`, `Member code`, `No sort`.
  - **Membership ends:** `Any end date`, `Ends in 7 days`, `Ends in 30 days`, `Ended in last 30 days`, `No plan`.
  - **Last visit:** `Any last visit`, `Came this week`, `Away 2+ weeks`, `Away 1+ month`, `Never came`.
  - **Tags:** `All tags` + dynamic tags.

### 5.2 Add / Edit Member (`Create Member` Form)

- **Top & identity fields:** `Tap to add photo`, `Name *`, `Phone *` (`+91 (India)`, helper `"10-digit mobile number"`), `Join Date` (default today), `Email`, `Tags` (`e.g. vip, corporate, student`).
- **Demographics:** `Date of Birth`, `Gender` (`Male` / `Female` / `Other`), `Profession`, `Height` (`Centimeters` / `Feet and inches`), `Weight` (`5–400 kg`).
- **Address:** `Address`, `Address 2`, `City`, `State`, `Country` (`India` / `Other`). **NO GST or PIN/postal code field** is present in the live form.
- **Guardian & emergency:** `Guardian Name`, `Guardian Mobile`, `Emergency Contact`.
- **`Notes`.**
- **Additional details:** Dynamic custom fields configured from `/member-settings` (e.g., `New question` Date field).
- **Known Bug (`SD-566`):** Member creation allows saving a **9-digit** phone number in `Phone` and `Emergency Contact` fields (observed `+91984745415` on `Diya Roy`), despite the `"10-digit mobile number"` helper text and legacy `MemberSchema` min-10 check.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `membersApi` CRUD scoped to active tenant+branch; Zod-validated; timestamps injected; Rules enforce `members:create/read/update` and `maxMembers` limit.

### 5.3 Member Detail (Drawer & `/members/:id` — 9 Tabs)

- **Header:** `MEMBERSHIP`, `LAST VISIT`, `Edit member`.
- **Footer:** `Sell`, `Pause`, `WhatsApp`, `Call` *(no Suspend/Soft-Delete button in header or footer)*.
- **9 Tabs (live UI, updated from old 5):**
  1. **`Insights` (default):** activity chips (`Subscription`, `Payment`, `Workout Assigned`, `Session`), `Today's report` (AI churn score e.g. `Medium 53`, trend), `Why ... is at risk` (additive risk factors, `High 70+, Medium 40–69`), `Usual visit times` heatmap, `Suggested action`, `Message ...` (AI-drafted WhatsApp message: `Send on WhatsApp`, `Copy`, `Rewrite`), inline AI chat (`Ask about ...`).
  2. **`Overview`:** Vitals strip (`Age`, `Height`, `Weight`, `BMI`), `PERSONAL` (incl. `Mobile app: Linked`), `CONTACT & ADDRESS`, `EMERGENCY & GUARDIAN`, `NOTES & TAGS`, `ADDITIONAL DETAILS`, `Pause history`.
  3. **`Attendance`**
  4. **`Orders`**
  5. **`Payments`**
  6. **`Subscriptions`**
  7. **`Session Plans`**
  8. **`Facilities`**
  9. **`Trainings`**

### 5.4 Member Pause (Freeze) — `Pause member items` Dialog

- **Purpose:** Temporarily freeze selected entitlements within policy (`1–90` days per `/member-settings`).
- **Live dialog fields:**
  - `Start date`
  - `Number of days to pause` (`1–90` per `/member-settings`; displays calculated `Maximum reactivation date`)
  - `Reason *`
  - `Notes`
  - Item-level checkboxes (partial pause enabled: e.g., `member_s`, `subscrip`)
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `pauseMemberItems` freezes selected subscriptions, sessions, facility bookings (`itemKey: facilityBooking:{id}`), and legacy facility reservations up to `maxPauseDays`; `reactivatePausedMemberItems` resumes them, extending end dates by actual paused days.

### 5.5 Derived Member Status *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Reflect real access without manual status juggling.
- **Description:** `deriveMemberEntitlementState` computes status from active/paused subscriptions, member-sessions, and facility bookings; `recomputeMemberEntitlement` writes the patch and the pause projection. When `accessRequiresMembership` is off (default), active member-sessions or facility bookings alone grant `active` (legacy). When on, session-only or facility-booking-only members stay `inactive` unless an active entitlement snapshot has `accessPolicy === 'during_service'`.
- **Preconditions:** Member not deleted.
- **Postconditions:** `status` and `subscriptionId` updated only when changed.

### 5.6 Member-App Linking

- **Live visibility:** Directory shows `Mobile app linked` icon; `Overview` shows `Mobile app: Linked`; `/member-settings` provides the join QR URL (`https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`).
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `linkMemberProfile` verifies the caller's phone matches the member's phone and consent is given, then sets `member.uid` and updates `appusers/{uid}`.

### 5.7 Inactivity Nudges *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Re-engage lapsed active members.
- **Description:** Daily job pushes a nudge to active members whose `lastVisitedAt` is older than 7 days (and who joined > 7 days ago).

### 5.8 Soft Delete *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Remove a member while keeping history.
- **Live entry point:** `Delete member` in directory row `more` menu *(no Suspend or Soft-Delete button in Member Detail header/footer)*.
- **Backend mechanics:** `softDeleteMember` marks the member deleted with audit fields; physical delete reserved for super admin.

### 5.9 Bulk Import *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Onboard many members at once via `importMembersService`.

---

## 6. Business Workflows

### 6.1 Create Member (primary)

1. Staff opens `/members`, clicks `Add Member`, fills `Create Member` form (`Name *`, `Phone *`, optional photo, join date, email, tags, demographics, address, guardian/emergency, notes, additional custom details).
2. On submit, Rules check `members:create`, branch match, and member-count < `maxMembers` *(legacy code reference — not directly observable in browser UI)*.
3. Member created `status: inactive` (until an entitlement is added) *(legacy code reference — not directly observable in browser UI)*. *(Bug `SD-566`: 9-digit phone values currently pass validation.)*

### 6.2 Entitlement Change → Status Recompute (primary) *(legacy code reference — not directly observable in browser UI)*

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

1. Staff opens Member Detail → footer `Pause` → `Pause member items` dialog.
2. Selects `Start date`, `Number of days to pause` (`1–90`), `Reason *`, optional `Notes`, and checks target item(s) for partial or full pause (e.g., `member_s`, `subscrip`).
3. Server computes `maxEndDate = start + (maxPauseDays - 1)`, freezes items, writes pause record + projection *(legacy code reference — not directly observable in browser UI)*.
4. On `reactivatePausedMemberItems`, server computes `actualPausedDays` (capped at reactivation date and `maxPauseDays`) and extends entitlement end dates by that many days *(legacy code reference — not directly observable in browser UI)*.
5. Member status re-derived *(legacy code reference — not directly observable in browser UI)*.

### 6.4 Member-App Link (alternate) *(legacy code reference — not directly observable in browser UI)*

1. App user scans join QR (`/member-settings`) or calls `linkMemberProfile` with tenant/branch/member + consent.
2. Server verifies phone match (token `phone_number` or `appusers` phone, E.164-normalized).
3. Transactionally sets `member.uid` and updates `appusers/{uid}` memberships.

### 6.5 Exceptional Flows *(legacy code reference — not directly observable in browser UI)*

- **Member count at limit:** create denied by Rules.
- **Phone mismatch on link:** `permission-denied`.
- **Already linked to another account:** `failed-precondition`.
- **Client attempts to write derived/pause/archive fields:** Rules reject (those are server-owned).

### 6.6 State Diagram — Member Status *(legacy code reference — not directly observable in browser UI)*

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
| BR-1  | Member requires `name` and `phone` (helper says `"10-digit mobile number"`). Default `country: India`, default `status: inactive`. **Bug `SD-566`:** 9-digit phone values currently save in `Phone` and `Emergency Contact`.                                                                       | Live UI (`2026-12-30`); `members/model/schema.ts` *(legacy code reference)* |
| BR-2  | Member creation blocked when `tenant.memberCount >= maxMembers` (unless `-1`). Live tier limits: `Free` 50, `Basic` 500, `Growth` 2,000, `Max` unlimited.                                                                                                                                         | `firestore.rules` *(legacy code reference)*; `/pricing` live UI |
| BR-3  | Member status is derived from entitlements; staff cannot directly write derived status, pause projection, or archive fields.                                                                                                                                                                      | `firestore.rules`, `deriveMemberEntitlementState.ts` *(legacy code reference)* |
| BR-4  | `suspended` is preserved across recompute; suspension is a manual override.                                                                                                                                                                                                                       | `deriveMemberEntitlementState.ts` *(legacy code reference)* |
| BR-5  | Active subscriptions → `active`; if none but active member-sessions → session access rules (see BR-5a); if none but active facility bookings → same access rules from `facilityPlan.accessPolicy` snapshot (see BR-5a). No subscription pointer for session-only or facility-booking-only access. | `deriveMemberEntitlementState.ts` *(legacy code reference)* |
| BR-5a | When `accessRequiresMembership` is off (default), active sessions or facility bookings alone → `active`. When on, `active` only if any has `accessPolicy === 'during_service'`, else `inactive`.                                                                                                  | `deriveMemberEntitlementState.ts` *(legacy code reference)* |
| BR-6  | Only paused access remaining → `inactive`; any past entitlement but none now → `expired`; nothing ever → `inactive`.                                                                                                                                                                              | `deriveMemberEntitlementState.ts` *(legacy code reference)* |
| BR-7  | `subscriptionId` keeper is chosen via `pickKeeperSubscriptionId`; cleared when no keeper qualifies.                                                                                                                                                                                               | `deriveMemberEntitlementState.ts`, `entitlementPicker` *(legacy code reference)* |
| BR-8  | Pause `maxEndDate = start + (maxPauseDays - 1)` inclusive; live `/member-settings` configures `1–90` days; partial item-level pause enabled.                                                                                                                                                      | Live UI (`2026-12-30`); `pauseMath.ts` *(legacy code reference)* |
| BR-9  | Reactivation paused days = inclusive days from start to min(reactivationDate, maxEndDate), capped at `maxPauseDays`; entitlement end dates extended by that amount.                                                                                                                               | `pauseMath.ts` *(legacy code reference)* |
| BR-10 | Member-app linking requires consent and a phone match (E.164).                                                                                                                                                                                                                                    | `linkMemberProfile.ts` *(legacy code reference)* |
| BR-11 | A member already linked to another `uid` cannot be re-linked.                                                                                                                                                                                                                                     | `linkMemberProfile.ts` *(legacy code reference)* |
| BR-12 | Physical member delete is super-admin only; staff use `softDeleteMember`.                                                                                                                                                                                                                         | `firestore.rules`, `softDeleteMember.ts` *(legacy code reference)* |
| BR-13 | Inactivity nudge targets active members with `lastVisitedAt` older than 7 days and joined > 7 days ago.                                                                                                                                                                                           | `checkInactivity.ts` *(legacy code reference)* |
| BR-14 | A member may read their own member doc when `member.uid == auth.uid`.                                                                                                                                                                                                                             | `firestore.rules` *(legacy code reference)* |
| BR-15 | Pause operations are idempotent via `idempotencyKey`.                                                                                                                                                                                                                                             | `memberPauseCallables.ts` *(legacy code reference)* |
| BR-16 | AI churn risk thresholds displayed on `Insights` tab: `High 70+`, `Medium 40–69`.                                                                                                                                                                                                                 | Live UI verified (`2026-12-30`) |

---

## 8. Validation Rules

### Live UI (`Create Member` & `Pause member items`, `2026-12-30`)

| Field | Rule / Options |
| --- | --- |
| `Name *` | Required |
| `Phone *` | Required; `+91 (India)`, helper `"10-digit mobile number"`. **Bug `SD-566`:** allows saving 9-digit numbers (observed `+91984745415` on `Diya Roy`). |
| `Join Date` | Default today |
| `Email` | Optional |
| `Tags` | Optional (`e.g. vip, corporate, student`) |
| `Gender` | `Male` / `Female` / `Other` |
| `Height` | Unit options: `Centimeters` / `Feet and inches` |
| `Weight` | `5–400 kg` |
| `Country` | `India` / `Other` *(NO GST or PIN/postal code field in live UI)* |
| `Emergency Contact` | **Bug `SD-566`:** allows saving 9-digit numbers |
| `Additional details` | Dynamic custom fields defined in `/member-settings` (e.g., `New question` Date field) |
| `Number of days to pause` | `1–90` per `/member-settings` |
| Pause `Reason *` | Required |

### Client-side (Zod) *(legacy code reference — not directly observable in browser UI)*

| Field       | Rule                                                              | Source         |
| ----------- | ----------------------------------------------------------------- | -------------- |
| `name`      | required                                                          | `MemberSchema` |
| `phone`     | min 10 chars *(bypassed/bugged on 9-digit with dial code — `SD-566`)* | `MemberSchema` |
| `email`     | valid email or empty                                              | `MemberSchema` |
| `gender`    | enum Male/Female/Other (empty→undefined)                          | `MemberSchema` |
| `country`   | enum India/Other (default India)                                  | `MemberSchema` |
| `status`    | enum active/inactive/suspended/expired/deleted (default inactive) | `MemberSchema` |
| `joinDate`  | required ISO date                                                 | `MemberSchema` |
| `stateCode` | max 2 chars *(no corresponding input in live UI)*                 | `MemberSchema` |

(Schema is `.passthrough()` — extra denormalized fields allowed.)

### Server-side *(legacy code reference — not directly observable in browser UI)*

| Flow                | Rule                                                | Source                       |
| ------------------- | --------------------------------------------------- | ---------------------------- |
| `pauseMemberItems`  | valid item refs; `maxPauseDays ≥ 1`; policy enabled | `pauseMath.ts`, pause guards |
| `linkMemberProfile` | tenant+member required; consent true; phone match   | `linkMemberProfile.ts`       |
| `softDeleteMember`  | tenant/branch/member required                       | `softDeleteMember.ts`        |

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- Read: own `uid` or `members:read` + branch match.
- Create: `members:create` + branch + under member limit.
- Update: `members:update` + branch, **excluding** derived-status / pause-projection / archive field changes; or member self-link (`canLinkOwnMemberUid`).
- Delete: super admin only.

---

## 9. Permission Matrix

| Operation                                | Member (self)  | Staff `members:*`   | Owner (`Admin`) | Super Admin |
| ---------------------------------------- | -------------- | ------------------- | --------------- | ----------- |
| Read own member                          | ✅             | ✅                  | ✅              | ✅          |
| Read others                              | ❌             | ✅ (`members:read`) | ✅              | ✅          |
| Create member                            | ❌             | ✅ (≤ limit)        | ✅              | ✅          |
| Update member (non-derived)              | self-link only | ✅                  | ✅              | ✅          |
| Change derived status / pause projection | ❌             | ❌ (server only)    | ❌              | via server  |
| Soft delete                              | ❌             | ✅ (callable)       | ✅ (`Delete member` in row `more` menu) | ✅ |
| Physical delete                          | ❌             | ❌                  | ❌              | ✅          |
| Pause/reactivate                         | ❌             | ✅ (callable)       | ✅ (`Pause` in detail footer) | ✅ |

---

## 10. State Model

- **Member status:** inactive ↔ active, active → expired, → inactive (paused-only), manual → suspended *(no Suspend UI visible)*, → deleted (soft).
- **Pause state (`pauseState`) *(legacy code reference — not directly observable in browser UI)*:** `none` → `partially_paused` (some items paused) / `paused_inactive` (access frozen) → back to `none` on reactivation.
- **Link state:** unlinked → linked (`uid` set; surfaced as `Mobile app linked` icon / `Mobile app: Linked`).
- **Status authority:** entitlement-derived for active/inactive/expired; manual for suspended/deleted *(legacy code reference — not directly observable in browser UI)*.

---

## 11. Data Model

*(All Firestore paths and schemas below are legacy code reference — not directly observable in browser UI.)*

### `tenants/{t}/branches/{b}/members/{memberId}`

Identity (`name`, `phone`, `email`, `pin` — *no PIN field in live form*), demographics (`dateOfBirth`, `gender`), location (`address`, `city`, `state`, `country`, `gstin` — *no GST field in live form*, `stateCode`), `status`, `joinDate`, `emergencyContact`, system (`uid`, `subscriptionId`, `photoURL`, `lastVisitedAt`), soft-delete audit (`deletedAt`, `deletedBy`, `deleteReason`, `deleteSource`), pause projection (`pauseState`, `activePauseIds[]`, `pauseMaxEndDate`), `tenantId`, `createdAt`, `updatedAt`. (`members/model/schema.ts`)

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

*(All calculations below are legacy code reference — not directly observable in browser UI, except AI risk thresholds observed live.)*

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

### 12.5 AI Churn Risk Bands (live UI)

Observed on Member Detail `Insights` tab: additive risk factors scored into `High 70+` and `Medium 40–69` (example observed: `Medium 53`).

---

## 13. Side Effects

*(All backend triggers and scheduled jobs below are legacy code reference — not directly observable in browser UI.)*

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

**Upstream:** Tenant Management (branch scope, `maxMembers` limit), Authentication (claims, member self-read), Member Settings (`/member-settings`: pause limits `1–90` days, join QR, custom fields builder), `createResource` *(legacy code reference)*.

**Downstream / lateral:**

- **Subscriptions / Plans / Member-sessions:** entitlements that drive member status (`06`, `05`).
- **Payments / Sales / Invoices:** reference `memberId`.
- **Attendance:** updates `lastVisitedAt`, gated by member status.
- **Facilities (`19`):** facility bookings and legacy reservations participating in pause and (for bookings with `during_service`) access derivation.
- **Community (`/members/community`):** `Posts`, `Community Members`.
- **Notifications:** inactivity nudges, push to `member.uid`.
- **Member-app (appusers):** linked identity.

---

## 15. Failure Conditions

| Scenario                                   | Behavior                              | Source                                                  |
| ------------------------------------------ | ------------------------------------- | ------------------------------------------------------- |
| Member limit reached                       | Create denied                         | `firestore.rules` *(legacy code reference)*             |
| Client writes derived/pause/archive fields | Update denied                         | `firestore.rules` *(legacy code reference)*             |
| Phone mismatch on link                     | `permission-denied`                   | `linkMemberProfile.ts` *(legacy code reference)*        |
| Member already linked                      | `failed-precondition`                 | `linkMemberProfile.ts` *(legacy code reference)*        |
| Member not found on link/recompute         | `not-found` / no-op                   | `linkMemberProfile.ts`, `recomputeMemberEntitlement.ts` *(legacy code reference)* |
| Pause beyond policy (`> 90` days live)     | Rejected by pause guards              | pause guards *(legacy code reference)*; `/member-settings` live |
| Physical delete by staff                   | Denied (use soft-delete)              | `firestore.rules` *(legacy code reference)*             |
| Recompute partial failure                  | Logged; member unchanged when no diff | `recomputeMemberEntitlement.ts` *(legacy code reference)* |

---

## 16. Edge Cases

- **Active member-sessions but no subscription:** member is `active` with a cleared `subscriptionId` when `accessRequiresMembership` is off (legacy). When flag on and no session has `accessPolicy === 'during_service'`, member is `inactive` despite active sessions; biometric/attendance follow `member.status` *(legacy code reference — not directly observable in browser UI)*.
- **Active facility bookings only:** same access rules as session-only (flag off → `active`; flag on → `active` only when `facilityPlan.accessPolicy === 'during_service'`) *(legacy code reference — not directly observable in browser UI)*.
- **Suspended member with active subs:** stays `suspended` but keeps a keeper pointer *(legacy code reference — not directly observable in browser UI)*.
- **Paused sessions ignored when active subs exist:** paused-access only counts sessions if there are no active subscriptions *(legacy code reference — not directly observable in browser UI)*.
- **Idempotent re-link:** re-calling `linkMemberProfile` for the same uid returns `ALREADY_LINKED` and refreshes app-user membership *(legacy code reference — not directly observable in browser UI)*.
- **Join-date guard on inactivity:** brand-new members (joined within 7 days) are skipped *(legacy code reference — not directly observable in browser UI)*.
- **Schema passthrough:** denormalized/legacy fields persist without breaking validation *(legacy code reference — not directly observable in browser UI)*.
- **Facility entitlements in pause:** facility bookings and legacy reservations participate in pause; only facility bookings with `during_service` can grant gym access when access separation is on; legacy reservations alone do not grant access *(legacy code reference — not directly observable in browser UI)*.

---

## 17. External Integrations

| Integration                          | Purpose                                     | Source                                           |
| ------------------------------------ | ------------------------------------------- | ------------------------------------------------ |
| Firebase Cloud Messaging             | Inactivity nudges to members.               | `checkInactivity.ts`, `sendBulkNotifications.ts` *(legacy code reference)* |
| Firebase Cloud Functions (scheduler) | Status recompute, pause checks, inactivity. | `functions/src/*` *(legacy code reference)*      |
| WhatsApp / Telephony                 | `WhatsApp` (`Send on WhatsApp` for AI draft) and `Call` quick actions. | Live UI verified (`2026-12-30`) |
| Member consumer app (`appusers`)     | Profile linking, join QR (`https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`). | Live UI; `linkMemberProfile.ts` *(legacy code reference)* |
| Firestore                            | Member storage, entitlement queries.        | `createResource`, repository *(legacy code reference)* |

---

## 18. Known Functional Limitations & Bugs

| Item                           | Status                                       | Evidence                                                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **9-digit phone accepted (`SD-566`)** | **Confirmed bug**                     | Member creation allows saving a 9-digit phone number in `Phone` and `Emergency Contact` fields (observed `+91984745415` on `Diya Roy`), contradicting `"10-digit mobile number"` helper text.                                          |
| No GST / PIN field in UI       | **Missing vs legacy schema**                 | Live `Create Member` Address section has only `Address`, `Address 2`, `City`, `State`, `Country` (`India` / `Other`) — **no GST or PIN/postal code field** (legacy `MemberSchema` had `gstin`, `pin`, `stateCode`).                    |
| No `Assign Diet` or `Suspend` UI | **Not exposed in live UI**                 | Row `more` menu shows only `Edit`, `Assign Workout`, `Assign Yoga Session`, `Assign Cardio Session`, `Delete member`. Member Detail header/footer shows no Suspend or Soft-Delete button.                                             |
| Directory filter count discrepancy | **Observed in audit snapshot**           | `/members` displayed `All 94`, `Active 22`, `Inactive 48`, `Expired 15` (sum 85 vs 94).                                                                                                                                               |
| Manual status override         | **Limited to suspend/delete**                | Active/inactive/expired are derived; staff cannot set them directly (Rules block derived-status writes) *(legacy code reference)*.                                                                                                     |
| Member self-edit               | **Self-link only**                           | Member can set own `uid` via link; broader self-service edits not in CRM rules *(legacy code reference)*.                                                                                                                              |
| Member-count limit enforcement | **Depends on `memberCount` denormalization** | Rules compare against `tenant.memberCount`; accuracy relies on that field being maintained *(legacy code reference)*.                                                                                                                  |
| Hard delete                    | **Super admin only**                         | No staff-facing physical delete *(legacy code reference)*.                                                                                                                                                                             |
| Access separation flag         | **Opt-in (default off)**                     | `salesSettings.accessRequiresMembership` defaults `false`; recommend `scripts/debug/audit-session-only-access-members.ts` before enable *(legacy code reference)*.                                                                     |

---

## 19. Traceability

*(File paths below are legacy code reference — not directly observable in browser UI.)*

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
