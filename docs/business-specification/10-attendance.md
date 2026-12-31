# 10 — Attendance

> **Live UI Audit:** Audited `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). All backend/Firestore/Cloud Function/cron/schema details retained from prior source documentation are explicitly labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Records member and staff **punches** (check-in/check-out) into a per-branch attendance log, drives **retention analytics** (Snoozers, heatmaps, PT utilization), supports **self-service staff/user attendance** (`/me?view=attendance`), and integrates with biometric devices configured at `/devices` (`ZKTeco`, `eSSL`, `Hikvision`; `Turnstile Controller` and `Smart Scale` shown as `Coming soon`).

> **Member-session redemption** (PT/class packs) is a separate domain — fully documented in `20-training`. Legacy `/member-sessions` now redirects to `/sales/services`. It is summarized here only where it feeds attendance analytics (PT utilization). Treat `20` as authoritative for session lifecycle, redemption rules, and data model.

### Scope

- Live `/attendance` console: KPIs (`Total Punches`, `Unique Actors`), `Manual punch`, inline `Check-out` button on active `IN` rows, `View attendance history` drawer, and `Delete a punch` dialog.
- Live self-service view via account menu → `My attendance` (`/me?view=attendance`).
- Live biometric device management at `/devices` and `Fingerprint access after expiry` grace period (`0–30` days) at `/sales-access`.
- Punch logging: manual (CRM), biometric (ZKTeco / multi-vendor `/devices` config), and a `QR` source enum *(legacy code reference — not directly observable in browser UI)*.
- Staff time tracking (legacy `/tracking` now redirects to `/reports/staff/hours`).
- Retention reports (gated by `AttendanceReports` feature, Growth tier) *(legacy code reference — not directly observable in browser UI)*.
- Member-session redemption (separate collection; legacy `/member-sessions` redirects to `/sales/services`).

> **Implementation note:** Attendance is a **punch-log + analytics** subsystem, not an end-to-end class-scheduling/check-in flow. Several capabilities are stubbed, buggy, or external (see §18).

### Business Objectives

- Track gym visits and staff shifts.
- Surface at-risk (inactive) members for retention.
- Capture biometric device punches.

### Responsibilities

- Persist punch documents.
- Denormalize `members.lastVisitedAt`.
- Provide analytics over punches and member-sessions.

---

## 2. Business Concepts

| Concept            | Definition                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Punch**          | `.../attendance/{id}`: a single event — `actorType` (member/staff), `actorId`, `punchType` (CHECK_IN/CHECK_OUT), `source` (BIOMETRIC/QR/MANUAL), `punchedAt`. |
| **Actor**          | The member or staff being punched (`actorId` + denormalized `actorName`).                                                                                     |
| **Source**         | How the punch was captured.                                                                                                                                   |
| **Last visit**     | `members.lastVisitedAt`, denormalized from punches.                                                                                                           |
| **Snoozer**        | An inactive member (≥7 days since last check-in) flagged for retention.                                                                                       |
| **Member-session** | PT/class pack with a redeemable session count (separate domain; authoritative in `20-training`).                                                              |
| **Redemption**     | Consuming one session from a member-session pack (see `20-training`).                                                                                         |

---

## 3. Actors

| Actor | Responsibilities / Permissions |
| --- | --- |
| **Admin / Staff (`attendance:write` — legacy code reference)** | Live `Admin` role creates manual punches, uses inline `Check-out`, views history, and opens `Delete a punch` (currently failing — see §18 / `SD-94`). *(Legacy code reference — not directly observable in browser UI)*: `attendance:write` gating. |
| **Staff with `attendance:read`** | View attendance/reports *(legacy code reference — not directly observable in browser UI)*. |
| **Signed-in user (self-service)** | Account menu → `My attendance` (`/me?view=attendance`) shows personal monthly attendance KPIs, calendar, and daily punches. |
| **Linked member** | Read own attendance; create own (rule allows, but no in-repo writer) *(legacy code reference — not directly observable in browser UI)*. |
| **Biometric device (`/devices` — ZKTeco, eSSL, Hikvision)** | Live `/devices` supports `Records as`: `Check-in`, `Check-out`, `Check-in-out`. *(Legacy code reference)*: `zktecoListener` posts biometric `CHECK_IN` punches via HTTP. |
| **Cron (`checkInactivity`)** | Inactivity nudges from `lastVisitedAt` *(legacy code reference — not directly observable in browser UI)*. |
| **Cron (`checkExpiredMemberSessions`)** | Member-session lifecycle *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin** | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point | Type | Trigger / Live Observation |
| --- | --- | --- |
| `/attendance` | Live Route | KPIs `Total Punches` (`8`), `Unique Actors` (`6`); CTA `Manual punch`; filters Actor type (`All`, `Members`, `Staff`), Period (`Today`, `This month`, `All time`), specific date filter. Columns: checkbox, `NAME` (with `No PIN` indicator), `TYPE`, `IN`, `OUT`, `TOTAL`, `STATUS` (`IN` + inline `Check-out` button on active rows), `DAILY TIMELINE`, `ACTIONS` (`View attendance history`, `Delete a punch`). |
| `/reports/staff/hours` *(legacy `/tracking` redirects here)* | Live Route | `Staff attendance & hours` report modal with `Download CSV`. |
| `/sales/services` *(legacy `/member-sessions` redirects here)* | Live Route | Services / member-sessions view inside unified `Sales` workspace. |
| `/me?view=attendance` | Live Route | Account menu → `My attendance`: monthly KPIs (`Attendance`, `Late check-ins`, `Short days`, `Avg per day`, `Absent`, `No check-out`), shift alert banner, calendar grid, chips (`ALL`, `LATE`, `SHORT`, `ABSENT`, `LEAVE`), daily punch list. |
| `/devices` | Live Route | Biometric device setup: vendors `ZKTeco`, `eSSL`, `Hikvision` (+ `Coming soon`: `Turnstile Controller`, `Smart Scale`); `Add a device` supports `Records as`: `Check-in`, `Check-out`, `Check-in-out`. |
| `/sales-access` | Live Route | Adds `Fingerprint access after expiry` grace period (`0–30` days). |
| `/p/demogym/checkin`, `/p/demogym/main/checkin` | Broken / Missing Routes | Return **404 Not Found**. Actual live QR Join URL (from `/member-settings`): `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. |
| `/reports/attendance*` | Legacy Route ref | *(Legacy code reference — not directly observable in browser UI)* Retention suite (Growth tier). |
| `zktecoListener` | HTTP function | Biometric ATTLOG → attendance *(legacy code reference — not directly observable in browser UI)*. |
| `verifyQrScan` | Callable | QR scan → member link / lead (not attendance) *(legacy code reference — not directly observable in browser UI)*. |
| `checkInactivity` | Cron `0 2 * * *` IST | Inactivity push *(legacy code reference — not directly observable in browser UI)*. |
| `checkExpiredMemberSessions` | Cron `00:45` IST | Activate/expire sessions *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Manual punch & inline Check-out (CRM — live UI `2026-12-30`)

