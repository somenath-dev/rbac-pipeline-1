# 10 — Attendance Manual & Automation QA Checklist

This checklist translates the ScoreFit Attendance business specification (`docs/business-specification/10-attendance.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/attendance`, `/me?view=attendance`, `/devices`, `/sales-access`, `/reports/staff/hours`
- **Coverage**: Manual Punch, Inline `Check-out`, Filters and KPIs, History Drawer, Delete a Punch, `My attendance`, Staff Hours Report, Biometric Devices, Redirects, and Role Permissions.
- **Test data**: Punches affect real visit and staff-hour records, and deleting a punch currently fails (`SD-94`). Use throwaway members and staff only.
- **Not covered here**: Session redemption and PT packs are in checklist 20.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing test performs the scenario and asserts the result. |
| | `Partial` | Existing code exercises or asserts only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify punches, attendance views, self-service attendance, and device setup.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-POS-01` | Manual Member Check-In | Live | User who can punch; test member who is not checked in. | 1. On `/attendance`, click `Manual punch`.<br>2. Keep `Member` selected, choose the person, and save.<br>3. Search for the member. | The member's row shows `STATUS` `IN` and a `Check-out` button. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc5-attendance-member.spec.js` as Admin, Manager, and Receptionist) |
| `TC-ATT-POS-02` | Biometric Punch | Legacy | Configured ZKTeco device; test member with a mapped device PIN. | 1. Punch on the device.<br>2. Check `/attendance`. | A punch is recorded for the correct member with the correct time. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-03` | Staff Check-In and Check-Out | Live | User who can punch; test staff member who is not checked in. | 1. Click `Manual punch`, select `Staff`, choose the person, and save.<br>2. Click `Check-out` on the new row. | The row shows `IN` after step 1 and is checked out after step 2. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc5-attendance-member.spec.js` as Admin, Manager, and Receptionist) |
| `TC-ATT-POS-04` | Attendance Filters | Live | Member and staff punches exist on several dates. | 1. Filter by `All`, `Members`, and `Staff`.<br>2. Filter by `Today`, `This month`, and `All time`.<br>3. Filter by one date. | Rows match each filter. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc5-attendance-member.spec.js` selects `Members` and `Staff` and finds the punched person; it does not check excluded rows or date filters) |
| `TC-ATT-POS-05` | KPI Counts After a Punch | Live / Derived | On `/attendance` with `Today` selected; test member with no punch today. | 1. Note `Total Punches` and `Unique Actors`.<br>2. Check the member in.<br>3. Check the member out. | Check-in adds 1 to both counts. Check-out does not change `Unique Actors`. *(The former "Currently in Gym" counter is not in this spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-06` | Add a Missed Visit | Live / Derived | User who can punch; test member. | 1. Click `Manual punch`.<br>2. Set `When` to yesterday at a set time and enter `Notes`.<br>3. Save and filter by that date. | The visit is listed on the chosen date and time. | - [ ] Pass<br>- [ ] Fail | `Pending` (`recordManualPunch()` in `AttendancePage.js` is not used by a test) |
| `TC-ATT-POS-07` | Member Inline `Check-out` | Live | Test member with `STATUS` `IN`. | 1. Click `Check-out` in the `STATUS` column and confirm if asked. | The row is no longer `IN` and its `Check-out` button is gone. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc5-attendance-member.spec.js` also asserts `STATUS` `OUT`) |
| `TC-ATT-POS-08` | Table Columns | Live | On `/attendance`. | 1. Check all columns, scrolling right if needed. | Columns are a checkbox, `NAME`, `TYPE`, `IN`, `OUT`, `TOTAL`, `STATUS`, `DAILY TIMELINE`, and `ACTIONS`. People without a device PIN show `No PIN`. | - [ ] Pass<br>- [ ] Fail | `Pending` (column locators in `AttendancePage.js`) |
| `TC-ATT-POS-09` | `Manual punch` Dialog | Live | On `/attendance`. | 1. Click `Manual punch` and check the dialog. | Shows `Add a missed visit.`, `WHO` (`Member` by default, or `Staff`), `Select person`, `When`, and optional `Notes`. | - [ ] Pass<br>- [ ] Fail | `Pending` (dialog locators in `AttendancePage.js`) |
| `TC-ATT-POS-10` | Attendance History Drawer | Live | Person with punches on several days. | 1. Click `View attendance history`. | Shows `Total visits`, `This month`, `Last visit`, a month calendar, and `All visits` grouped by day. Each day shows its punches and either a duration, e.g. `10h 23m`, or `Still in`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-11` | Inline Check-Out in History | Live | Test member checked out with the inline button. | 1. Open `View attendance history`. | The day shows an `In` punch and an `Out · Manual entry` punch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-12` | Delete a Punch | Live | Test member with a wrong manual check-in. | 1. Click `Delete a punch`.<br>2. Select the punch and enter a `Reason`.<br>3. Click `Delete punch`. | The punch is removed from the table and history. **Known defect `SD-94`:** an `internal` error is shown and the punch remains. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-13` | `My attendance` | Live | Signed-in user with a staff record. | 1. Open Account menu → `My attendance`.<br>2. Check the page and each chip. | Opens `/me?view=attendance` with `Attendance`, `Late check-ins`, `Short days`, `Avg per day`, `Absent`, and `No check-out`, plus a calendar and daily punches. Chips `ALL`, `LATE`, `SHORT`, `ABSENT`, and `LEAVE` filter the days. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-14` | Staff Hours Report | Live | Staff punches exist. | 1. Open `/reports/staff/hours`.<br>2. Click `Download CSV`. | `Staff attendance & hours` opens. The downloaded file matches the report. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-15` | Device Setup Page | Live | Signed in as `Admin`. | 1. Open `/devices`.<br>2. Open `Add a device` and check `Records as`; do not save. | Vendors are `ZKTeco`, `eSSL`, and `Hikvision`. `Turnstile Controller` and `Smart Scale` show `Coming soon`. `Records as` offers `Check-in`, `Check-out`, and `Check-in-out`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-16` | Fingerprint Access After Expiry | Live | `Admin`. Changes access for the whole workspace; restore the value afterwards. | 1. Open `/sales-access`.<br>2. Set `Fingerprint access after expiry` to a value from `0` to `30` days and save.<br>3. Reload. | The value is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-17` | Last Visit Updated by a Punch | Legacy | Test member. | 1. Check the member in with the current time.<br>2. Check `LAST VISIT` on `/members`. | `LAST VISIT` shows today. The punch itself does not change the member's status. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-POS-18` | Attendance Retention Reports | Legacy | Growth-tier workspace; members with old last visits. | 1. Open the attendance reports.<br>2. Check inactive members. | Members absent for 7 or more days are listed: low risk from 7 days, medium from 14, high from 21. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Policy Constraints)

