# 10 — Attendance

## 1. Module Overview

### Purpose

Records member and staff **punches** (check-in/check-out) into a per-branch attendance log, drives **retention analytics** (Snoozers, heatmaps, PT utilization), and integrates with **ZKTeco biometric** devices.

> **Member-session redemption** (PT/class packs) is a separate domain — fully documented in `20-training`. It is summarized here only where it feeds attendance analytics (PT utilization). Treat `20` as authoritative for session lifecycle, redemption rules, and data model.

### Scope

- Punch logging: manual (CRM), biometric (ZKTeco), and a `QR` source enum.
- Staff time tracking (shift in/out pairing).
- Retention reports (gated by `AttendanceReports` feature, Growth tier).
- Member-session redemption (separate collection).

> **Implementation note:** Attendance is a **punch-log + analytics** subsystem, not an end-to-end class-scheduling/check-in flow. Several capabilities are stubbed or external (see §18).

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

| Actor                                   | Responsibilities / Permissions                                        |
| --------------------------------------- | --------------------------------------------------------------------- |
| **Staff with `attendance:write`**       | Create manual punches; view attendance.                               |
| **Staff with `attendance:read`**        | View attendance/reports.                                              |
| **Linked member**                       | Read own attendance; create own (rule allows, but no in-repo writer). |
| **ZKTeco device**                       | Post biometric `CHECK_IN` punches via HTTP listener.                  |
| **Cron (`checkInactivity`)**            | Inactivity nudges from `lastVisitedAt`.                               |
| **Cron (`checkExpiredMemberSessions`)** | Member-session lifecycle.                                             |
| **Super Admin**                         | Full access.                                                          |

---

## 4. Entry Points

| Entry point                                  | Type                 | Trigger                                        |
| -------------------------------------------- | -------------------- | ---------------------------------------------- |
| `/attendance` (`AttendancePage`)             | Route                | Punch list, manual punch dialog, calendar.     |
| `/tracking` (`TrackingPage`)                 | Route                | Staff shift in/out from same collection.       |
| `/p/:tenantId/checkin` (`PublicCheckinPage`) | Public route         | Deep-links to `fitzo://join` app.              |
| `/reports/attendance*`                       | Route                | Retention suite (Growth tier).                 |
| `/member-sessions`, `/member-sessions/:id`   | Routes               | Session pack list/detail/redeem.               |
| `zktecoListener`                             | HTTP function        | Biometric ATTLOG → attendance.                 |
| `verifyQrScan`                               | Callable             | QR scan → member link / lead (not attendance). |
| `checkInactivity`                            | Cron `0 2 * * *` IST | Inactivity push.                               |
| `checkExpiredMemberSessions`                 | Cron 00:45 IST       | Activate/expire sessions.                      |

---

## 5. Features

### 5.1 Manual punch (CRM)

- **Purpose:** Record a visit by hand.
- **Description:** `AttendancePage` dialog creates `source: 'MANUAL'`, `punchType: 'CHECK_IN'` (hardcoded); updates `members.lastVisitedAt` for members.
- **Preconditions:** `attendance:write`.
- **Postconditions:** Punch persisted; member last-visit denormalized.

### 5.2 Biometric punch (ZKTeco)

- **Purpose:** Capture device check-ins.
- **Description:** HTTP listener parses ATTLOG, maps device PIN to member/staff, writes `source: 'BIOMETRIC'`, `punchType: 'CHECK_IN'`, updates `lastVisitedAt`.
- **Preconditions:** Device configured; PIN mapped.
- **Postconditions:** Punch persisted (merge).

### 5.3 Staff time tracking

- **Purpose:** Shift hours.
- **Description:** `TrackingPage` pairs sequential CHECK_IN/CHECK_OUT for `actorType: 'staff'`.

### 5.4 Retention analytics

