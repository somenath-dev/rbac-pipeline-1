# 06 — Subscriptions Manual & Automation QA Checklist

This checklist translates the ScoreFit Subscriptions business specification (`docs/business-specification/06-subscriptions.md`) and the comprehensive End-to-End test suites from `tests/membership-plan/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/subscriptions`, `/members/[id]/subscriptions`
- **Coverage**: Subscription Creation, Pause & Resume Lifecycle, Pause Quota Enforcement, Renewal/Extension, Expiration Engine, Upgrades/Downgrades, and Cancellation Rules.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify subscription assignment, pause calculations, early resume, renewals, and member status synchronization.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-POS-01` | Assign Subscription to Member | Member exists with no active plan. | 1. Navigate to Member profile -> Subscriptions.<br>2. Click "Add Subscription".<br>3. Select plan (e.g. 30 days) starting today.<br>4. Save. | Subscription created with status `active`; `startDate` = today, `endDate` = today + 30 days; Member status becomes `active`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-POS-02` | Subscription Pause & Auto-Extension | Active subscription exists. | 1. Click "Pause Subscription".<br>2. Set start date to today, duration to 14 days.<br>3. Submit pause request. | Subscription status updates to `paused`; Member pause projection displays `paused_inactive`; Subscription `endDate` extends by exactly 14 days. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-POS-03` | Early Resume from Pause | Subscription is currently in `paused` state. | 1. Member resumes on day 5 of a 14-day pause.<br>2. Click "Resume Subscription". | Subscription reactivates immediately; unused pause days (9 days) are credited back; `endDate` recalculates based on actual 5 pause days. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-POS-04` | Subscription Renewal / Extension | Member has active subscription expiring in 5 days. | 1. Click "Renew Subscription".<br>2. Purchase 30-day renewal. | New subscription period starts seamlessly on the day following current `endDate` (no gap or overlap). | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-POS-05` | Instant Activation via POS Checkout | POS sale of membership plan. | 1. Complete POS checkout for member. | Subscription instantly activates and links to generated invoice number. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_positive.spec.js`) |
| `TC-SUB-POS-06` | Subscription Cancellation | Member requests termination. | 1. Click "Cancel Subscription".<br>2. Enter cancellation reason and confirm. | Subscription status updates to `cancelled`; Member status recomputes to `inactive`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Policy Constraints)

**Goal:** Enforce pause duration limits, prevent pauses on expired plans, and block overlapping duplicate plans.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-NEG-01` | Negative or Zero Pause Duration | Active subscription open. | 1. Open Pause modal.<br>2. Enter `-5` or `0` in pause days.<br>3. Submit. | Validation error: `"Pause duration must be at least 1 day."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-NEG-02` | Pause Exceeding Maximum Allowed Policy Quota | Plan policy allows max 30 pause days. | 1. Attempt to pause for 45 days. | Validation error: `"Pause duration exceeds plan limit of 30 days."` Submission blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-NEG-03` | Pause on Expired / Cancelled Subscription | Subscription status is `expired` or `cancelled`. | 1. Attempt to initiate a pause action. | Pause button is disabled; API blocks action with error `"Cannot pause inactive subscription"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-NEG-04` | Overlapping Active Subscriptions for Same Service | Active membership exists. | 1. Attempt to assign another active membership starting on same date. | System warns of overlapping dates; prompts for renewal queuing instead. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Date Arithmetic)

**Goal:** Verify leap years, month-end date transitions, midnight cron auto-expiry, and concurrency.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-EDGE-01` | Leap Year End Date Arithmetic | Start date set to `01/02/2024` (Leap year) for 1-month plan. | 1. Inspect calculated `endDate`. | End date correctly lands on `29/02/2024` without off-by-one errors. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-EDGE-02` | Auto-Expiration Scheduled Job at Midnight | Subscription ends at `23:59:59` today. | 1. Cloud Function triggers at `00:00:00` UTC/IST. | Subscription status updates to `expired`; Member status updates to `expired`/`inactive`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-EDGE-03` | Pause Crossing Month / Year Boundaries | Pause from Dec 25 to Jan 10. | 1. Apply pause across year change.<br>2. Check extended `endDate`. | Date arithmetic handles year boundary seamlessly. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-SUB-EDGE-04` | Concurrent Renewal and Expiry Processing | Subscription expiring at exact moment of renewal purchase. | 1. Process POS renewal simultaneous with midnight cron. | Transaction isolation ensures new subscription queues properly without orphan records. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Subscriptions

1. **Date Mocking & Clock Manipulation:**
   - Use Playwright's `page.clock.setFixedTime()` to test midnight auto-expiry transitions and pause duration calculations deterministically.
2. **Page Objects:** `SubscriptionModal.js` and `MemberSubscriptionsTab.js`.
