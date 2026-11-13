# 17 — Notifications Manual & Automation QA Checklist

This checklist translates the ScoreFit Notifications & Alerts specification (`docs/business-specification/17-notifications.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/notifications`, `/settings/notifications`
- **Coverage**: Automated Subscription Renewal Reminders, Payment Receipts, Attendance Punch Alerts, In-App Notification Center, and Channel Preferences (SMS, WhatsApp, Email, Push).

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify trigger dispatch, in-app notification center bell icon, unread badges, and channel preferences.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-POS-01` | Automated Subscription Expiry Reminder | Member subscription expiring in 3 days. | 1. Scheduled Cloud Function executes daily at 9:00 AM.<br>2. Inspect member notifications. | Automated renewal reminder is dispatched via SMS/WhatsApp with renewal payment link. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-02` | In-App Notification Center & Unread Count | New system event occurs (e.g. Lead assigned). | 1. Observe Notification Bell in top navigation bar.<br>2. Click bell icon to open drawer. | Bell displays unread badge counter; clicking reveals itemized notification cards with timestamps. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-03` | Mark Notification as Read | Unread notification present. | 1. Click on notification card or "Mark all as read". | Unread badge count decrements; card state transitions to read. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-04` | Instant Payment Receipt Notification | Member completes POS checkout. | 1. Complete payment in POS. | Immediate SMS/Email receipt sent with invoice PDF link. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Delivery Safeguards)

**Goal:** Prevent notification spam, respect opt-outs, and handle provider delivery failures gracefully.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-NEG-01` | Dispatch to DND / Unsubscribed Member | Member opted out of marketing SMS. | 1. Dispatch marketing broadcast campaign. | System filters out opted-out member; delivery status logs `skipped_opt_out`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-02` | Invalid Member Phone / Email Format | Member profile with missing email. | 1. Trigger email receipt dispatch. | System logs graceful delivery failure without crashing the checkout process. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-03` | SMS Gateway Failure Handling | SMS provider API returns 500 error. | 1. Simulate gateway outage during dispatch. | Cloud Function queues retry (up to 3 attempts with exponential backoff). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify notification burst limits, rapid check-in debouncing, and multi-tab sync.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-EDGE-01` | Rate Limiting Notification Bursts | Member triggers 10 check-ins in 10 minutes. | 1. Monitor punch notification output. | System throttles push alerts (max 1 punch notification per 30 minutes). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-02` | Real-Time Multi-Tab Unread Badge Sync | App open in 2 browser tabs. | 1. Mark notifications as read in Tab 1.<br>2. Inspect Tab 2. | Tab 2 unread counter updates in real-time via Firestore snapshot listener. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Notifications

1. **Page Objects:** `NotificationCenterDrawer.js`.
