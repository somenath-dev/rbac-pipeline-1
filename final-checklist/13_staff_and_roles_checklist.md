# 13 — Staff & Roles Manual & Automation QA Checklist

This checklist translates the ScoreFit Staff & Roles business specification (`docs/business-specification/13-staff-and-roles.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/staff`, `/staff?profile=new`, `/staff?profile=<id>&step=basic`, `/staff?staff=<id>`, `/staff/roles`, `/staff/leaves`, `/staff/payroll`, `/staff/payroll/salaries`, `/me?view=attendance`, `/me?view=payslips`
- **Coverage**: Staff directory, 4-step staff wizard, Staff Detail Drawer, read-only Roles viewer, Leaves, Payroll, staff self-service, seat limits, and role restrictions.
- **No longer available**: `/departments` and `/roles` return a raw 404 page. Custom roles cannot be created in the UI.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing Playwright test performs and asserts the scenario. |
| | `Partial` | Existing code covers only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

> **Test data:** Use throwaway staff records. Each non-archived staff member uses a seat. Never change the role or status of, or delete, the shared role accounts. Run payroll actions only in a disposable workspace.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify staff onboarding, roles, leaves, payroll, and self-service for valid users.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-POS-01` | Create Staff with the 4-Step Wizard | Live | `Admin` on `/staff`; a free seat. | 1. Click `Add Staff`.<br>2. In `Basic Details`, enter `Name`, a 10-digit `Phone`, and a `Role`.<br>3. Continue to `Salary Details (Optional)` and click `Skip payroll`.<br>4. Complete `Personal Details (Optional)` and `Payment Information (Optional)`, then click `Save and Finish`. | Wizard opens at `/staff?profile=new` and shows the 4 steps in order. The new person appears in the directory with the selected role. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc1-stafffullpermission.spec.js` creates staff and checks the row, but uses a single dialog, not the 4 steps) |
| `TC-STAFF-POS-02` | Assign a System Role | Live | Throwaway staff member exists. | 1. Click `Edit` on the row.<br>2. Change `Role`, e.g. from `Trainer` to `Receptionist`, and save.<br>3. Check the `ROLE` column.<br>4. Restore the original role. | The new role is saved and shown in the directory. *(Permissions come from the system role; there are no permission checkboxes to set.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc2-staffmanagepermission.spec.js` changes, checks, and restores a role through the older dialog) |
| `TC-STAFF-POS-03` | Edit a Staff Profile | Live | Throwaway staff member exists. | 1. Click `Edit`.<br>2. Confirm the URL contains `profile=<id>&step=basic`.<br>3. Change `Name`, `Phone`, `Joining date`, and `Shift timing (optional)`, then save.<br>4. Open the same URL with `step=salary`, `step=personal`, and `step=payment`. | Changes are saved and shown when reopened. Each URL opens its matching step. *(The former department step was removed because `/departments` returns 404.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc1-stafffullpermission.spec.js` edits name, phone, and role through the older dialog) |
| `TC-STAFF-POS-04` | Staff Search & Status Filters | Live | Active, inactive, and archived staff exist. | 1. Type a name in `Search staff...`.<br>2. Check the search chip, then use `Clear search`.<br>3. Select `All`, `Active`, `Inactive`, and `Archived` in turn. | Only matching staff are listed. The chip shows `Search: “...”` with the trimmed text. Clearing restores the list. Each filter shows only its own status; `All` excludes `Archived`. *(The spec has no department or role filter.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc1-stafffullpermission.spec.js` searches by name only) |
| `TC-STAFF-POS-05` | Set Staff Inactive | Live / Legacy | Active throwaway staff member with a login. | 1. Edit the staff member and turn off `Active`.<br>2. Save and select the `Inactive` filter.<br>3. Sign in as that staff member. | Status becomes `Inactive` and the row appears under that filter. **Documented behavior:** `Active` does not control access, so sign-in still works. Record actual behavior (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-06` | Staff Directory Layout & Row Actions | Live | `Admin` on `/staff`; active and archived staff exist. | 1. Check the top view radios and table columns.<br>2. Open the `more` menu on an active row.<br>3. Open the `more` menu on an archived row. | Views are `Staff`, `Leaves`, and `Payroll`. Columns are `STAFF`, `ROLE`, `LOGIN` (`Joined` or `—`), `STATUS`, `ACTIONS`. Active and inactive rows offer `Edit` and `Archive`; archived rows offer `Edit`, `Restore`, and `Delete permanently`. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc1-stafffullpermission.spec.js` checks the grid, `ACTIONS` column, and row buttons) |
| `TC-STAFF-POS-07` | Archive & Restore Staff | Live | Active throwaway staff member. | 1. Open `more` → `Archive`.<br>2. Check the `All` and `Archived` filters.<br>3. Open `more` → `Restore`. | Archived person leaves `All` and appears under `Archived`. After restore, the person is listed under `All` again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-08` | Delete Staff Permanently | Live | Archived throwaway staff member. | 1. Select the `Archived` filter.<br>2. Open `more` → `Delete permanently` and confirm if asked.<br>3. Search for the person under every filter. | Person is removed from all filters. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffpermission/stc1-stafffullpermission.spec.js` deletes directly from an active row, not from `Archived`) |
| `TC-STAFF-POS-09` | Role List, Role Access & Trainer Categories | Live | On `/staff?profile=new`. | 1. Open the `Role` list.<br>2. Select a role and click `View Role Access`.<br>3. Select `Trainer`, then another role. | List has exactly 8 roles: `Admin`, `Manager`, `Trainer`, `Receptionist`, `House Keeper`, `Cleaner`, `Electrician`, `Others`. A drawer shows the role's access. `Trainer categories` (19 options, multi-select) appears for `Trainer`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-10` | Salary Details Options | Live | Throwaway staff member at step `salary`. | 1. Select `Monthly salary` and check the fields.<br>2. Select `Per day` and check the fields.<br>3. Check the remaining sections.<br>4. Enter a valid salary only and click `Save and Continue`. | Monthly shows `Annual CTC`, `Monthly CTC`, `Basic %`, and `Add allowance`. Per day shows `Pay per day worked`. `Deduct Professional Tax`, `PT pay per session`, `Sales incentive %`, `Commission on services`, and `Add benefit` are present. Wizard moves to the next step. For quotas, incentives, and commissions see `TC-STAFF-NEG-11`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-11` | Personal Details & Payment Methods | Live | Throwaway staff member; dummy personal and bank data. | 1. Fill `Personal Details (Optional)` and click `Save and Continue`.<br>2. Select each `Payment method` in turn.<br>3. Save one with `Save and Finish` and reopen the profile. | `Bank transfer` asks for account holder, account number, and IFSC. `UPI` asks for a UPI ID. `Cheque` and `Cash` are also available. Saved details are shown on reopening. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-12` | Send a Login Invite | Live / Legacy | Unregistered throwaway mailbox. **Sends a real email.** | 1. Add a staff member.<br>2. Check `Send a login invite after saving` and enter `Email Address`.<br>3. Finish the wizard.<br>4. Accept the invite (see checklist 01). | Invite reaches the mailbox. After acceptance, `LOGIN` shows `Joined`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-13` | Profile Photo Upload | Live | On `Basic Details`; a small image file. | 1. Click `Upload photo` and choose the image.<br>2. Save and reopen the profile. | Photo is saved and shown. **Known issues:** no crop or adjust for camera photos, `Existing Files` shows `No files found.`, and there is an unnecessary video record button (`SD-567`, `SD-568`, `SD-572`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-14` | Staff Detail Drawer | Live | Staff member with attendance, leave, and payroll data. | 1. Open `/staff?staff=<id>` for that person.<br>2. Open each tab. | Drawer has 5 tabs: `Overview`, `Insights`, `Attendance`, `Leaves`, `Payroll`. Each shows data for the selected person. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-15` | Roles Viewer | Live | `Admin` on `/staff/roles`. | 1. Check the role list and level legend.<br>2. Open `Admin`, then `Manager`. | 8 system roles; legend is `View`, `Manage`, `Full`. `Admin` has 51 modules, all `Full`, in 13 regions. `Manager` has 44 modules (9 `View`, 35 `Manage`) and lacks `Offers`, `Coupons`, `Campaigns`, `SMS`, `WhatsApp`, `Branch Settings`, and `Billing & Invoices`. Page is read-only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-16` | Apply for Leave | Live | `Admin` or `Manager` with leave balance and no leave on the test date. | 1. Open `/staff/leaves` and click `Apply for leave`.<br>2. Select `Casual leave` and one date.<br>3. Check the live balance preview and submit.<br>4. Check `My leaves` and `Requests`. | Preview updates before submission. A 1-day `Pending` request appears in both tabs. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/staffleave/sltc1-staffleave.spec.js` covers the full flow for `Admin` and `Manager`, but not the balance figures) |
| `TC-STAFF-POS-17` | Cancel Own Pending Leave | Derived | User has a `Pending` leave request. | 1. Open `My leaves`.<br>2. Withdraw the pending request and confirm. | Request is no longer `Pending` and appears as `Cancelled`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/staffleave/sltc1-staffleave.spec.js`) |
| `TC-STAFF-POS-18` | Add Leave for Staff | Live | `Admin`; throwaway staff member. | 1. On `/staff/leaves`, click `Add leave for staff`.<br>2. Select the person, leave type, and date, then save.<br>3. Check `Requests` and `Balances`. | Leave is recorded for the selected person, not for the `Admin`. Its starting status is not documented; record it (see Open Question 6). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-19` | Approve or Reject Leave | Live | Two `Pending` requests from throwaway staff. | 1. Open `Overview` and find `Needs your action`.<br>2. Click `Approve` on one request and `Reject` on the other.<br>3. Filter `Requests` by `Approved` and `Rejected`. | Both requests leave `Needs your action` and appear under the matching status. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-20` | Leaves Workspace Tabs | Live | `Admin`; leave data in several statuses. | 1. Open `Overview`, `Requests`, `Calendar`, `Balances`, `Leave types`, and `My leaves`.<br>2. In `Requests`, use each status filter.<br>3. In `Balances`, change `Year` and click `Export CSV`. | All 6 tabs load. `Overview` shows KPIs and `Who’s away this week`. Filters are `Pending`, `Approved`, `Rejected`, `Cancelled`. `Calendar` shows a monthly matrix. The CSV matches the selected year. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-21` | Default Leave Types | Live | `Admin`; default leave policy unchanged. | 1. Open `Leave types`.<br>2. Check each type and its available actions. Do not remove a type in a shared workspace. | `Casual leave`: 6 days, paid, protected. `Unpaid leave`: no limit, protected. `Sick leave`: 14 days, paid, removable. Half-days are enabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-22` | Monthly Payroll & Breakdown | Live | `Admin`; staff with and without a salary. | 1. Open `/staff/payroll` and change the month.<br>2. Check the KPIs and the without-salary link.<br>3. Open one person's breakdown. | Page shows the `Draft` badge, `Net pay`, `Paid`, `Still to pay`, and `PT sessions`. The link count matches staff with no salary. Breakdown shows `Attendance`, `Earnings`, `Deductions`, and `Adjust this month`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-23` | Adjust Monthly Pay | Live | Disposable workspace; draft month; one salaried person. | 1. Open the breakdown and note the net pay.<br>2. Enter a `Bonus`, `Salary advance`, `Other deduction`, `Absent days fix`, and `Note on payslip`, one at a time. | Bonus increases net pay; the advance and other deduction reduce it. The absence fix updates absent days. The note appears on the payslip. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-24` | Recalculate, Export & Print | Live | Disposable workspace; draft payroll month. | 1. Open `More payroll actions` and run `Recalculate`.<br>2. Run `Export CSV`.<br>3. Open a breakdown and click `Print payslip`. | Figures refresh without duplicate people. CSV and payslip match the amounts on screen. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-25` | Approve & Send Payslips | Live / Derived | Disposable workspace; throwaway mailboxes. **May send real messages; no undo is documented.** | 1. Review the draft month.<br>2. Click `Approve and send payslips` and confirm if asked.<br>3. Sign in as a staff member and open `/me?view=payslips`. | Month is no longer a draft. Each person sees only their own payslip, with matching amounts. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-26` | Salary List | Live | `Admin`; staff with different pay methods. | 1. Open `/staff/payroll/salaries`.<br>2. Compare two rows with the saved profiles. | Columns are `STAFF`, `SALARY`, `PAY TO`, and `PROFILE`. Values match the profiles. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-POS-27` | My Attendance & My Payslips | Live | Signed-in staff member with attendance and a sent payslip. | 1. Open `/me?view=attendance`.<br>2. Open `/me?view=payslips`. | Both views load and show only the signed-in person's records. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Validation & Access Control)