- **Purpose:** Record a missed visit or close an active check-in by hand.
- **`Manual punch` dialog (`"Add a missed visit."`):** Fields: `WHO` (`Member` default | `Staff`), `Select person`, `When` (date+time input), `Notes` (optional). **Still NO `CHECK_IN` / `CHECK_OUT` selector.**
- **Inline `Check-out`:** On `/attendance`, active rows (`STATUS` = `IN`) display an inline **`Check-out`** button directly in the `STATUS` column. `Out · Manual entry` punches appear in `View attendance history`.
- **Legacy note:** *(Legacy code reference — not directly observable in browser UI)* `AttendancePage` previously hardcoded `source: 'MANUAL'`, `punchType: 'CHECK_IN'` and updated `members.lastVisitedAt`.

### 5.2 Attendance history drawer & Delete a punch (live UI `2026-12-30`)

- **`View attendance history` drawer:** KPIs (`Total visits`, `This month`, `Last visit`), month calendar, `All visits` grouped by day with daily duration (`Still in` or e.g. `10h 23m`) and individual `In` / `Out · Manual entry` punches with `Punch actions`.
- **`Delete a punch` dialog:** Radio list of punches + required `Reason` multiline (`Kept with the record, e.g. "Wrong member picked".`).
  - **Live Bug #1 (Pass A):** All 3 radio rows on `Staff EDEP` were labeled `12:51 PM Check-in Manual`, even though `View attendance history` showed them as `In`, `Out`, `In`.
  - **Live Bug #2 (User report, Jira `SD-94` comment):** Clicking `Delete punch` on a manual member check-in displayed an `internal` error toast and failed to delete the record on `scorefit-dev.web.app/attendance`.