- **Purpose:** Identify at-risk members.
- **Description:** Snoozer list (≥7/14/21-day risk bands), floor-density heatmap, PT utilization (from member-sessions), AI insights (partly placeholder).
- **Preconditions:** `AttendanceReports` feature (Growth tier).

### 5.5 Member-session redemption

- **Purpose:** Consume a PT/class pack session.
- **Description:** Client transaction increments `redeemedSessions`, sets `completed` when exhausted, writes a redemption receipt. No attendance record created.
- **Preconditions:** Session `active`; member active; sessions remaining.

### 5.6 Inactivity nudge

- **Purpose:** Re-engagement.
- **Description:** Daily cron pushes `MEMBER_INACTIVITY` to active members with `lastVisitedAt` > 7 days (and joined > 7 days ago).

---

## 6. Business Workflows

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

| Operation       | Staff                  | Member                            | Device      | Super Admin |
| --------------- | ---------------------- | --------------------------------- | ----------- | ----------- |
| View attendance | ✅ `attendance:read`   | ✅ own                            | —           | ✅          |
| Manual punch    | ✅ `attendance:write`  | ✅ self (rule; no in-repo writer) | —           | ✅          |
| Biometric punch | —                      | —                                 | ✅ (server) | ✅          |
| View reports    | ✅ (Growth)            | ❌                                | —           | ✅          |
| Redeem session  | ✅ `member-sessions:*` | ❌                                | —           | ✅          |

---

## 10. State Model

- **Punch:** immutable event; UI-derived `CHECKED_IN`/`CHECKED_OUT` parity (not stored).
- **Member-session:** `upcoming → active → completed`; `expired`; `cancelled`; `suspended`; `paused`.
  - `upcoming → active` (cron when start≤today).
  - `active → completed` (full redemption).
  - `active → expired` (cron, endDate<today with sessions remaining).

---

## 11. Data Model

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

- **CHECK_OUT** supported in schema but no production writer creates it; in/out is UI parity over CHECK_INs.
- **`source: 'QR'`** only produced by a seed script, not production.
- **Inactivity divergence:** cron uses `lastVisitedAt`; Snoozer report computes from raw punches — may differ if denorm fails.
- **AI Insights** shows hardcoded placeholder names/anomalies.
- **SnoozerList plan name** hardcoded `'Active Plan'`.

---

## 17. External Integrations

| Integration                                      | Purpose                               |
| ------------------------------------------------ | ------------------------------------- |
| ZKTeco biometric devices (HTTP `zktecoListener`) | Punch capture.                        |
| Fitzo member app (`fitzo://join` deep link)      | QR join/check-in entry.               |
| FCM                                              | Inactivity nudges.                    |
| Cloud Scheduler                                  | Inactivity + session lifecycle crons. |

---

## 18. Known Functional Limitations

| Item                                                      | Status                        | Evidence                                                              |
| --------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------- |
| QR attendance write                                       | **Not implemented** (in repo) | `verifyQrScan` does identity/lead only; only seed creates QR punches. |
| Member app check-in                                       | **External**                  | Implemented in Fitzo app, not this repo.                              |
| CHECK_OUT punches                                         | **Not produced**              | Manual + biometric always CHECK_IN.                                   |
| Class/session scheduling                                  | **Not implemented**           | Session plans are catalog; no session instances/`sessionId`.          |
| Attendance → member status                                | **Not wired**                 | Only `lastVisitedAt`.                                                 |
| `ATTENDANCE_CHECKIN`/`ATTENDANCE_MILESTONE` notifications | **Defined, unused**           | `notificationTypes.ts:31-33`.                                         |
| AI anomaly detection / Vision API                         | **Placeholder UI**            | `AIInsightsDashboard.tsx:285-307`.                                    |
| Streaks                                                   | **Not implemented**           | No `streak` in `src/`.                                                |
| Attendance ↔ session redemption link                      | **None**                      | Orthogonal systems.                                                   |

---

## 19. Traceability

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
