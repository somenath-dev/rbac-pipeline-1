# 04 — Leads

## 1. Module Overview

### Purpose

The Leads module manages **prospective members** through a sales pipeline: capture, qualification, follow-up tracking, and conversion into a member record.

### Scope

- Lead CRUD scoped to a branch.
- Pipeline stages, priority, source attribution.
- Follow-up logging (calls, WhatsApp, notes) and scheduled follow-up reminders.
- Lead → member conversion.
- Member-app QR lead capture (`member_app_qr`).

### Business Objectives

- Track and prioritize prospects so staff follow up on time.
- Convert qualified leads into members with continuity of contact data.
- Surface overdue/hot leads for action.

### Responsibilities

- Persist lead records and follow-up activity.
- Compute urgency ordering and conversion metrics.
- Notify staff of due/overdue follow-ups.
- Create a member on conversion and link app identity where present.

---

## 2. Business Concepts

| Concept           | Definition                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Lead**          | A prospective member (`tenants/{t}/branches/{b}/leads/{id}`).                                                                        |
| **Stage**         | Pipeline position: `new`, `contacted`, `follow_up`, `trial`, `won`, `lost`.                                                          |
| **Priority**      | `hot`, `warm`, `cold` — urgency weighting.                                                                                           |
| **Source**        | Acquisition channel (digital, offline, aggregator, `member_app_qr`, etc.).                                                           |
| **Follow-up**     | An activity record under `leads/{id}/followups/{id}` (call, whatsapp, note, stage_change, etc.) plus a scheduled `nextFollowUpDate`. |
| **Urgency score** | Computed sort key from overdue days + priority + upcoming follow-up window (not persisted).                                          |
| **Conversion**    | Turning a `won` lead into a `members` record; lead archived.                                                                         |

---

## 3. Actors

| Actor                                       | Responsibilities / Permissions                                                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Staff with `leads:read`**                 | View leads and follow-ups.                                                                                           |
| **Staff with `leads:create/update/delete`** | Create/edit/convert/mark-lost/log follow-ups (any `leads:write` holder can mutate any field — no field-level rules). |
| **Assigned staff**                          | Receives follow-up-due notifications for their assigned leads.                                                       |
| **Member-app user**                         | Can generate a lead via QR scan (`member_app_qr`).                                                                   |
| **Super Admin**                             | Full access; bypasses tenant/branch gates.                                                                           |
| **Scheduler**                               | Daily follow-up reminder job.                                                                                        |

---

## 4. Entry Points

| Entry point                   | Type                        | Trigger                                                        |
| ----------------------------- | --------------------------- | -------------------------------------------------------------- |
| `/leads` (`LeadsPage`)        | Route                       | List/create/edit/delete, call/WhatsApp quick actions.          |
| `/leads/:id` (`LeadViewPage`) | Route                       | Detail drawer: convert, mark lost, edit, follow-ups, timeline. |
| `leadsApi`                    | Client service              | CRUD via `createResource`.                                     |
| `convertLeadService`          | Client service              | Atomic lead → member conversion.                               |
| `checkLeadFollowUps`          | Scheduled (04:00 IST daily) | Follow-up reminders.                                           |
| `onLeadConvertedNotifyMember` | Firestore trigger           | Welcome push + app-user gym linkage on `won`.                  |
| `verifyQrScan`                | Cloud Function              | Member-app QR creates `member_app_qr` leads.                   |

---

## 5. Features

### 5.1 Lead Capture & CRUD

- **Purpose:** Record and maintain prospects.
- **Description:** `LeadForm` + `leadsApi`; defaults `stage: new`, `priority: warm`, `source: walk_in`, `interestedIn: ['gym_membership']`.
- **Preconditions:** `leads:create/update`; active branch; module `LeadPipeline` (growth+ tier).
- **Postconditions:** Lead doc persisted; visible in pipeline.

### 5.2 Follow-up Logging & Scheduling

- **Purpose:** Track every touchpoint and schedule the next.
- **Description:** Call/WhatsApp/note logging writes a `followups` subdoc, updates `lastContactedAt`, increments `followUpCount`, sets `nextFollowUpDate`. Calling/WhatsApp auto-advances `new → contacted`.
- **Preconditions:** `leads:write`.
- **Postconditions:** Activity recorded; follow-up date set.

