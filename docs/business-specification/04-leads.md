# 04 — Leads

> **Live UI Audit:** Verified on `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, cron, Security Rules, and source-file references below are retained as *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

The Leads module manages **prospective members** through a sales pipeline: capture (manual, website embed form, or member-app QR), qualification, join-request triage (`Member requests`), follow-up tracking, and conversion into a member record.

### Scope

- Top-level workspace radio views: **`Leads`** (`/leads`), **`Member requests`** (`/leads/member-requests`), and **`Lead setup`** (`/lead-settings`).
- Lead CRUD scoped to a branch, with inline `Priority` and `STAGE` controls on `/leads`.
- Pipeline stages (`New`, `Contacted`, `Follow-up`, `Trial`, `Won`, `Lost`), priority (`Hot`, `Warm`, `Cold`), 19 acquisition sources, 10 interests, and 5 preferred times.
- Lead Detail (`/leads/:id` + drawer) with **3 tabs**: `Overview`, `Activity Timeline`, `Follow-ups`.
- `Mark Lead as Lost` (9 loss reasons) and `Convert Lead to Member` (`Join Date`, `Convert & Go →`).
- Configurable public **`Website form`** and **`Member app (QR)`** forms under `/lead-settings` (`Lead setup`), including drafts, publishing, versioning, custom fields, embed script, share links, and `/public-profile` warning banner.
- Follow-up reminder scheduled job and `verifyQrScan` *(legacy code reference — not directly observable in browser UI)*.

### Business Objectives

- Track and prioritize prospects so staff follow up on time.
- Convert qualified leads into members with continuity of contact data.
- Capture inbound inquiries from public website forms, Google Business, social links, and gym QR scans.

### Responsibilities

- Persist lead records, join requests, public lead forms, and follow-up activity.
- Compute urgency ordering and conversion metrics *(legacy code reference — not directly observable in browser UI)*.
- Notify staff of due/overdue follow-ups *(legacy code reference — not directly observable in browser UI)*.
- Create a member on conversion and link app identity where present *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept             | Definition                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Lead**            | A prospective member (`tenants/{t}/branches/{b}/leads/{id}`).                                                                                                                  |
| **Member request**  | An entry on `/leads/member-requests` representing an existing member who submitted a join form (columns add `EXISTING MEMBER`).                                                |
| **Lead setup**      | Builder at `/lead-settings` governing two independent forms: **`Website form`** (embed/public URL) and **`Member app (QR)`** (toggleable QR join form).                        |
| **Stage**           | Pipeline position: `New`, `Contacted`, `Follow-up`, `Trial`, `Won`, `Lost`. On create (`New Lead`), only 5 options appear (`Won` excluded).                                    |
| **Priority**        | `Hot`, `Warm` (default), `Cold` — urgency weighting, editable inline on `/leads`.                                                                                              |
| **Source**          | Acquisition channel (**19 live options** in `New Lead`, default `Walk-in`, incl. `Member App QR` and `Public Form`).                                                          |
| **Follow-up**       | An activity record under `leads/{id}/followups/{id}` (call, whatsapp, note, stage_change, etc.) plus a scheduled `nextFollowUpDate` *(legacy code reference — not directly observable in browser UI)*. |
| **Urgency score**   | Computed sort key from overdue days + priority + upcoming follow-up window (not persisted) *(legacy code reference — not directly observable in browser UI)*.                 |
| **Conversion**      | Turning a lead into a `members` record via `Convert Lead to Member` (`Join Date`, `Convert & Go →`); lead marked `won` and archived *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                                       | Responsibilities / Permissions                                                                                                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Staff with `leads:read`**                 | View leads, member requests, and follow-ups *(legacy code reference — not directly observable in browser UI)*.                                                       |
| **Staff with `leads:create/update/delete`** | Create/edit/convert/mark-lost/log follow-ups (any `leads:write` holder can mutate any field — no field-level rules) *(legacy code reference — not directly observable in browser UI)*. |
| **Owner (`Admin`)**                         | Observed on `Demogym`: manages `/leads`, `/leads/member-requests`, and `/lead-settings`.                                                                             |
| **Assigned staff**                          | Receives follow-up-due notifications for their assigned leads *(legacy code reference — not directly observable in browser UI)*.                                     |
| **Member-app user / Public visitor**        | Submits `Website form` (`https://scorefit-website-dev.web.app/f/...`) or scans gym QR (`Member app (QR)`).                                                           |
| **Super Admin**                             | Full access; bypasses tenant/branch gates *(legacy code reference — not directly observable in browser UI)*.                                                         |
| **Scheduler**                               | Daily follow-up reminder job *(legacy code reference — not directly observable in browser UI)*.                                                                      |