**Goal:** Verify validation, seat limits, and role restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-NEG-01` | Missing Required Fields | Live / Legacy | On `/staff?profile=new`. | 1. Leave `Name` empty and try to continue.<br>2. Repeat with `Phone` empty, then with no `Role`. | Each attempt is blocked, the field is marked, and no staff record is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-02` | Invalid Phone Length | Live | On `Basic Details` with a valid name and role. | 1. Try phone numbers with 7, 8, 9, and 11 digits. | Every value is blocked with `Phone must be exactly 10 digits`. **Known defect `SD-576`:** 8- and 9-digit numbers are accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-03` | Invalid Staff Email | Legacy | On `Basic Details` with the login invite checked. | 1. Enter `staff#domain.com`, then `user@`, in `Email Address`.<br>2. Try to continue. | Submission is blocked with an email validation message. No invite is sent. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-04` | Duplicate Staff Email or Phone | Derived | A throwaway staff member exists. | 1. Add another person with the same email.<br>2. Repeat with the same phone number. | Record whether each duplicate is blocked. *(The spec defines no duplicate rule or message; see Open Question 5.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-05` | Staff Cannot Raise Own Access | Legacy | Throwaway non-`Admin` staff account. | 1. Look for any control to edit your own role or access.<br>2. With developer help, send a direct update to your own access overrides. | No control is available and the direct update is denied. Access does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-06` | Whitespace-Only Name | Live | On `Basic Details` with a valid phone and role. | 1. Enter only spaces in `Name`.<br>2. Try to save. | Name should be rejected as empty. **Known defect:** it is accepted and creates a profile titled `’s Profile`. Delete the test record. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-07` | Seat Limit Reached on Growth Plan | Live | Growth Plan test workspace with 9 non-archived staff. | 1. Add the 10th staff member.<br>2. Check `Add Staff`. | `Add Staff` becomes disabled. **Known UX issue:** no tooltip or banner explains why. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-08` | Removed & Restricted Routes | Live | Signed in as `Admin`. | 1. Open `/roles`.<br>2. Open `/departments`.<br>3. Open `/users`. | `/roles` and `/departments` show no module data and return a raw 404 page (known defect). `/users` redirects to `/unauthorized`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-09` | Non-Admin Roles Cannot Manage Staff | Derived | Signed in as `Manager`, `Receptionist`, or `Trainer`. | 1. Open `/staff`.<br>2. Look for `Add Staff`, the `ACTIONS` column, `Edit`, and `more`. | Staff list is visible but none of these controls are shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/staffpermission/stc1-stafffullpermission.spec.js`, `tests/staffpermission/stc2-staffmanagepermission.spec.js`) |
| `TC-STAFF-NEG-10` | Receptionist & Trainer Blocked from Leaves Workspace | Derived | Signed in as `Receptionist` or `Trainer`. | 1. Open `/staff` and look for `Apply for leave`.<br>2. Open `/staff/leaves` directly. | `Apply for leave` is hidden. Direct access is blocked and no leave data is shown. (See Open Question 2.) | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/staffleave/sltc1-staffleave.spec.js`) |
| `TC-STAFF-NEG-11` | Permission Error When Saving Salary Details | Live | `Admin`; throwaway staff member at step `salary`. | 1. Enter `Sales incentive %` and save.<br>2. Repeat with `Commission on services`.<br>3. Repeat with `Casual leave` and `Sick leave` quotas. | Each value should save. **Known defects `SD-578`, `SD-579`:** `Missing or insufficient permissions.` is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-12` | Invalid Values in Salary Details | Live | Throwaway staff member at step `salary`. | 1. Enter `366` in `Casual leave`.<br>2. Enter `-1` in `Sick leave`.<br>3. Correct both values. | `Save and Continue` is disabled while a value is invalid and enabled after correction. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-13` | Invalid Values in Personal Details | Live | Throwaway staff member at step `personal`. | 1. Enter invalid values in `PAN`, `Personal email`, and `PIN code`.<br>2. Click `Save and Continue`. | Button stays enabled. Validation runs on click and the wizard does not continue. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-14` | Blank or Duplicate PAN | Live | Two throwaway staff members; dummy PAN values. | 1. Save `PAN` with only spaces.<br>2. Save the same PAN for both people. | Both should be rejected. **Known defects `SD-583`, `SD-584`:** both are accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-NEG-15` | Payroll Access by Role | Derived | Signed in as each non-`Admin` role. | 1. Open `/staff/payroll` directly.<br>2. Open `/staff/payroll/salaries` directly. | Other people's pay is hidden from roles without payroll access. Record the result per role (see Open Question 4). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & State)

**Goal:** Verify limits, state changes, and known discrepancies.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-EDGE-01` | Very Long Name & Email | Live | On `/staff?profile=new`. | 1. Enter more than 250 characters in `Name` and `Email Address`.<br>2. Save and open the Staff Detail Drawer. | Input should be limited or displayed without breaking the layout. **Known defect `SD-577`:** it is accepted and overflows or wraps in the drawer. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-02` | Rapid Role Changes Before Saving | Derived | Editing a throwaway staff member. | 1. Change `Role` several times quickly.<br>2. Save immediately and reopen the profile. | Only the last selected role is saved. *(The old permission checkboxes do not exist in the live UI.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-03` | Special Characters in Search | Derived | On `/staff`. | 1. Search for `🏋️`, `' OR 1=1--`, and `<script>alert(1)</script>`. | Text is treated as plain search text. No script runs and no error appears. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-04` | Inactive or Archived Trainer Assignment | Derived | One inactive and one archived throwaway trainer. | 1. Try to assign each trainer to a member or service. | Record whether each trainer can be selected. *(The spec defines no rule or warning; see Open Question 3.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-05` | Role Change During an Active Session | Legacy | Throwaway staff account is signed in and linked. | 1. In another session, an `Admin` changes the person's role.<br>2. Staff member opens a page the new role does not include. | New access applies without a manual sign-out. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-06` | Unchecked Login Invite Keeps Email | Live | On `/staff?profile=new`. | 1. Check the login invite and type an email.<br>2. Uncheck the login invite and finish the wizard.<br>3. Reopen the profile. | No invite is sent. **Known defect:** the typed email is still saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-07` | Leave Quota Boundaries | Live | Throwaway staff member at step `salary`. | 1. Set both quotas to `0`.<br>2. Set both quotas to `365`. | Both pairs pass validation. **Known gap `SD-579`:** there is no combined cap, so 730 days can be entered. Saving may fail (`TC-STAFF-NEG-11`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-08` | Bank Account Number Boundaries | Live | At step `payment` with `Bank transfer` selected; dummy data. | 1. Try 5, 6, 20, and 21 digits. | 6 and 20 digits are accepted. 5 and 21 digits are rejected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-09` | Admin's Own Row | Live | Signed in as `Admin` on `/staff`. | 1. Find your own row and check its actions. | Only `Edit` is shown. There is no `more` menu, so you cannot archive yourself. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-10` | Archiving Frees a Seat | Live / Derived | Growth Plan test workspace with 10 non-archived staff. | 1. Archive one throwaway person and check `Add Staff`.<br>2. Add a new person to reach 10 again.<br>3. Try to restore the archived person. | `Add Staff` is enabled after archiving and disabled again at 10. Restoring should not exceed the limit; record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-11` | Seat Limit on Each Plan | Live | Test workspace on each plan. **Do not buy a plan for this test.** | 1. Check the staff limit on `/billing-invoice` or `/pricing`.<br>2. Add staff up to the limit. | Limits are `Free` 1, `Basic` 5, `Growth` 10, `Max` unlimited. The app enforces the displayed limit. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-12` | Half-Day Leave | Live / Derived | User with `Casual leave` balance. | 1. Apply for a half day.<br>2. Check the balance preview and the saved request.<br>3. Cancel the request. | Preview and request count half a day, not a full day. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-13` | Overlapping or Excess Leave | Derived | User has a `Pending` leave request. | 1. Apply for leave on the same date.<br>2. Apply for more `Casual leave` days than the balance. | Overlapping request is blocked. Record how the excess request is handled (see Open Question 6). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-14` | PT Sessions Missing from Earnings | Live | Person with PT sessions in the payroll month. | 1. Note the PT count in the payroll row.<br>2. Open the breakdown and check `Earnings`. | PT pay should be listed or its absence explained. **Known discrepancy:** the row showed `2 PT` with no PT pay line. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-15` | Turn Off Payroll | Live / Derived | Disposable workspace only. | 1. Open `More payroll actions` → `Turn off payroll`.<br>2. Confirm if asked, then reload `/staff/payroll`. | Payroll is turned off. Record what happens to salaries and the draft, and how payroll is turned on again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-STAFF-EDGE-16` | Staff Belong to One Branch | Live / Legacy | `Admin` with two branches. | 1. Add a throwaway person in branch A.<br>2. Switch to branch B and search for that person. | Person is listed in branch A only. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| `SD-567`, `SD-568`, `SD-572` | Photo upload lacks crop/adjust, shows no existing files, and has an unnecessary video button. | `TC-STAFF-POS-13` | - [ ] |
| `SD-576` | 8- and 9-digit phone numbers are accepted. | `TC-STAFF-NEG-02` | - [ ] |
| `SD-577` | Names and emails over 250 characters break the drawer layout. | `TC-STAFF-EDGE-01` | - [ ] |
| `SD-578` | `Admin` cannot save sales incentives or service commissions. | `TC-STAFF-NEG-11` | - [ ] |
| `SD-579` | `Admin` cannot save leave quotas; quotas have no combined cap. | `TC-STAFF-NEG-11`, `TC-STAFF-EDGE-07` | - [ ] |
| `SD-580` | Request to remove `Per day` from salary details. | `TC-STAFF-POS-10` | - [ ] |
| `SD-581`, `SD-582` | Professional Tax is entered by hand per month. No country, state, or financial year selection and no automatic slab calculation. | `TC-STAFF-POS-10` | - [ ] |
| `SD-583`, `SD-584` | PAN accepts blank spaces and duplicates. There is no Aadhaar field. | `TC-STAFF-NEG-14` | - [ ] |
| Blank name | A name made only of spaces is accepted. | `TC-STAFF-NEG-06` | - [ ] |
| Unchecked invite | The typed email is saved even when the invite is unchecked. | `TC-STAFF-EDGE-06` | - [ ] |
| Silent seat limit | `Add Staff` is disabled with no explanation. | `TC-STAFF-NEG-07` | - [ ] |
| Raw 404 page | `/roles` and `/departments` show a raw 404 page. | `TC-STAFF-NEG-08` | - [ ] |
| Role viewer gaps | `Diet Plans` and `Assigned Diets` are missing under `TRAINING`. `Manager` shows `View` on `Leaves` although its description says managers approve leaves. | `TC-STAFF-POS-15` | - [ ] |
| PT pay missing | Payroll row shows PT sessions but `Earnings` has no PT line. | `TC-STAFF-EDGE-14` | - [ ] |
| Inconsistent validation | Step 2 disables `Save and Continue`; step 3 validates on click. | `TC-STAFF-NEG-12`, `TC-STAFF-NEG-13` | - [ ] |

### Open Questions for the Product Team
1. **Staff screen design:** Existing Playwright tests expect a single `Create Staff` dialog, a `Staff Roles` view card, and `Delete staff` on active rows. The spec describes a 4-step wizard, the views `Staff`, `Leaves`, `Payroll`, and `Archive` before `Delete permanently`. Is the old design still used for any plan or branch? (`TC-STAFF-POS-01`, `POS-02`, `POS-06`, `POS-08`)
2. **Access for non-Admin roles:** Tests expect `Manager`, `Receptionist`, and `Trainer` to see the full staff list, and block `Receptionist` and `Trainer` from `/staff/leaves`. The spec says staff read only their own record and can use `My leaves`. Which is correct, and where do these two roles apply for leave? (`TC-STAFF-NEG-09`, `NEG-10`)
3. **Inactive staff:** Should `Inactive` or `Archived` block sign-in and trainer assignment? (`TC-STAFF-POS-05`, `TC-STAFF-EDGE-04`)
4. **Leave and payroll rights:** Can a `Manager` approve leave, and which roles can view or run payroll? (`TC-STAFF-POS-19`, `TC-STAFF-NEG-15`)
5. **Duplicates and messages:** Should duplicate email or phone be blocked? What is the approved wording for missing name, invalid email, PAN, and account number? (`TC-STAFF-NEG-01`, `NEG-03`, `NEG-04`, `NEG-13`)
6. **Leave rules:** Are past dates allowed? What happens when a request exceeds the balance? Is leave added by an `Admin` approved automatically? (`TC-STAFF-POS-18`, `TC-STAFF-EDGE-13`)
7. **Payslip delivery:** Are payslips emailed or only shown in `/me?view=payslips`? The Notifications spec says no email channel exists. Can an approved month be reopened? (`TC-STAFF-POS-25`)
8. **Seat counting:** Is the staff limit counted per branch or for the whole workspace? (`TC-STAFF-NEG-07`, `TC-STAFF-EDGE-11`)

---

## 5. Playwright Automation Guidelines: Staff & Roles

### Current state
- `tests/staffpermission/stc1-stafffullpermission.spec.js` adds, edits, and deletes staff as `Admin`, and checks that other roles have no staff controls.
- `tests/staffpermission/stc2-staffmanagepermission.spec.js` changes and restores a staff role as `Admin`, and checks restrictions for other roles.
- `tests/staffleave/sltc1-staffleave.spec.js` applies for and withdraws leave as `Admin` and `Manager`, and checks that `Receptionist` and `Trainer` are blocked.
- `tests/api/rbac-endpoints.spec.js` does not prove staff permissions: its role audit only checks values in the test data file.
- Payroll, the wizard steps after `Basic Details`, archive/restore, the Roles viewer, and `/me` have no tests.

### Fix before relying on existing tests
1. **Older UI:** `pages/StaffPage.js` expects a single staff dialog, a `Staff Roles` card, and `Delete staff`. Confirm these against the live UI and update the page object.
2. **Seat use:** Each `Admin` run of the `stc1` test leaves one extra staff member per branch. Repeated runs can reach the seat limit and disable `Add Staff`. Add cleanup.
3. **Fixed leave date:** The leave test always uses 21 Dec 2026, which is now in the past. Use a future working day.
4. **Shared accounts:** The `stc2` test prefers staff without a test login, but can fall back to a shared role account. Use a dedicated throwaway person.

### Guidelines
1. **Page Objects:** Extend `StaffPage.js` with the 4-step wizard and archive actions. Add separate page objects for payroll and the Roles viewer.
2. **Sessions:** Use `authenticateSession()` from `tests/support/auth-helper.js`.
3. **Test data:** Use unique names and phone numbers, and remove created staff in a `finally` block.
4. **Role rules:** Keep expected access in `tests/data/permissions-matrix.js`. Update it once Open Questions 2 and 4 are answered.
5. **Known defects:** Assert the correct behavior and link the Jira ticket. Do not assert the defect as the expected result.
6. **Do not automate on shared data:** `Approve and send payslips`, `Turn off payroll`, and login invites.

### Suggested automation order
1. `TC-STAFF-POS-01`, `POS-06`, `POS-07`, `POS-08` — bring existing coverage in line with the live UI
2. `TC-STAFF-NEG-01`, `NEG-02`, `NEG-06`, `NEG-12`, `NEG-13`, `TC-STAFF-EDGE-08` — wizard validation
3. `TC-STAFF-POS-09`, `POS-15`, `POS-21`, `TC-STAFF-NEG-08`, `TC-STAFF-EDGE-09` — read-only checks
4. `TC-STAFF-POS-19`, `POS-20`, `POS-22`, `POS-26`, `TC-STAFF-NEG-15` — leaves and payroll

### Execution Commands
```bash
# Staff add, edit, delete, and role change (creates real staff records)
npx playwright test tests/staffpermission --project=all-branches

# Staff leave
npx playwright test tests/staffleave --project=all-branches

# Role restriction checks only
npx playwright test tests/staffpermission tests/staffleave --project=all-branches --grep "@rbac-restriction"
```

> Shortcut: `npm run test:staff` runs the staff permission and leave tests.