### 5.3 Follow-up Reminders

- **Purpose:** Prompt staff for due/overdue follow-ups.
- **Description:** Daily job notifies assigned staff (`LEAD_FOLLOWUP_DUE`) and all branch users for unassigned overdue leads (`LEAD_FOLLOWUP_OVERDUE`).
- **Preconditions:** Lead stage not in {`converted`,`lost`}; `nextFollowUpDate` ≤ today end.
- **Postconditions:** Push notifications sent.

### 5.4 Lead Conversion

- **Purpose:** Turn a won lead into a member.
- **Description:** `convertLeadService` atomically creates a member (`status: inactive`), marks the lead `won` + `isArchived`, and logs a `converted` activity. `appUserId`/`uid` carried to member.
- **Preconditions:** Stage not already `won`/`lost`; from detail page.
- **Postconditions:** Member created (no subscription/offer attached); lead archived.

### 5.5 Mark Lost

- **Purpose:** Close out non-converting leads with a reason.
- **Description:** `MarkLostDialog` sets `stage: lost`, `lostReason`, appended notes; logs stage change.
- **Preconditions:** Stage not `won`/`lost`.
- **Postconditions:** Lead marked lost (not archived in current flow).

### 5.6 QR Lead Capture

- **Purpose:** Capture prospects from member-app QR scans.
- **Description:** `verifyQrScan` creates leads with `source: member_app_qr`, links `appUserId`/`uid`, and notifies staff (`LEAD_HOT_ASSIGNED`).

---

## 6. Business Workflows

### 6.1 Capture → Nurture → Convert (primary)

1. Lead created (manual or QR).
2. Staff calls/WhatsApps → activity logged, stage auto `contacted`, follow-up scheduled.
3. Lead advances through `follow_up`/`trial` via edit form.
4. On agreement, Convert → member created `inactive`, lead `won` + archived; welcome push if app-linked.
5. Membership sale happens separately (Sales/Subscriptions).

### 6.2 Reminder Flow (alternate)

1. Daily 04:00 IST job scans leads with due `nextFollowUpDate`, excluding lost (and intended-but-buggy `converted`).
2. Assigned leads notify their staff; unassigned notify branch users.

### 6.3 Exceptional Flows

- **Convert from list page:** stubbed (alert only); conversion works only from detail page.
- **Mark lost:** does not archive; lead remains in active (non-archived) list.

### 6.4 State Diagram — Lead Stage

```
new -> contacted -> follow_up -> trial -> won (terminal, archived)
contacted/follow_up/trial -> lost
lost -> new   (defined in STAGE_TRANSITIONS, no UI)
```

Note: `STAGE_TRANSITIONS` is defined but **not enforced**; the edit form allows any stage.

---

## 7. Business Rules

| #     | Rule                                                                                                                   | Source                                           |
| ----- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| BR-1  | Lead requires `name` and `phone` (≥ 10 chars); defaults stage `new`, priority `warm`, source `walk_in`.                | `leads/model/schema.ts`                          |
| BR-2  | Calling/WhatsApp/scheduling a follow-up auto-advances `new → contacted` and increments `followUpCount`.                | `CallLoggingDialog`, `LeadsPage`, `FollowUpList` |
| BR-3  | Conversion creates a member with `status: inactive`, copies contact fields and `uid`, marks lead `won` + `isArchived`. | `convertLeadService.ts`                          |
| BR-4  | Conversion attaches no subscription/plan/offer; membership is sold separately.                                         | `convertLeadService.ts`                          |
| BR-5  | Convert/Mark-Lost hidden when stage is `won` or `lost`.                                                                | `LeadQuickActions.tsx`                           |
| BR-6  | Follow-up reminders target leads with due `nextFollowUpDate`, excluding lost.                                          | `checkLeadFollowUps.ts`                          |
| BR-7  | Stage transition rules are advisory only (not enforced).                                                               | `constants.ts`, `LeadForm.tsx`                   |
| BR-8  | Urgency ordering = overdue weight + priority weight + upcoming-window bonus.                                           | `utils/urgency.ts`                               |
| BR-9  | Any `leads:write` holder can mutate any lead field (no field-level guard).                                             | `firestore.rules`                                |
| BR-10 | QR-scan leads use `source: member_app_qr` and carry app identity.                                                      | `verifyQrScan.ts`                                |

---