---

## 4. Entry Points

| Entry point                       | Type                        | Trigger / Live UI Behavior                                                                                                                               |
| --------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/leads`                          | Route (live UI)             | `Leads` radio view: stage filters, inline `Priority` & `STAGE`, `New Lead`, `WhatsApp`, `Call`, `more`, drawer.                                          |
| `/leads/member-requests`          | Route (live UI)             | `Member requests` radio view: existing members who sent a join form (columns add `EXISTING MEMBER`).                                                     |
| `/lead-settings`                  | Route (live UI)             | `Lead setup` radio view: **`Website form`** and **`Member app (QR)`** form builder, versioning, share links, embed HTML/JS, live preview.             |
| `/leads/:id`                      | Route (live UI)             | Lead Detail (also drawer on `/leads`): 3 tabs (`Overview`, `Activity Timeline`, `Follow-ups`) and footer actions.                                        |
| `/follow-ups`                     | Route (live UI: **404**)    | Returns **404 Not Found** in live UI (legacy standalone dummy feature).                                                                                  |
| `leadsApi`                        | Client service              | CRUD via `createResource` *(legacy code reference — not directly observable in browser UI)*.                                                             |
| `convertLeadService`              | Client service              | Atomic lead → member conversion *(legacy code reference — not directly observable in browser UI)*.                                                       |
| `checkLeadFollowUps`              | Scheduled (04:00 IST daily) | Follow-up reminders *(legacy code reference — not directly observable in browser UI)*.                                                                   |
| `onLeadConvertedNotifyMember`     | Firestore trigger           | Welcome push + app-user gym linkage on `won` *(legacy code reference — not directly observable in browser UI)*.                                          |
| `verifyQrScan`                    | Cloud Function              | Member-app QR creates `member_app_qr` leads *(legacy code reference — not directly observable in browser UI)*.                                           |

---

## 5. Features

### 5.1 Leads Directory (`/leads`) & Workspace Switcher

- **Top view radios:** **`Leads`** (`/leads`) | **`Member requests`** (`/leads/member-requests`) | **`Lead setup`** (`/lead-settings`).
- **Stage filters (live audit snapshot):** `All 20`, `Overdue`, `New 13`, `Contacted 6`, `Follow-up 1`, `Trial`, `Won 7`, `Lost`.
- **Table columns:** `LEAD` (name, phone, inline `Priority` menu), `STAGE` (inline dropdown), `SOURCE`, `NEXT FOLLOW-UP`, `ASSIGNED TO`, `ACTIONS` (`WhatsApp`, `Call`, `more`).

### 5.2 Member Requests (`/leads/member-requests`)

- Shows **existing members** who submitted a join form.
- Table columns add **`EXISTING MEMBER`** alongside the lead/request columns.

### 5.3 Lead Capture & CRUD (`New Lead` / `Create Lead` Dialog)

- **Fields (live UI):**
  - `Tap to add photo`
  - `Name *`
  - `Phone *` (`+91`)
  - `Email`
  - `Gender`
  - `Age`
  - `Source *` (default `Walk-in`, **19 options**): `Website`, `Facebook`, `Instagram`, `Google Ads`, `Google My Business`, `WhatsApp`, `JustDial`, `Sulekha`, `Walk-in`, `Phone Call`, `Referral`, `Event`, `Flyer`, `Fitternity`, `Cult.fit Pass`, `ClassPass`, `Other`, `Member App QR`, `Public Form`
  - `Interested In` (default `Gym Membership`, **10 options**): `Gym Membership`, `Personal Training`, `Group Classes`, `Swimming`, `Martial Arts`, `Dance`, `Sports`, `Spa & Wellness`, `Nutrition`, `Other`
  - `Preferred Time` (default `Not Discussed`, **5 options**): `Morning (5 AM - 10 AM)`, `Afternoon (10 AM - 4 PM)`, `Evening (4 PM - 9 PM)`, `Flexible`, `Not Discussed`
  - `Next Follow-up Date`
  - `Assigned To (Staff)`
  - `Area / Neighborhood`
  - `City`
  - `Notes`
  - `Stage` (default `New`, **5 create options — `Won` excluded on create**): `New`, `Contacted`, `Follow-up`, `Trial`, `Lost`
  - `Priority`: `Hot`, `Warm` (default), `Cold`
- **No referral name/phone fields** appear in the form.
- **Edit Lead camera/photo bugs (`SD-573`, `SD-574`, `SD-575`):** `Existing Files` tab is empty, an unnecessary video recording button appears, and there is no adjust/crop control.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `leadsApi` CRUD; module gated by `LeadPipeline` (growth+ tier).

### 5.4 Lead Detail (`/leads/:id` + Drawer — 3 Tabs)

- **Tabs (live UI):**
  1. **`Overview` (default):** `Pipeline Progress` stepper (`New → Contacted → Follow-up → Trial → Won`), `Lead Details`.
  2. **`Activity Timeline`**
  3. **`Follow-ups`:** `Follow-up Schedule` + `Schedule Next` + `History`.
- **Footer actions:** `Call`, `WhatsApp`, `Edit`, `Mark Lost`, `Convert`, `Delete`.

### 5.5 Follow-up Logging, Scheduling & Reminders

- **Live UI:** `Follow-ups` tab (`Follow-up Schedule` + `Schedule Next` + `History`), plus `Call` / `WhatsApp` quick actions.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** Call/WhatsApp/note logging writes a `followups` subdoc, updates `lastContactedAt`, increments `followUpCount`, sets `nextFollowUpDate`. Calling/WhatsApp auto-advances `new → contacted`. Daily 04:00 IST `checkLeadFollowUps` notifies assigned staff (`LEAD_FOLLOWUP_DUE`) and branch users for unassigned overdue leads (`LEAD_FOLLOWUP_OVERDUE`).

### 5.6 Lead Conversion (`Convert Lead to Member` Dialog)

- **Live dialog fields:** `Join Date` (default today), `Convert & Go →`.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `convertLeadService` atomically creates a member (`status: inactive`), marks the lead `won` + `isArchived`, and logs a `converted` activity. `appUserId`/`uid` carried to member. No subscription/offer attached.

### 5.7 Mark Lost (`Mark Lead as Lost` Dialog)

- **Live dialog fields:**
  - `Reason for Loss *` (**9 options**): `Price Too High`, `Location Far`, `Joined Competitor`, `Not Interested`, `Timing Issue`, `No Response`, `Medical Reason`, `Relocation`, `Other`
  - `Additional Notes`
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `MarkLostDialog` sets `stage: lost`, `lostReason`, appended notes; logs stage change (not archived in legacy flow).

### 5.8 Lead Setup (`/lead-settings`) — Website & QR Forms

- **Radio tabs:** **`Website form`** | **`Member app (QR)`**.
- **Controls & status:** `Published and live`, `Save draft`, `Publish`, `More actions`, `Form version` combobox.
- **Content configuration:**
  - `Form text`
  - `Fields`: `PROFILE` fields + `YOUR FIELDS` custom questions, with **independent `Required` flags per form**.
- **Distribution (`Website form`):**
  - `Share`: `Direct link`, `Website`, `Google Business`, `Instagram`, `Facebook` (`https://scorefit-website-dev.web.app/f/...`).
  - `Connect your website`: HTML embed + `lead-form-v1.js`.
  - `Live preview` and link to `/public-profile`.
  - **Warning banner:** Warns when `/public-profile` still shows an older form version.
