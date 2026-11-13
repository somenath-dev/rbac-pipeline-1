# 20 — Training Manual & Automation QA Checklist

This checklist translates the ScoreFit Personal Training & Workout Management specification (`docs/business-specification/20-training.md`) and the test suites from `tests/staff/my-flow/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/training`, `/training/sessions`, `/training/plans`, `/training/clients`
- **Coverage**: Trainer-Client Allocation, PT Session Scheduling, Session Consumption & Attendance Deductions, Workout Routine Templates, Diet Charts, and Trainer Inactive Guards.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify PT client assignment, session logging, session quota deduction, and workout planning.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-POS-01` | Assign Trainer to Client with PT Package | Member purchased 10-Session PT plan. | 1. Navigate to `/training/clients`.<br>2. Click "Assign Trainer" -> Select active trainer.<br>3. Save assignment. | Trainer is assigned; client appears in Trainer's active client roster. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-02` | Schedule & Log Completed PT Session | Active client with 10 sessions. | 1. Schedule session for today at 7:00 AM.<br>2. Trainer marks session "Completed" with workout notes. | Session count decrements to 9 remaining; session timestamped in client history. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-03` | Create Workout Routine Template | Trainer on `/training/plans`. | 1. Click "Create Workout Plan".<br>2. Add exercises (Squats 4x10, Bench Press 3x12), sets, reps, and rest periods.<br>3. Save template. | Template created and assignable to multiple clients. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-04` | Assign Diet Chart to Member | Client assigned. | 1. Create nutritional diet plan (Macros: 180g Protein, 200g Carbs).<br>2. Assign to member profile. | Member can view diet plan in member portal. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent logging sessions when quota is exhausted or assigning inactive trainers.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-NEG-01` | Log Session When PT Package Quota is Exhausted | Member has 0 sessions remaining. | 1. Attempt to log another completed training session. | Action is blocked: `"Client has exhausted all PT sessions. Purchase a renewal package."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-02` | Assign Inactive Trainer to Client | Trainer is marked inactive. | 1. Attempt to assign inactive trainer to member. | System blocks selection; inactive trainers are filtered out of allocation dropdown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-my-flow-documentation.md`) |
| `TC-TRN-NEG-03` | Trainer Booking Conflict | Trainer already booked at 9:00 AM. | 1. Attempt to schedule another client session at 9:00 AM with same trainer. | Scheduling conflict warning: `"Trainer is already scheduled with another client at this time."` | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify PT package expiration dates, session auto-cancellation policies, and trainer reassignment.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-EDGE-01` | PT Package Expiry with Unused Sessions | Package has 3 unused sessions when validity date passes. | 1. Validity end date passes. | Status updates to `expired`; unused sessions are locked or require admin extension. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-02` | Mid-Package Trainer Reassignment | Client has 5 remaining sessions; trainer leaves gym. | 1. Admin reassigns client to new trainer. | Remaining 5 sessions transfer cleanly to new trainer without losing session history. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Training

1. **Page Objects:** `PersonalTrainingPage.js` and `WorkoutPlansPage.js`.