## 8. Validation Rules

### Client-side (Zod, `LeadSchema`)

| Field                       | Rule                                |
| --------------------------- | ----------------------------------- |
| `name`                      | required (min 1)                    |
| `phone`                     | min 10                              |
| `email`                     | valid email or empty                |
| `gender`                    | Male/Female/Other (empty→undefined) |
| `age`                       | 10–100                              |
| `stage`/`priority`/`source` | enums with defaults                 |
| `interestedIn`              | default `['gym_membership']`        |
| `nextFollowUpDate`          | ISO/nullable                        |

- Create validates via Zod; **update does not re-validate** (`createResource` update skips parse).
- Follow-up logs validate via `LeadFollowUpSchema`.

### Server-side

No Cloud Function lead-CRUD validation; `verifyQrScan` writes without Zod.

### Firestore Rules

Leads and `followups` subcollection: read = `leads:read`; write = `leads:write`; both require active tenant + branch. No field-level constraints.

---

## 9. Permission Matrix

| Operation               | Staff `leads:read` | Staff `leads:write` | Super Admin |
| ----------------------- | ------------------ | ------------------- | ----------- |
| View leads / follow-ups | ✅                 | ✅                  | ✅          |
| Create/edit lead        | ❌                 | ✅                  | ✅          |
| Log follow-up           | ❌                 | ✅                  | ✅          |
| Convert / mark lost     | ❌                 | ✅                  | ✅          |
| Delete lead             | ❌                 | ✅ (`leads:delete`) | ✅          |

Module gated by `AppFeature.LeadPipeline` (growth+ tier).

---

## 10. State Model

- **Stage:** `new → contacted → follow_up → trial → won`; any of {contacted, follow_up, trial} → `lost`. `won` archived (terminal); `lost` not archived in current flow.
- **Priority:** hot/warm/cold (affects urgency sort, not lifecycle).
- **Conversion flag:** `convertedMemberId` + `convertedAt` set on win.
- **Archive:** `isArchived` set on conversion (not on mark-lost).

---

## 11. Data Model

### `tenants/{t}/branches/{b}/leads/{id}`

Contact (`name`, `phone`, `email`, `gender`, `age`), intelligence (`stage`, `priority`, `source`, `sourceDetail`), qualification (`interestedIn[]`, `preferredTime`), follow-up (`nextFollowUpDate`, `lastContactedAt`, `followUpCount`), assignment (`assignedTo`, `assignedToName`), conversion (`convertedMemberId`, `convertedAt`), loss (`lostReason`, `lostNotes`, `lostAt`), referral (`referredByMemberId`, `referredByName`), location (`area`, `city`), `notes`, app (`appUserId`, `uid`), `isArchived`, timestamps. (`leads/model/schema.ts`)

### `leads/{id}/followups/{id}`

`type`, `title`, `description`, `previousValue`, `newValue`, `callDuration`, `callOutcome`, `followUpDate`, `performedBy`, `performedByName`, timestamps. (`followupSchema.ts`)

### Relationships

- Conversion → `members/{newId}` with `convertedMemberId` back-reference.
- `appUserId`/`uid` → `appusers/{uid}` (member-app).

### Derived

- Urgency score (sort only); MTD conversions (`won` + `convertedAt` in month); overdue/today/stale flags.

### Transactions

Conversion is a Firestore batch: member create + lead update + follow-up doc. (`convertLeadService.ts`)

---

## 12. Business Calculations

### 12.1 Urgency score (`utils/urgency.ts`)

`overdue: 10000 + daysOverdue*100` + priority(hot 3000/warm 2000/cold 1000) + upcoming-within-14-days bonus (≤500).

### 12.2 Overdue/today/stale

- Overdue: `nextFollowUpDate < todayStart` (excluding won/lost/archived).
- Today: `nextFollowUpDate == today`.
- Stale: no contact in 7+ days.

### 12.3 MTD conversions

Count leads `stage == won` with `convertedAt` in current month. (`LeadsPage.tsx`)

---

## 13. Side Effects

