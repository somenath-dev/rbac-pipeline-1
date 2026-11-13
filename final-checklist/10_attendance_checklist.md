# 10 — Attendance Manual & Automation QA Checklist

This checklist translates the ScoreFit Attendance business specification (`docs/business-specification/10-attendance.md`) and the comprehensive End-to-End test suites from `tests/attendance/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/attendance`, `/attendance/history`, `/attendance/devices`
- **Coverage**: Manual Member Check-Ins, Biometric Hardware Sync (ZKTeco integration), Inactive/Expired Member Restrictions, Cooldown Windows, Offline Buffer Synchronization, and Telemetry Latency.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify manual check-ins, biometric hardware event ingestion, real-time dashboard updates, and history filters.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-POS-01` | Manual Member Check-In via UI | Member with active subscription. | 1. Navigate to `/attendance`.<br>2. Search active member.<br>3. Click "Check In". | Check-in is registered; member card displays green "Checked In" status; punch timestamp recorded in IST (`Asia/Kolkata`). | - [ ] Pass<br>- [ ] Fail | `Automated` (`attendance-positive-documentation.md`) |
| `TC-ATT-POS-02` | Biometric Punch Log Verification | Biometric device configured. | 1. Trigger simulated ZKTeco punch event for registered member ID.<br>2. Inspect active attendance logs in Dashboard. | Punch log is matched to member profile, timestamped, and displays in Live Attendance stream within 3s. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-POS-03` | Staff Attendance Punch (In / Out) | Active staff member. | 1. Staff scans fingerprint / logs in.<br>2. Click "Punch In" / "Punch Out". | Staff work hours, shift timestamps, and daily duration calculate accurately. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-POS-04` | Attendance History Filtering | Past attendance logs exist. | 1. Navigate to `/attendance/history`.<br>2. Filter by Date Range, Branch, and Member Status. | Filtered results display matching records with accurate pagination and summary counts. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-POS-05` | Real-Time Attendance Overview Widget | Active check-ins occurring. | 1. Observe Dashboard "Currently in Gym" counter during check-ins and check-outs. | Counter increments and decrements in real-time without requiring page reload. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-POS-06` | Admin Manual Attendance Override with Audit | Staff on `/attendance`. | 1. Manually add historical check-in for member.<br>2. Provide audit reason (e.g. "Biometric offline"). | Check-in created; audit log records admin user ID and reason. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Policy Constraints)

**Goal:** Block expired/inactive check-ins, enforce cooldown windows, and handle unrecognized devices.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-NEG-01` | Check-In Inactive / Expired Member | Member subscription is `expired` or `inactive`. | 1. Attempt manual check-in or biometric scan for member. | Check-in is rejected; system displays alert: `"Access Denied: No active subscription."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`attendance-negative-documentation.md`) |
| `TC-ATT-NEG-02` | Duplicate Check-In Within Cooldown Window | Member checked in 1 minute ago. | 1. Attempt second check-in within 5-minute cooldown window. | Check-in blocked with notice: `"Member already checked in recently."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`attendance-negative-documentation.md`) |
| `TC-ATT-NEG-03` | Unregistered Biometric Device ID | Biometric device serial not whitelisted. | 1. Dispatch punch payload from unauthorized device serial number. | Server rejects payload with HTTP `401 Unauthorized` / `"Device not registered"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-NEG-04` | Check-In on Paused Subscription | Member subscription is currently `paused`. | 1. Attempt check-in for member. | Access denied: `"Subscription is currently paused. Resume subscription to check in."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-NEG-05` | Check-In Outside Allowed Plan Slot Timings | Plan restricted to Morning (6 AM - 12 PM). | 1. Attempt check-in at 4:00 PM. | Access blocked: `"Check-in not permitted outside plan slot timings."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Hardware Degraded, Offline & Concurrency)

**Goal:** Verify hardware disconnects, local buffer sync, telemetry latency, and timezone consistency.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-EDGE-01` | Biometric Offline Mode (Buffer Sync) | ZKTeco hardware connected. | 1. Disconnect network connectivity to biometric device.<br>2. Perform 5 member check-ins.<br>3. Re-establish network connectivity. | Punch logs are buffered locally on hardware memory and synced sequentially to cloud once back online. | - [ ] Pass<br>- [ ] Fail | `Automated` (`attendance-edge-documentation.md`) |
| `TC-ATT-EDGE-02` | Punch Log Telemetry Latency Under Load | 50 concurrent check-ins. | 1. Dispatch 50 concurrent punch logs.<br>2. Measure latency until logs render in UI. | Telemetry latency from hardware check-in to UI table update is < 3 seconds. | - [ ] Pass<br>- [ ] Fail | `Automated` (`attendance-edge-documentation.md`) |
| `TC-ATT-EDGE-03` | Timezone Consistency (`Asia/Kolkata`) | Device clock in UTC, UI in IST. | 1. Verify punch timestamp rendering across hardware, Cloud Functions, and client UI. | All displays normalize accurately to `Asia/Kolkata` (IST) without date shifts. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-ATT-EDGE-04` | Midnight Shift Check-In / Check-Out | Member checks in at 23:45, leaves at 01:15. | 1. Record punch in before midnight, punch out after midnight. | Shift is linked to initial check-in date without splitting or crashing total hours. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Attendance

1. **Simulated Hardware Webhooks:** Use Playwright's `request.post()` to simulate ZKTeco ADMS punch push payloads to verify end-to-end cloud ingestion and UI sync.
2. **Page Objects:** `AttendancePage.js` and `AttendanceHistoryPage.js`.