- **`Member app (QR)` specific toggle:**
  - `Require this form when someone scans the gym QR` (`Off: they send a join request without filling anything in.`).
- **Backend QR capture *(legacy code reference — not directly observable in browser UI)*:** `verifyQrScan` creates leads with `source: member_app_qr`, links `appUserId`/`uid`, and notifies staff (`LEAD_HOT_ASSIGNED`).

---

## 6. Business Workflows

### 6.1 Capture → Nurture → Convert (primary)

1. Lead created manually (`New Lead`), via `Website form` (`Public Form`), or via gym QR (`Member App QR`).
2. Staff calls/WhatsApps or adjusts inline `Priority` / `STAGE` on `/leads`; activity logged and follow-up scheduled in `Follow-ups` (`Schedule Next`).
3. Lead progresses through `New → Contacted → Follow-up → Trial` stepper.
4. On agreement, staff clicks `Convert` → `Convert Lead to Member` (`Join Date`, `Convert & Go →`) → member created `inactive`, lead `won` + archived *(legacy code reference)*; welcome push if app-linked.
5. Membership sale happens separately (Sales/Subscriptions).

### 6.2 Public Form & QR Join Request Flow (alternate)

1. Admin configures and publishes `Website form` and/or `Member app (QR)` in `/lead-settings` (`Save draft` → `Publish`).
2. Prospects submit the hosted/embedded form (`https://scorefit-website-dev.web.app/f/...` or `lead-form-v1.js`).
3. Existing members who submit a join form appear in **`Member requests`** (`/leads/member-requests`) with `EXISTING MEMBER` context.
4. When `Require this form when someone scans the gym QR` is Off, scanning sends a join request without filling anything in.