### 5.3 Biometric punch & access grace period (`/devices`, `/sales-access`)

- **Live `/devices` UI (`2026-12-30`):** Vendors `ZKTeco`, `eSSL`, `Hikvision` (+ `Coming soon`: `Turnstile Controller`, `Smart Scale`). `Add a device` supports `Records as`: `Check-in`, `Check-out`, `Check-in-out`.
- **Live `/sales-access` UI (`2026-12-30`):** `Fingerprint access after expiry` grace period (`0–30` days).
- **Description:** *(Legacy code reference — not directly observable in browser UI)* HTTP listener (`zktecoListener`) parses ATTLOG, maps device PIN to member/staff, writes `source: 'BIOMETRIC'`, `punchType: 'CHECK_IN'`, updates `lastVisitedAt`.

### 5.4 Staff time tracking & self-service

- **Live `/reports/staff/hours` (legacy `/tracking` redirects here):** `Staff attendance & hours` report modal with `Download CSV`.
- **Live `My attendance` (`/me?view=attendance`, via account menu):** Monthly KPIs (`Attendance`, `Late check-ins`, `Short days`, `Avg per day`, `Absent`, `No check-out`), shift alert banner, calendar grid, filter chips (`ALL`, `LATE`, `SHORT`, `ABSENT`, `LEAVE`), daily punch list.
- **Description:** *(Legacy code reference — not directly observable in browser UI)* `TrackingPage` pairs sequential CHECK_IN/CHECK_OUT for `actorType: 'staff'`.

### 5.5 Retention analytics *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Identify at-risk members.
- **Description:** Snoozer list (≥7/14/21-day risk bands), floor-density heatmap, PT utilization (from member-sessions), AI insights (partly placeholder).
- **Preconditions:** `AttendanceReports` feature (Growth tier).

### 5.6 Member-session redemption *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Consume a PT/class pack session.
- **Description:** Client transaction increments `redeemedSessions`, sets `completed` when exhausted, writes a redemption receipt. No attendance record created. *(Legacy `/member-sessions` route redirects to `/sales/services`.)*
- **Preconditions:** Session `active`; member active; sessions remaining.

### 5.7 Inactivity nudge *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Re-engagement.
- **Description:** Daily cron pushes `MEMBER_INACTIVITY` to active members with `lastVisitedAt` > 7 days (and joined > 7 days ago).

---

## 6. Business Workflows

> *(Backend workflows below are legacy code reference — not directly observable in browser UI. On live `/attendance`, `Check-out` is triggered inline on active `IN` rows, and the live QR Join URL from `/member-settings` is `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main` while `/p/demogym/checkin` and `/p/demogym/main/checkin` return 404.)*

### 6.1 Manual punch (primary)

1. Staff opens `AttendancePage`, selects member/staff, confirms.
2. Punch written (`MANUAL`, `CHECK_IN`); member `lastVisitedAt` updated best-effort.

