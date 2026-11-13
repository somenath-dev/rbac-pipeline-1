# 04 — Leads Manual & Automation QA Checklist

This checklist translates the ScoreFit Leads business specification (`docs/business-specification/04-leads.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/leads`, `/leads/new`, `/leads/[id]`
- **Coverage**: Lead Capture, Pipeline Status Progression (`new`, `contacted`, `trial_booked`, `trial_completed`, `converted`, `lost`), Follow-up Task Scheduling, Staff Assignment, and One-Click Lead-to-Member Conversion.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify lead acquisition, lifecycle tracking, follow-up interactions, and member conversion.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-POS-01` | Create Valid Lead | Staff on `/leads`. | 1. Click "Add Lead".<br>2. Enter Name, 10-digit Phone, Lead Source (Walk-in, Social, Referral), and Notes.<br>3. Save Lead. | Lead is created with status `new` and appears in lead pipeline board and table. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-02` | Lead Pipeline Status Progression | Active lead exists. | 1. Open Lead details.<br>2. Update status from `new` -> `contacted` -> `trial_booked`.<br>3. Add interaction log. | Status transitions smoothly; timeline records timestamp and assigned staff member. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-03` | Lead-to-Member Conversion via POS | Lead with status `trial_completed` or `contacted`. | 1. Click "Convert to Member" on lead profile.<br>2. Select subscription plan in POS checkout.<br>3. Complete payment. | Member profile created with pre-filled lead data; Lead status automatically updates to `converted`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-04` | Follow-Up Reminder Scheduling | Active lead exists. | 1. Schedule a follow-up date/time with a task note.<br>2. Assign to sales staff. | Follow-up appears in Staff Dashboard reminders and daily agenda widget. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-05` | Bulk Lead Staff Assignment | Multiple unassigned leads exist. | 1. Select 5 leads in table view.<br>2. Click "Assign Staff" -> Select sales agent. | All selected leads are updated with the new assignee in bulk. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Prevent duplicate leads, validate contact info, and ensure required fields are enforced.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-NEG-01` | Duplicate Lead Phone Number | Lead exists with phone `9876543210`. | 1. Attempt to create new lead with phone `9876543210`. | System warns: `"A lead with this phone number already exists."` Offers option to view existing lead. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-02` | Missing Lead Name or Phone | Navigated to Add Lead modal. | 1. Leave Name and Phone blank.<br>2. Click "Save". | Submission is blocked; displays required field validation warnings. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-03` | Invalid Conversion on Incomplete Profile | Lead profile missing mandatory member fields. | 1. Click "Convert to Member" without providing gender/phone. | Form highlights missing mandatory member fields before allowing conversion. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-04` | Unauthorized Lead Deletion | Staff with `leads:read` only. | 1. Attempt to delete lead record via UI or API. | Delete action is hidden or returns HTTP `403 Forbidden`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify auto-expiration, concurrent conversion race conditions, and CSV import edge cases.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-EDGE-01` | Lead Auto-Archiving on Inactivity | Lead inactive for 90 days. | 1. Scheduled Cloud Function runs at midnight. | Lead status transitions to `lost` / `archived` automatically. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-02` | Concurrent Conversion by Two Staff Members | Two agents open same lead simultaneously. | 1. Agent 1 completes conversion.<br>2. Agent 2 attempts conversion immediately after. | Agent 2's request detects lead already converted; prevents duplicate member creation. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-03` | Bulk Lead CSV Import with Malformed Rows | CSV with mixed valid/invalid rows. | 1. Upload CSV where row 5 has 8-digit phone. | Valid rows are imported; row 5 is highlighted in download-able error summary CSV. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-04` | Rapid Double-Click on "Add Lead" | Navigated to Add Lead modal. | 1. Enter valid details.<br>2. Rapidly double-click submit. | Button debounces; only 1 lead document is generated. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Leads

1. **Page Object Models:** `LeadsPage.js` and `LeadDetailModal.js`.
2. **Lead Conversion Pipeline:** Automate the complete transition from `/leads` into `/pos` drawer and verify the resulting `memberId` linkage.