### 6.3 Reminder Flow (alternate) *(legacy code reference — not directly observable in browser UI)*

1. Daily 04:00 IST job scans leads with due `nextFollowUpDate`, excluding lost (and intended-but-buggy `converted`).
2. Assigned leads notify their staff; unassigned notify branch users.

### 6.4 State Diagram — Lead Stage

```
New -> Contacted -> Follow-up -> Trial -> Won (terminal, archived; excluded on create)
Contacted / Follow-up / Trial -> Lost
Lost -> New   (defined in legacy STAGE_TRANSITIONS, no UI)
```

Note *(legacy code reference — not directly observable in browser UI)*: `STAGE_TRANSITIONS` is defined but **not enforced**; inline `STAGE` dropdown and edit form permit jumping stages.

---

## 7. Business Rules

| #     | Rule                                                                                                                   | Source                                           |
| ----- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| BR-1  | Lead requires `Name *`, `Phone *`, and `Source *`; live defaults: `Stage = New`, `Priority = Warm`, `Source = Walk-in`, `Interested In = Gym Membership`, `Preferred Time = Not Discussed`. | Live UI (`2026-12-30`); `leads/model/schema.ts` *(legacy code reference)* |
| BR-2  | `Won` is **excluded** from the `Stage` selector when creating a new lead (5 create options: `New`, `Contacted`, `Follow-up`, `Trial`, `Lost`). | Live UI verified (`2026-12-30`) |
| BR-3  | Calling/WhatsApp/scheduling a follow-up auto-advances `new → contacted` and increments `followUpCount`.                | `CallLoggingDialog`, `LeadsPage`, `FollowUpList` *(legacy code reference)* |
| BR-4  | Conversion creates a member with `status: inactive`, copies contact fields and `uid`, marks lead `won` + `isArchived`. | `convertLeadService.ts` *(legacy code reference)* |
| BR-5  | Conversion attaches no subscription/plan/offer; membership is sold separately.                                         | `convertLeadService.ts` *(legacy code reference)* |
| BR-6  | Convert/Mark-Lost hidden when stage is `won` or `lost`.                                                                | `LeadQuickActions.tsx` *(legacy code reference)* |
| BR-7  | Follow-up reminders target leads with due `nextFollowUpDate`, excluding lost.                                          | `checkLeadFollowUps.ts` *(legacy code reference)* |
| BR-8  | Stage transition rules are advisory only (not enforced).                                                               | `constants.ts`, `LeadForm.tsx` *(legacy code reference)* |
| BR-9  | Urgency ordering = overdue weight + priority weight + upcoming-window bonus.                                           | `utils/urgency.ts` *(legacy code reference)* |
| BR-10 | Any `leads:write` holder can mutate any lead field (no field-level guard).                                             | `firestore.rules` *(legacy code reference)* |
| BR-11 | QR-scan leads use `source: member_app_qr` (UI label `Member App QR`) and carry app identity.                           | `verifyQrScan.ts` *(legacy code reference)*; live UI |
| BR-12 | `Website form` and `Member app (QR)` maintain independent `Required` field flags; QR form submission can be made optional via toggle. | `/lead-settings` live UI (`2026-12-30`) |

