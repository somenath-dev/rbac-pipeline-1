# 19 — Facilities Manual & Automation QA Checklist

This checklist translates the ScoreFit Facilities & Resource Booking specification (`docs/business-specification/19-facilities.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/facilities`, `/facilities/booking`, `/facilities/maintenance`
- **Coverage**: Facility Creation (Squash courts, Swimming pool, Yoga studio), Slot Booking Schedules, Capacity Limits, Member Booking Quotas, and Maintenance Blocks.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify facility setup, court reservation, slot capacity checks, and check-in confirmation.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-POS-01` | Create Facility Resource | Admin on `/facilities`. | 1. Click "Add Facility".<br>2. Enter Name ("Badminton Court 1"), Capacity (4), Slot Duration (60 mins), Hourly Rate (₹400).<br>3. Save. | Facility created and visible on booking calendar. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-02` | Member Slot Booking | Member with active access. | 1. Select Badminton Court 1 for tomorrow 5:00 PM.<br>2. Confirm reservation. | Slot is booked; confirmation sent; slot shows as reserved on calendar. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-03` | Schedule Maintenance Window | Facility exists. | 1. Create Maintenance block from 2:00 PM to 6:00 PM for court resurfacing. | Slots in maintenance window become unbookable and greyed out. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent double-booking, overcapacity bookings, and unauthorized reservations.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-NEG-01` | Double Booking Same Slot | Slot already booked by Member A. | 1. Member B attempts to book exact same court and time slot. | Booking is blocked: `"Slot is no longer available."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-02` | Booking by Member Without Required Facility Add-on | Plan does not include pool access. | 1. Attempt to book Swimming Pool slot. | Booking blocked: `"Your membership plan does not include swimming pool access."` | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify concurrent booking attempts on the last available court slot.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-EDGE-01` | Simultaneous Booking Race Condition | 1 court slot remaining. | 1. Two users click "Confirm Booking" at the exact same millisecond. | Transaction lock ensures exactly one reservation succeeds; other is alerted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-02` | Booking Cancellation and Refund Allocation | Paid slot cancelled 24h prior. | 1. Member cancels booking within free cancellation policy window. | Slot opens up immediately on calendar; refund or credit is issued to member account. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Facilities

1. **Page Objects:** `FacilitiesBookingPage.js`.