### 6.2 Biometric (alternate)

1. Device posts ATTLOG to `zktecoListener`.
2. Listener maps PIN, batches punch writes (`BIOMETRIC`, `CHECK_IN`), updates `lastVisitedAt`.

### 6.3 QR scan (alternate — identity, not attendance)

1. Member app scans `fitzo://join?tenantId=…&branchId=…`.
2. `verifyQrScan` returns `MEMBER_READY` / `MEMBER_LINKED` / `LEAD_CREATED` / `PHONE_REQUIRED` / `TENANT_INVALID` / `BRANCH_INVALID`.
3. No `/attendance` write occurs in this repo.

### 6.4 Session redemption (parallel)

1. Staff opens `RedeemSessionDialog`, confirms.
2. Transaction validates active status, increments `redeemedSessions`, sets `completed` if full.

### 6.5 Exceptional flows

- **Inactive member redemption:** blocked (`canRedeemMemberSession` requires active member).
- **Manual punch without member link:** punch created but `lastVisitedAt` update may be skipped.

### 6.6 State (display) — Punch grouping

```
no punches today : ABSENT
odd punch count  : CHECKED_IN
even punch count : CHECKED_OUT  (UI parity, derived — not stored)
```

---

## 7. Business Rules

> *(Source-file rules below are legacy code reference — not directly observable in browser UI. Note: BR-2 is partially superseded in live UI where active `IN` rows offer an inline `Check-out` button producing `Out · Manual entry` punches and `/devices` supports `Records as`: `Check-in`, `Check-out`, `Check-in-out`.)*

| #     | Rule                                                                                       | Source                                           |
| ----- | ------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| BR-1  | Punch requires `actorType`, `actorId`, `actorName`, `punchedAt`, `punchType`, `source`.    | `attendance/model/schema.ts`                     |
| BR-2  | Biometric and manual punches are always `CHECK_IN`.                                        | `zkteco.ts:227`, `AttendancePage.tsx:243`        |
| BR-3  | Manual member punch updates `members.lastVisitedAt`.                                       | `AttendancePage.tsx:409-420`                     |
| BR-4  | Biometric punch updates `lastVisitedAt`.                                                   | `zkteco.ts:240-246`                              |
| BR-5  | Inactivity threshold = 7 days on `lastVisitedAt`; skip if joined < 7 days ago or no `uid`. | `checkInactivity.ts:47-73`                       |
| BR-6  | Snoozer risk bands: ≥7 low, ≥14 medium, ≥21 high days.                                     | `SnoozerList.tsx:94-97`                          |
| BR-7  | Attendance does not change `member.status` (only `lastVisitedAt`).                         | `AttendancePage.tsx`, `zkteco.ts`                |
| BR-8  | Member-session redemption requires active session + active member + remaining sessions.    | `redemptionService.ts`, `canRedeemMemberSession` |
| BR-9  | Session status: `expired` if endDate<today, `upcoming` if start>today, else `active`.      | `memberSessionStatus.ts:11-19`                   |
| BR-10 | Reports gated by `AttendanceReports` (Growth tier).                                        | `AttendanceReportPage.tsx:69-76`                 |

---

## 8. Validation Rules

> *(Schema, server checks, and Firestore rules below are legacy code reference — not directly observable in browser UI. In live `Delete a punch`, the `Reason` multiline field is required.)*

### Client

- `AttendanceSchema`: `actorType` enum, `actorId`/`actorName` strings, `punchType` enum, `source` enum; `.passthrough()`.
- `MemberSessionSchema`: `memberId`, `sessionPlanId`, `totalSessions`, `redeemedSessions`, `status` enum, dates.
- Redemption: status/active checks in transaction.

### Server

- ZKTeco: PIN→actor mapping; ignores unmapped.
- `verifyQrScan`: tenant/branch validity, phone presence.
- `checkExpiredMemberSessions`: date-based activation/expiry.