---

## 8. Validation Rules

### Live UI (`New Lead`, `Mark Lead as Lost`, `Convert Lead to Member`, `2026-12-30`)

| Field | Rule / Options |
| --- | --- |
| `Name *` | Required |
| `Phone *` | Required (`+91`) |
| `Source *` | Required; default `Walk-in`; 19 options: `Website`, `Facebook`, `Instagram`, `Google Ads`, `Google My Business`, `WhatsApp`, `JustDial`, `Sulekha`, `Walk-in`, `Phone Call`, `Referral`, `Event`, `Flyer`, `Fitternity`, `Cult.fit Pass`, `ClassPass`, `Other`, `Member App QR`, `Public Form` |
| `Interested In` | Default `Gym Membership`; 10 options: `Gym Membership`, `Personal Training`, `Group Classes`, `Swimming`, `Martial Arts`, `Dance`, `Sports`, `Spa & Wellness`, `Nutrition`, `Other` |
| `Preferred Time` | Default `Not Discussed`; 5 options: `Morning (5 AM - 10 AM)`, `Afternoon (10 AM - 4 PM)`, `Evening (4 PM - 9 PM)`, `Flexible`, `Not Discussed` |
| `Stage` (create) | Default `New`; 5 options: `New`, `Contacted`, `Follow-up`, `Trial`, `Lost` (`Won` excluded) |
| `Priority` | `Hot`, `Warm` (default), `Cold` |
| `Reason for Loss *` | Required in `Mark Lead as Lost`; 9 options: `Price Too High`, `Location Far`, `Joined Competitor`, `Not Interested`, `Timing Issue`, `No Response`, `Medical Reason`, `Relocation`, `Other` |
| `Join Date` | Default today in `Convert Lead to Member` |

### Client-side (Zod, `LeadSchema`) *(legacy code reference — not directly observable in browser UI)*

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

- Create validates via Zod; **update does not re-validate** (`createResource` update skips parse) *(legacy code reference — not directly observable in browser UI)*.
- Follow-up logs validate via `LeadFollowUpSchema` *(legacy code reference — not directly observable in browser UI)*.

### Server-side & Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- No Cloud Function lead-CRUD validation; `verifyQrScan` writes without Zod.
- Leads and `followups` subcollection: read = `leads:read`; write = `leads:write`; both require active tenant + branch. No field-level constraints.

---

## 9. Permission Matrix