| Operation              | Side effects                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| Create lead (CRM)      | Doc + timestamps.                                                                                |
| Create lead (QR)       | Doc + staff push (`LEAD_HOT_ASSIGNED`) + app-user push.                                          |
| Call/WhatsApp/schedule | `followups` subdoc + lead field updates (`lastContactedAt`, `followUpCount`, maybe stage).       |
| Stage change (edit)    | `stage_change` follow-up logged.                                                                 |
| Convert                | Member created; lead won+archived; `converted` follow-up; trigger links app user + welcome push. |
| Scheduled job          | Follow-up-due/overdue notifications.                                                             |

---

## 14. Dependencies

**Upstream:** Tenant Management (branch scope, tier gate), Authentication (claims), `createResource`.

**Downstream / lateral:**

- **Members:** conversion target; QR linking.
- **Notifications:** follow-up reminders, conversion welcome.
- **Member-app (`appusers`):** QR capture and identity linkage.
- **Marketing/Offers:** organizationally related but **no code coupling**; offers not applied at conversion.

---

## 15. Failure Conditions

| Scenario                         | Behavior                                                         |
| -------------------------------- | ---------------------------------------------------------------- |
| Convert from list page           | Stub alert (no conversion).                                      |
| Convert/mark-lost on closed lead | Action hidden.                                                   |
| Reminder for won/archived lead   | May still fire (stage filter uses `converted`, not `won`).       |
| Assigned-staff notification      | May miss FCM when staff doc id ≠ uid (`users/{staffId}` lookup). |
| Unauthorized access              | Rules deny without `leads:read/write`.                           |

---

## 16. Edge Cases

- **`member_app_qr` source missing from labels** → raw enum shown in some UI.
- **`followUpCount` race:** call dialog uses plain `+1` vs `increment(1)` elsewhere.
- **Referral fields** in schema but no form capture.
- **`registrationFee`** in conversion dialog is unused.
- **Mark-lost** lacks `isArchived`/`lostAt`/`lost` activity type.
- **Reopen (`lost → new`)** defined but no UI.
- **Update bypasses Zod** — partial writes not re-validated.

---

## 17. External Integrations

| Integration                    | Purpose                                                    |
| ------------------------------ | ---------------------------------------------------------- |
| Firebase Cloud Messaging       | Follow-up reminders; conversion welcome; QR notifications. |
| WhatsApp (`wa.me` deep link)   | Outbound contact (client-side link; auto-logged).          |
| Telephony (`tel:` link)        | Click-to-call.                                             |
| Member-app QR (`verifyQrScan`) | Inbound lead capture.                                      |

---

## 18. Known Functional Limitations

| Item                               | Status               | Evidence                                             |
| ---------------------------------- | -------------------- | ---------------------------------------------------- |
| List-page Convert                  | **Stubbed**          | `LeadsPage.tsx` alert only; detail page works.       |
| Stage transition enforcement       | **Not enforced**     | `STAGE_TRANSITIONS` advisory; form allows any stage. |
| `/follow-ups` standalone feature   | **Dummy / no route** | `features.ts` `status: 'dummy'`.                     |
| `LEAD_CONVERTED` notification      | **Unused**           | Conversion uses `MEMBER_WELCOME`.                    |
| Reminder stage filter              | **Bug**              | Excludes `converted` (not `won`).                    |
| Offer/plan attach at conversion    | **Not implemented**  | Member created inactive.                             |
| Server-side conversion enforcement | **Not implemented**  | Broad client `leads:write`.                          |

---

## 19. Traceability

| Behavior                  | Implementation                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------- |
| Lead schema               | `src/features/leads/model/schema.ts`                                                   |
| Follow-up schema          | `src/features/leads/model/followupSchema.ts`                                           |
| Lead service              | `src/features/leads/leadsService.ts`                                                   |
| Stages/labels/transitions | `src/features/leads/constants.ts`                                                      |
| Urgency scoring           | `src/features/leads/utils/urgency.ts`                                                  |
| Conversion                | `src/features/leads/services/convertLeadService.ts`                                    |
| Follow-up logging         | `src/features/leads/services/followupLoggerService.ts`                                 |
| Pages                     | `src/features/leads/components/{LeadsPage,LeadViewPage,LeadForm,ConversionDialog}.tsx` |
| Reminder job              | `functions/src/checkLeadFollowUps.ts`                                                  |
| Conversion trigger        | `functions/src/triggers/leadTriggers.ts`                                               |
| QR capture                | `functions/src/verifyQrScan.ts`                                                        |
| Access rules              | `firestore.rules` (leads ~693–700)                                                     |