### Firestore Rules

| Resource                   | Read                                                              | Write                                                                           |
| -------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| attendance (~577-602)      | superAdmin / actor self / linked member / staff `attendance:read` | member self-create (`canMemberCreateOwnAttendance`) or staff `attendance:write` |
| member-sessions (~703-774) | staff perm / linked member                                        | staff `member-sessions:*`                                                       |
| redemptions (nested)       | linked member / staff                                             | staff perm                                                                      |

> **Schema/rule mismatch:** member self-create rule requires `memberId` on the payload, but `AttendanceSchema` uses `actorId` (no `memberId`).

---

## 9. Permission Matrix

> *(Permission matrix reflects legacy code reference — not directly observable in browser UI; only `Admin` role was audited live.)*

| Operation       | Staff                  | Member                            | Device      | Super Admin |
| --------------- | ---------------------- | --------------------------------- | ----------- | ----------- |
| View attendance | ✅ `attendance:read`   | ✅ own                            | —           | ✅          |
| Manual punch    | ✅ `attendance:write`  | ✅ self (rule; no in-repo writer) | —           | ✅          |
| Biometric punch | —                      | —                                 | ✅ (server) | ✅          |
| View reports    | ✅ (Growth)            | ❌                                | —           | ✅          |
| Redeem session  | ✅ `member-sessions:*` | ❌                                | —           | ✅          |

---

## 10. State Model

> *(Legacy code reference — not directly observable in browser UI. On live `/attendance`, active rows show `STATUS` = `IN` with an inline `Check-out` button, and `View attendance history` shows `In` / `Out · Manual entry` punches and `Still in` or duration e.g. `10h 23m`.)*

- **Punch:** immutable event; UI-derived `CHECKED_IN`/`CHECKED_OUT` parity (not stored).
- **Member-session:** `upcoming → active → completed`; `expired`; `cancelled`; `suspended`; `paused`.
  - `upcoming → active` (cron when start≤today).
  - `active → completed` (full redemption).
  - `active → expired` (cron, endDate<today with sessions remaining).

---

## 11. Data Model

> *(Schema and relationship details below are legacy code reference — not directly observable in browser UI.)*

### `.../attendance/{id}`

`actorType` (member/staff), `actorId`, `actorName`, `pin?`, `punchedAt`, `punchType` (CHECK_IN/CHECK_OUT), `source` (BIOMETRIC/QR/MANUAL), `deviceSn?`, `createdAt?`, `createdBy?`, `notes?`. Branch is in the path. No `memberId`/`sessionId`/`trainerId` fields.

### `.../member-sessions/{id}` (+ `/redemptions/{id}`)

`memberId`, `sessionPlanId`, `assignedTrainerId`, `totalSessions`, `redeemedSessions`, `lastRedeemedAt`, `startDate`, `endDate`, `status`. Redemption receipts in subcollection.

### Relationships

- `actorId` → member or staff doc.
- `members.lastVisitedAt` ← denormalized from punches.
- Member-session → member, session-plan, trainer, sale order (`06`/`07`).

### Derived / calculated

- Snoozer "days missing", risk band, floor density, habit score (not persisted).
- Member-session status from dates.

---

## 12. Business Calculations

> *(Formulas below are legacy code reference — not directly observable in browser UI.)*

| Metric         | Logic                                                        | Source                            |
| -------------- | ------------------------------------------------------------ | --------------------------------- |
| Last visit     | latest punch / device write                                  | `lastVisitedAt`                   |
| Days missing   | `now - max(punchedAt by actor)`, fallback join date          | `SnoozerList.tsx:76-78`           |
| Risk band      | ≥7/14/21 days                                                | `SnoozerList.tsx:94-97`           |
| Inactivity     | `lastVisitedAt` > 7 days                                     | `checkInactivity.ts`              |
| Floor density  | count CHECK_IN by weekday × hour (6AM–10PM)                  | `FloorDensityHeatmap.tsx`         |
| Habit score    | `(recentLogs/30)*100*1.5`, min 10 (heuristic, not persisted) | `AIInsightsDashboard.tsx:100-102` |
| PT utilization | `redeemedSessions/totalSessions`                             | `PTUtilization.tsx`               |