| Operation               | Staff `leads:read` | Staff `leads:write` | Owner (`Admin`) | Super Admin |
| ----------------------- | ------------------ | ------------------- | --------------- | ----------- |
| View leads / member requests / follow-ups | ✅ | ✅ | ✅ | ✅ |
| Create/edit lead        | ❌                 | ✅                  | ✅              | ✅          |
| Configure `/lead-settings` forms | *(not tested)* | *(not tested)* | ✅ (live) | ✅ |
| Log follow-up           | ❌                 | ✅                  | ✅              | ✅          |
| Convert / mark lost     | ❌                 | ✅                  | ✅              | ✅          |
| Delete lead             | ❌                 | ✅ (`leads:delete`) | ✅              | ✅          |

Module gated by `AppFeature.LeadPipeline` (growth+ tier) *(legacy code reference — not directly observable in browser UI; `Demogym` is on `Growth Plan`)*.

---

## 10. State Model

- **Stage:** `New → Contacted → Follow-up → Trial → Won`; any of {`Contacted`, `Follow-up`, `Trial`} → `Lost`. `Won` archived (terminal, excluded on create); `Lost` not archived in legacy flow.
- **Priority:** `Hot` / `Warm` / `Cold` (affects urgency sort, not lifecycle).
- **Conversion flag *(legacy code reference)*:** `convertedMemberId` + `convertedAt` set on win.
- **Archive *(legacy code reference)*:** `isArchived` set on conversion (not on mark-lost).
- **Lead form version state (live UI):** Draft (`Save draft`) → `Published and live` (`Publish`), version selectable via `Form version` combobox; warning banner if `/public-profile` lags behind.

---

## 11. Data Model

*(All Firestore collections and transactions below are legacy code reference — not directly observable in browser UI.)*

### `tenants/{t}/branches/{b}/leads/{id}`

Contact (`name`, `phone`, `email`, `gender`, `age`), intelligence (`stage`, `priority`, `source`, `sourceDetail`), qualification (`interestedIn[]`, `preferredTime`), follow-up (`nextFollowUpDate`, `lastContactedAt`, `followUpCount`), assignment (`assignedTo`, `assignedToName`), conversion (`convertedMemberId`, `convertedAt`), loss (`lostReason`, `lostNotes`, `lostAt`), referral (`referredByMemberId`, `referredByName` — *no form fields in live UI*), location (`area`, `city`), `notes`, app (`appUserId`, `uid`), `isArchived`, timestamps. (`leads/model/schema.ts`)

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

*(All calculations below are legacy code reference — not directly observable in browser UI.)*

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

*(All backend triggers and jobs below are legacy code reference — not directly observable in browser UI.)*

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

**Upstream:** Tenant Management (branch scope, tier gate), Authentication (claims), `createResource` *(legacy code reference)*.

**Downstream / lateral:**

- **Members:** conversion target; QR linking; `Member requests` matches existing members.
- **Public Profile (`/public-profile`):** displays published lead form (banner warns when stale).
- **Notifications:** follow-up reminders, conversion welcome *(legacy code reference)*.
- **Member-app (`appusers`):** QR capture and identity linkage.
- **Marketing/Offers:** organizationally related but **no code coupling**; offers not applied at conversion *(legacy code reference)*.

---

## 15. Failure Conditions

| Scenario                         | Behavior                                                                 |
| -------------------------------- | ------------------------------------------------------------------------ |
| Convert from list page           | Stub alert in legacy code (`LeadsPage.tsx`); conversion works from detail drawer/page. |
| Convert/mark-lost on closed lead | Action hidden *(legacy code reference)*.                                 |
| Reminder for won/archived lead   | May still fire (stage filter uses `converted`, not `won`) *(legacy code reference)*. |
| Assigned-staff notification      | May miss FCM when staff doc id ≠ uid (`users/{staffId}` lookup) *(legacy code reference)*. |
| Unauthorized access              | Rules deny without `leads:read/write` *(legacy code reference)*.         |
| Opening `/follow-ups`            | Returns **404 Not Found** (live UI verified `2026-12-30`).               |
| `/public-profile` stale form     | Warning banner in `/lead-settings` when `/public-profile` still shows an older form. |