**Goal:** Verify validation, role restrictions, and handling of unknown devices. Several access rules are not defined in the spec, so those cases record actual behavior.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-NEG-01` | Check-In of an Expired or Inactive Member | Derived | One `Expired` and one `Inactive` test member. | 1. Record a manual punch for each. | Record whether the punch is accepted, warned about, or blocked. *(The spec defines no rule for manual punches; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-02` | Repeated Punch Within a Short Time | Derived | Test member checked in 1 minute ago. | 1. Record a second manual punch for the member.<br>2. Check the row and history. | Record actual behavior. *(The spec defines no cooldown period; see Open Questions 1 and 2.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-03` | Unmapped Device PIN | Legacy | Configured device; a PIN that is not mapped to anyone. | 1. Punch with that PIN.<br>2. Check `/attendance`. | The punch is ignored and is not recorded for another person. *(The spec does not define behavior for an unregistered device.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-04` | Check-In of a Paused Member | Derived | Test member whose only plan is paused. | 1. Record a manual punch. | Record actual behavior. *(The spec defines no rule for paused plans; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-05` | Check-In Outside Plan Hours | Derived | Signed in as `Admin`. | 1. Check whether a plan can limit visit times.<br>2. If it can, punch a member outside those times. | Record actual behavior. *(The Attendance spec has no time-slot restriction; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-06` | Trainer Cannot Punch Manually | Derived | Signed in as Trainer. | 1. Open `/attendance`. | The table is shown but `Manual punch` is not. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc5-attendance-member.spec.js`) |
| `TC-ATT-NEG-07` | Manual Punch Without a Person | Derived | `Manual punch` dialog is open. | 1. Leave `Select person` empty and try to save. | Saving is blocked and no punch is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-08` | Delete a Punch Without a Reason | Live | `Delete a punch` dialog is open. | 1. Select a punch, leave `Reason` empty, and try to delete. | Deletion is blocked. The field explains: `Kept with the record, e.g. "Wrong member picked".` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-09` | Read-Only Attendance Access | Legacy | Staff user with `attendance:read` but not `attendance:write`. | 1. Open `/attendance`.<br>2. Try to punch, check out, and delete a punch. | Attendance can be viewed but nothing can be changed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-10` | Grace Period Outside 0–30 Days | Live | `/sales-access` is open as `Admin`. | 1. Try to save `31` in `Fingerprint access after expiry`.<br>2. Try `-1`. | Neither value is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-11` | Old Public Check-In Links | Live | None. | 1. Open `/p/demogym/checkin`.<br>2. Open `/p/demogym/main/checkin`. | Both show `404 Not Found`. The valid QR join link is on `/member-settings`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-NEG-12` | Future Punch Time | Derived | `Manual punch` dialog is open. | 1. Set `When` to tomorrow and try to save. | A future visit is not saved. *(No rule is stated in the spec; see Open Question 3.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Hardware, Dates & Concurrency)

**Goal:** Verify device interruptions, date boundaries, repeated actions, and known gaps.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ATT-EDGE-01` | Device Offline, Then Online | Derived | Configured test device. | 1. Disconnect the device from the network.<br>2. Record 5 punches.<br>3. Reconnect it. | All 5 punches appear once each with their original times. *(Offline behavior is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-02` | Many Punches at Once | Derived | Dedicated test workspace and device setup. | 1. Record many punches in a short period.<br>2. Compare the source with `/attendance`. | Every punch is recorded once and the page stays usable. *(The spec sets no speed target.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-03` | Consistent Punch Time | Derived | Test member with a punch at a known time. | 1. Compare the time in the table, the history drawer, and Member Detail → `Attendance`. | All show the same date and time. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-04` | Visit Across Midnight | Derived | Test member with a check-in before midnight. | 1. Check the member out after midnight.<br>2. Check the table and history for both days. | Record which day holds the visit and how the duration is shown (see Open Question 4). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-05` | Punch Labels in `Delete a punch` | Live | Person with `In`, `Out`, and `In` punches on one day. | 1. Open `Delete a punch`.<br>2. Compare the list with `View attendance history`. | Each option shows its own time and direction. **Known defect:** all options were labelled `12:51 PM Check-in Manual`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-06` | No Direction Choice in `Manual punch` | Live | `Manual punch` dialog is open. | 1. Look for a check-in or check-out choice. | **Known limitation:** there is no choice. `Check-out` is available on rows with `STATUS` `IN`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-07` | Manual Punch for a Person Already `IN` | Derived | Test member with `STATUS` `IN`. | 1. Click `Manual punch` and select the member.<br>2. Read any message in the dialog.<br>3. Save and check history. | Record whether the punch is saved as `In` or `Out` (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Pending` (`AttendancePage.js` expects a `This will count as check-out.` message) |
| `TC-ATT-EDGE-08` | Rapid Double-Click on `Check-out` or Save | Derived | Test member. | 1. Save a manual punch with several rapid clicks.<br>2. Do the same when checking out.<br>3. Open history. | One `In` and one `Out` punch are recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-09` | Several Visits in One Day | Live / Derived | Test member. | 1. Check in and out twice on the same day.<br>2. Check the table and history. | History shows all 4 punches in order and a correct daily duration. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-10` | Old Route Redirects | Live | Signed in as `Admin`. | 1. Open `/tracking`.<br>2. Open `/member-sessions`. | `/tracking` goes to `/reports/staff/hours`. `/member-sessions` goes to `/sales/services`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-11` | Gym QR Scan Does Not Add a Punch | Legacy | App-linked test member. | 1. Scan the gym join QR.<br>2. Check `/attendance`. | No punch is created by the scan. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-ATT-EDGE-12` | Session Redemption Does Not Add a Punch | Legacy | `Active` test member with an active session pack. Uses one session. | 1. Redeem a session.<br>2. Check `/attendance`. | No punch is created by the redemption. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| `Delete punch` fails (`SD-94`) | Shows an `internal` error and the punch remains (user report). | `TC-ATT-POS-12` | - [ ] |
| Wrong labels in `Delete a punch` | All options had the same time and `Check-in` label. | `TC-ATT-EDGE-05` | - [ ] |
| No direction choice | `Manual punch` has no check-in or check-out selector. | `TC-ATT-EDGE-06` | - [ ] |
| Old public check-in links | Both show `404 Not Found`. | `TC-ATT-NEG-11` | - [ ] |
| Devices not yet supported | `Turnstile Controller` and `Smart Scale` are `Coming soon`. | `TC-ATT-POS-15` | - [ ] |
| QR scan does not record attendance | It only links a member or creates a lead (legacy code reference). | `TC-ATT-EDGE-11` | - [ ] |

### Open Questions for the Product Team
1. **Entry rules:** Should a punch be blocked for expired, inactive, or paused members, outside plan hours, or shortly after another punch? The Attendance spec defines none of these. The Members spec says that attendance is "gated by member status" but gives no details. What messages should be shown? (`TC-ATT-NEG-01`, `NEG-02`, `NEG-04`, `NEG-05`)
2. **Manual punch direction:** The spec says manual punches are always check-ins (legacy code reference). The existing page object expects `This will count as check-in.` or `This will count as check-out.` in the dialog, so the direction may be automatic. Which is correct? (`TC-ATT-EDGE-06`, `EDGE-07`)
3. **Punch time limits:** Can a manual punch be in the future? How far back can it be? (`TC-ATT-POS-06`, `NEG-12`)
4. **Midnight and missed check-outs:** Which day does an overnight visit belong to? Is an open visit ever closed automatically? (`TC-ATT-EDGE-04`)
5. **Role access:** The spec was audited only as `Admin`. The existing tests let Manager and Receptionist punch, but not Trainer. Is this approved? Who may delete a punch? (`TC-ATT-NEG-06`, `NEG-09`)
6. **Grace period effect:** Does `Fingerprint access after expiry` apply only to device punches? What happens on the first day after it ends? (`TC-ATT-POS-16`)

---

## 5. Playwright Automation Guidelines: Attendance

### Current state
- `tests/membermanagement/tc5-attendance-member.spec.js` covers check-in and check-out for one member and one staff member as Admin, Manager, and Receptionist, and the hidden button for Trainer, in 3 branches.
- `pages/AttendancePage.js` covers the table, filters, manual punch dialog, and check-out confirmation. It has no locators for the history drawer or `Delete a punch`.
- No automated test covers date filters, KPIs, history, deletion, `My attendance`, devices, or reports.

### Guidelines
1. **Existing data is changed:** `tc5` punches the first available people in the list, not dedicated test users. If everyone it checks is already in, it checks one of them out first. Run it only where this is safe.
2. **Repeatable setup:** Create or choose a dedicated test member, and check that person out at the end of each test. Do not rely on deleting punches while `SD-94` is open.
3. **Known defect tests:** Write `TC-ATT-POS-12` and `TC-ATT-EDGE-05` to expect the correct behavior and mark them with `test.fail()` until fixed.
4. **Counts:** Do not hardcode audit numbers. Read the KPI before and after the action. Other users can change it, so run these tests in a quiet workspace.
5. **Times:** Set the browser time zone in the test and compare full dates and times.
6. **Devices:** The spec does not define the device request format. Test device punches manually, or agree a test setup with the backend team first.

### Suggested automation order
1. `TC-ATT-POS-04`, `POS-08`, `POS-09`, `NEG-07`, `NEG-11`, `EDGE-10` — read-only or no data saved
2. `TC-ATT-POS-05`, `POS-06`, `POS-10`, `POS-11`, `EDGE-09` — punches and history, with a test member
3. `TC-ATT-POS-12`, `NEG-08`, `EDGE-05` — deletion

### Execution Commands
```bash
# Optional: save role sessions first (tests also sign in when no cached session exists)
npx playwright test tests/auth.setup.js --project=setup

# Member and staff check-in and check-out (changes live data)
npx playwright test tests/membermanagement/tc5-attendance-member.spec.js --project=all-branches

# Trainer restriction only
npx playwright test tests/membermanagement/tc5-attendance-member.spec.js --project=trainer
```

> Shortcut: `npm run test:attendance`.