---

## 13. Side Effects

> *(Backend side effects below are legacy code reference — not directly observable in browser UI.)*

| Operation              | Side effects                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Manual/biometric punch | `members.lastVisitedAt` updated.                                                               |
| QR scan                | Member link or lead creation + staff notification (`verifyQrScan`).                            |
| Inactivity cron        | `MEMBER_INACTIVITY` push.                                                                      |
| Session redemption     | `redeemedSessions`++, possible `completed`, receipt doc.                                       |
| Session cron           | Activate/expire member-sessions; entitlement projection (`onMemberSessionEntitlementWritten`). |

---

## 14. Dependencies

**Upstream:** Members (`03`, `lastVisitedAt`, status), Staff (`13`, actor), Session-plans (`05`), Sales (`07`, creates member-sessions), Tenant settings (QR/deep link).

**Downstream:**

- **Members (`03`):** last-visit display, retention.
- **Reports (`15`):** retention suite.
- **Notifications (`17`):** inactivity push.
- **Member-sessions/Subscriptions (`06`):** entitlement projection.

---

## 15. Failure Conditions

| Scenario                                  | Behavior                           |
| ----------------------------------------- | ---------------------------------- |
| Unmapped device PIN                       | Punch skipped.                     |
| Manual punch missing perm                 | Rule denies.                       |
| QR with invalid tenant/branch             | `TENANT_INVALID`/`BRANCH_INVALID`. |
| QR without phone                          | `PHONE_REQUIRED`.                  |
| Redeem expired/upcoming/completed session | Transaction rejects.               |
| Redeem for inactive member                | Blocked.                           |

---

## 16. Edge Cases

- **CHECK_OUT:** Live UI supports inline `Check-out` on active `IN` rows (producing `Out · Manual entry` in history) and `/devices` supports `Records as`: `Check-in`, `Check-out`, `Check-in-out`. *(Legacy code reference — not directly observable in browser UI)*: prior code had no production writer creating `CHECK_OUT`, using UI parity over `CHECK_IN`s.
- **Delete a punch (`internal` error — Jira `SD-94`):** Clicking `Delete punch` on a manual member check-in returns an `internal` error toast and fails to delete the record (user report on `scorefit-dev.web.app/attendance`).
- **`source: 'QR'`:** *(legacy code reference)* only produced by a seed script, not production.
- **Inactivity divergence:** cron uses `lastVisitedAt`; Snoozer report computes from raw punches — may differ if denorm fails.
- **AI Insights** shows hardcoded placeholder names/anomalies.
- **SnoozerList plan name** hardcoded `'Active Plan'`.

---

## 17. External Integrations

> *(Integrations below are legacy code reference — not directly observable in browser UI. Live `/devices` lists `ZKTeco`, `eSSL`, `Hikvision` plus `Coming soon`: `Turnstile Controller`, `Smart Scale`. Live QR Join URL from `/member-settings` is `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`.)*

| Integration                                      | Purpose                               |
| ------------------------------------------------ | ------------------------------------- |
| ZKTeco biometric devices (HTTP `zktecoListener`) | Punch capture.                        |
| Fitzo member app (`fitzo://join` deep link)      | QR join/check-in entry.               |
| FCM                                              | Inactivity nudges.                    |
| Cloud Scheduler                                  | Inactivity + session lifecycle crons. |

---

## 18. Known Functional Limitations