---

## 16. Edge Cases

- **`member_app_qr` label:** Legacy doc noted raw enum shown in some UI; live `New Lead` Source dropdown now shows formatted labels **`Member App QR`** and **`Public Form`**.
- **`followUpCount` race:** call dialog uses plain `+1` vs `increment(1)` elsewhere *(legacy code reference)*.
- **Referral fields:** present in legacy schema, **no referral name/phone fields** in live `New Lead` form.
- **`registrationFee`:** in legacy conversion dialog, unused; live `Convert Lead to Member` dialog shows only `Join Date` and `Convert & Go →`.
- **Mark-lost:** legacy code lacked `isArchived`/`lostAt`/`lost` activity type *(legacy code reference)*.
- **Reopen (`lost → new`):** defined in legacy `STAGE_TRANSITIONS`, no UI.
- **Update bypasses Zod:** partial writes not re-validated *(legacy code reference)*.
- **Directory filter counts (live snapshot):** `All 20`, `New 13`, `Contacted 6`, `Follow-up 1` alongside `Won 7` (closed/won shown separately from active total 20).

---

## 17. External Integrations

| Integration                    | Purpose                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| Firebase Cloud Messaging       | Follow-up reminders; conversion welcome; QR notifications *(legacy code reference)*.                |
| WhatsApp (`wa.me` deep link)   | Outbound contact (client-side link; auto-logged).                                                   |
| Telephony (`tel:` link)        | Click-to-call.                                                                                      |
| Public Lead Form & Embed JS    | Hosted form `https://scorefit-website-dev.web.app/f/...`, HTML embed + `lead-form-v1.js`, share links (`Direct link`, `Website`, `Google Business`, `Instagram`, `Facebook`). |
| Member-app QR (`verifyQrScan`) | Inbound lead capture / join request (`Member app (QR)` tab + toggle).                               |

---

## 18. Known Functional Limitations & Bugs

| Item                               | Status               | Evidence                                                                                                              |
| ---------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Edit Lead photo/camera modal (`SD-573`, `SD-574`, `SD-575`)** | **Confirmed bugs** | Earlier session bugs: `Existing Files` empty, unnecessary video recording button, no adjust/crop control.            |
| `/follow-ups` standalone route     | **404 Not Found**    | Returns 404 in live UI (`features.ts` `status: 'dummy'` *legacy code reference*).                                     |
| `/public-profile` form lag         | **Handled with warning** | `/lead-settings` renders a warning banner when `/public-profile` still shows an older form version.              |
| No referral fields in UI           | **Not exposed**      | Legacy schema has `referredByMemberId`/`referredByName`, but `New Lead` has no referral name/phone fields.            |
| List-page Convert                  | **Stubbed**          | `LeadsPage.tsx` alert only; detail page works *(legacy code reference)*.                                              |
| Stage transition enforcement       | **Not enforced**     | `STAGE_TRANSITIONS` advisory; form/inline dropdown allows jumping stages *(legacy code reference)*.                   |
| `LEAD_CONVERTED` notification      | **Unused**           | Conversion uses `MEMBER_WELCOME` *(legacy code reference)*.                                                           |
| Reminder stage filter              | **Bug**              | Excludes `converted` (not `won`) *(legacy code reference)*.                                                           |
| Offer/plan attach at conversion    | **Not implemented**  | Member created inactive *(legacy code reference)*.                                                                    |
| Server-side conversion enforcement | **Not implemented**  | Broad client `leads:write` *(legacy code reference)*.                                                                 |

---

## 19. Traceability

*(File paths below are legacy code reference — not directly observable in browser UI.)*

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