| Item | Status | Evidence |
| --- | --- | --- |
| `Delete a punch` radio labels mismatch | **Live UI bug (`2026-12-30`, Pass A)** | All 3 radio rows on `Staff EDEP` were labeled `12:51 PM Check-in Manual`, even though `View attendance history` showed them as `In`, `Out`, `In`. |
| `Delete a punch` fails with `internal` error (**Jira `SD-94`**) | **Live bug (user report, `SD-94` comment)** | Clicking `Delete punch` on a manual member check-in displayed an `internal` error toast and failed to delete the record on `scorefit-dev.web.app/attendance`. |
| `Manual punch` direction selector | **Missing in live UI (`2026-12-30`)** | Dialog has `WHO`, `Select person`, `When`, `Notes` only — still NO `CHECK_IN` / `CHECK_OUT` selector (`Check-out` is only the inline row button on active `IN` rows). |
| Legacy `/p/demogym/checkin` & `/p/demogym/main/checkin` | **404 Not Found (`2026-12-30`)** | Return 404; live QR Join URL from `/member-settings` is `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. |
| Legacy `/tracking` & `/member-sessions` | **Redirect (`2026-12-30`)** | `/tracking` → `/reports/staff/hours`; `/member-sessions` → `/sales/services`. |
| `Turnstile Controller` / `Smart Scale` devices | **Coming soon (`2026-12-30`)** | Shown under `/devices` alongside `ZKTeco`, `eSSL`, `Hikvision`. |
| QR attendance write | **Not implemented *(in repo, legacy code reference)*** | `verifyQrScan` does identity/lead only; only seed creates QR punches. |
| Member app check-in | **External *(legacy code reference)*** | Implemented in Fitzo app, not this repo. |
| Legacy `CHECK_OUT` writer status | **Partially superseded (`2026-12-30`)** | Live UI now provides inline `Check-out` (`Out · Manual entry`) and `/devices` `Records as`: `Check-out` / `Check-in-out`; prior code had no production writer *(legacy code reference)*. |
| Class/session scheduling | **Not implemented *(legacy code reference)*** | Session plans are catalog; no session instances/`sessionId`. |
| Attendance → member status | **Not wired *(legacy code reference)*** | Only `lastVisitedAt`. |
| `ATTENDANCE_CHECKIN`/`ATTENDANCE_MILESTONE` notifications | **Defined, unused *(legacy code reference)*** | `notificationTypes.ts:31-33`. |
| AI anomaly detection / Vision API | **Placeholder UI *(legacy code reference)*** | `AIInsightsDashboard.tsx:285-307`. |
| Streaks | **Not implemented *(legacy code reference)*** | No `streak` in `src/`. |
| Attendance ↔ session redemption link | **None *(legacy code reference)*** | Orthogonal systems. |

---

## 19. Traceability

> *(Source file paths below are legacy code reference — not directly observable in browser UI.)*

| Behavior        | Implementation                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema          | `src/features/attendance/model/schema.ts`                                                                                                         |
| Service         | `src/features/attendance/attendanceService.ts`                                                                                                    |
| CRM UI          | `src/features/attendance/components/{AttendancePage,PublicCheckinPage}.tsx`                                                                       |
| Staff tracking  | `src/features/tracking/components/TrackingPage.tsx`, `utils/timeLogger.ts`                                                                        |
| Reports         | `src/features/reports/components/AttendanceReportPage.tsx`, `components/attendance/*`                                                             |
| Biometric       | `functions/src/zkteco.ts`                                                                                                                         |
| QR scan         | `functions/src/verifyQrScan.ts`                                                                                                                   |
| Inactivity cron | `functions/src/checkInactivity.ts`                                                                                                                |
| Member-sessions | `src/features/member-sessions/**`, `functions/src/memberSessions/memberSessionStatus.ts`, `checkExpiredMemberSessions.ts`, `redemptionService.ts` |
| Rules           | `firestore.rules` (attendance 577-602, member-sessions 703-774)                                                                                   |
