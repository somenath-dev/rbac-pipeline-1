# 03 — Members Manual & Automation QA Checklist

This checklist translates the ScoreFit Members business specification (`docs/business-specification/03-members.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/members`, `/members/:id`, `/members/community`, `/member-settings`
- **Coverage**: Directory, Status Tabs, `Sort & filter`, Create/Edit/Delete Member, Member Detail (9 tabs), AI Insights, Pause, Community, Member Settings, Derived Status, App Linking, and Role Permissions.
- **Test data**: Use throwaway members for create, edit, pause, and delete tests. `Send on WhatsApp`, `WhatsApp`, and `Call` can reach real people, so use only a phone number you own.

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

**Goal:** Verify the directory, member lifecycle, member detail, pause, and settings for valid users and data.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-POS-01` | Create Valid Member Profile | Live | `Admin` on `/members`; unused 10-digit phone. | 1. Click `Add Member`.<br>2. Enter `Name` and `Phone`, and select a `Gender`.<br>3. Submit the `Create Member` form.<br>4. Search for the member. | Form closes. The member appears in the directory with the entered name and phone and a member code. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc1-create-1-member-each.spec.js` creates members as Admin, Manager, and Receptionist in 3 branches, but asserts only that the form closes) |
| `TC-MEM-POS-02` | Derived Status: `Active` After Membership Sale | Legacy | Throwaway member with no plan and `Inactive` status. Creates a real sale record. | 1. Click `Sell` on the member's row.<br>2. Sell a membership that starts today.<br>3. Return to `/members` and search for the member. | Status changes from `Inactive` to `Active` without a manual status edit. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` sells a membership and asserts `Active`; it does not assert the status before the sale) |
| `TC-MEM-POS-03` | Edit Member Profile Details | Live / Derived | Throwaway member. | 1. Open the row `more` menu and click `Edit`.<br>2. Change name, phone, gender, address, `Emergency Contact`, and `Notes`.<br>3. Save.<br>4. Reload and open `Overview`. | All changes are saved and still shown after reload. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc2-edit-same-member.spec.js` edits name, phone, and gender; asserts name and phone in the table) |
| `TC-MEM-POS-04` | Member Search and Status Filter | Live / Derived | Members with different statuses exist. | 1. Search by name, then by phone.<br>2. Clear the search.<br>3. Select the `Active` tab. | Search returns only matching members. The `Active` tab shows only `Active` members. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc2-edit-same-member.spec.js` searches by name and finds the row) |
| `TC-MEM-POS-05` | Member Directory Export | Legacy | User with `members:*` permission; members exist. | 1. On `/members`, locate the export action.<br>2. Export and open the file. | Exported members match the directory. *(The spec lists export as a permission but gives no UI location or file format; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` (`exportMembers()` in `MembersPage.js` is not used by a test) |
| `TC-MEM-POS-06` | Complete Member Journey | Live / Legacy | `Admin`; a membership plan exists. Creates a real sale record. | 1. Create a member.<br>2. Click `Sell` and sell a membership.<br>3. Open Member Detail → `Subscriptions`.<br>4. Check the directory row. | `Subscriptions` shows the new membership. The row shows the plan, an expiry, and `Active`. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc1-create-1-member-each.spec.js` and `tests/posmanagement/postc1-salemembership.spec.js` cover create and sell separately) |
| `TC-MEM-POS-07` | Member Photo Upload | Live / Derived | Create or edit form is open. | 1. Click `Tap to add photo` and choose an image.<br>2. Save.<br>3. Reopen the member. | Photo is saved and shown for the member. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-08` | Directory Columns | Live | On `/members`. | 1. Check all columns, scrolling right if needed. | Columns are `MEMBER`, `AI INSIGHTS`, `STATUS`, `PLAN`, `LAST VISIT`, `EXPIRY`, and `ACTIONS`. `MEMBER` shows name, member code, and phone. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-09` | `Members` / `Community` Switcher | Live | On `/members`. | 1. Check both switcher options.<br>2. Select `Community`.<br>3. Select `Members`. | `Members` reads `Directory, profiles and status.`; `Community` reads `Posts, leaderboard and badges.` and opens `/members/community` with `Posts` and `Community Members`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-10` | Status Filter Tabs | Live | Members of every status exist. | 1. Select `All`, `Active`, `Inactive`, and `Expired` in turn. | Each tab shows a count and only members with that status. | - [ ] Pass<br>- [ ] Fail | `Pending` (`selectStatusTab()` in `MembersPage.js`) |
| `TC-MEM-POS-11` | Sort Options | Live | On `/members`. | 1. Open `Sort & filter`.<br>2. Check the default.<br>3. Apply each sort option. | Default is `Needs attention first`. Other options: `Ending soonest`, `Ending last`, `Visited recently`, `Away the longest`, `Newest joined`, `Oldest joined`, `Name A–Z`, `Member code`, `No sort`. Row order matches each choice. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-12` | Filter Options | Live | On `/members`; at least one tagged member. | 1. Open `Sort & filter`.<br>2. Apply each `Membership ends`, `Last visit`, and `Tags` option. | `Membership ends`: `Any end date`, `Ends in 7 days`, `Ends in 30 days`, `Ended in last 30 days`, `No plan`. `Last visit`: `Any last visit`, `Came this week`, `Away 2+ weeks`, `Away 1+ month`, `Never came`. `Tags`: `All tags` plus existing tags. Rows match the filter. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-13` | Row Quick Actions | Live | Test member whose phone number you own. | 1. Check the `ACTIONS` cell.<br>2. Click `Sell` and close it.<br>3. Click `WhatsApp`, then `Call`. | `Sell`, `WhatsApp`, `Call`, and `more` are shown. Each opens for the correct member. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` asserts that `Sell` opens for the correct member) |
| `TC-MEM-POS-14` | `Renew` on Expired Rows | Live | One `Expired` and one `Active` member. | 1. Compare the `ACTIONS` cells. | `Renew` is shown on the expired row. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-15` | Row `more` Menu | Live | `Admin` on `/members`. | 1. Open the `more` menu on a row. | Menu shows `Edit`, `Assign Workout`, `Assign Yoga Session`, `Assign Cardio Session`, and `Delete member`. It has no `Assign Diet` and no `Suspend`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-16` | Create Member Form: Fields & Defaults | Live | On `/members`. | 1. Click `Add Member`.<br>2. Check all sections without submitting. | `Join Date` is today. `Phone` shows `+91 (India)` and `10-digit mobile number`. Options: `Gender` `Male` / `Female` / `Other`; `Height` `Centimeters` / `Feet and inches`; `Country` `India` / `Other`. Guardian, emergency, `Notes`, and `Additional details` are present. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-17` | Create Member with All Optional Fields | Live / Derived | Throwaway data. | 1. Fill every field, including tags, height, weight, address, guardian, and notes.<br>2. Submit.<br>3. Open `Overview`. | Every value is saved and shown in the matching `Overview` section. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-18` | Custom Field from Member Settings | Live | `Admin`. Changes the form for the whole workspace; remove the field afterwards. | 1. On `/member-settings`, add a custom field.<br>2. Open the `Create Member` form.<br>3. Save a member with a value. | The field appears under `Additional details`. Its value is shown on the member's `Overview`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-19` | Member Detail: 9 Tabs | Live | Existing member. | 1. Click a member name to open the drawer.<br>2. Open the same member at `/members/:id`.<br>3. Open every tab in both views. | `Insights` opens by default. Other tabs: `Overview`, `Attendance`, `Orders`, `Payments`, `Subscriptions`, `Session Plans`, `Facilities`, `Trainings`. All load. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc4-assigned-training.spec.js` and `tests/posmanagement/postc1-saleserviceplan.spec.js` open `Trainings` and `Session Plans` in the drawer only) |
| `TC-MEM-POS-20` | Member Detail Header & Footer | Live | Member Detail is open. | 1. Check the header and footer. | Header shows `MEMBERSHIP`, `LAST VISIT`, and `Edit member`. Footer shows `Sell`, `Pause`, `WhatsApp`, and `Call`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-21` | `Insights` Tab Content | Live | Member with visit and payment history. | 1. Open `Insights`.<br>2. Review each block.<br>3. Ask a question in the AI chat. | Shows activity chips, `Today's report` with a risk score, risk factors, `Usual visit times`, `Suggested action`, a drafted message, and an AI chat that answers about this member. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-22` | AI-Drafted WhatsApp Message | Live | `Insights` is open for a member whose phone number you own. | 1. Click `Copy` and paste elsewhere.<br>2. Click `Rewrite`.<br>3. Click `Send on WhatsApp`. | `Copy` copies the draft. `Rewrite` changes it. `Send on WhatsApp` opens WhatsApp with the draft for the correct number. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-23` | `Overview` Tab Content | Live | Member with a full profile. | 1. Open `Overview`. | Shows `Age`, `Height`, `Weight`, and `BMI`, plus `PERSONAL`, `CONTACT & ADDRESS`, `EMERGENCY & GUARDIAN`, `NOTES & TAGS`, `ADDITIONAL DETAILS`, and `Pause history`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-24` | Pause Member Items | Live / Legacy | Throwaway member with one active subscription only. | 1. Open Member Detail and click `Pause`.<br>2. Set `Start date` to today, a number of days, and a `Reason`.<br>3. Select the item and confirm. | `Maximum reactivation date` is shown before confirming. The item is paused, `Pause history` shows the pause, and status becomes `Inactive`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-25` | Reactivate Paused Items | Legacy | Throwaway member paused in `TC-MEM-POS-24`; note the original end date. | 1. Reactivate the paused item.<br>2. Compare the end dates. | Status returns to `Active`. End date moves out by the days actually paused, counting both the start and reactivation days, up to the maximum. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-26` | Delete Member as `Admin` | Live / Legacy | Throwaway member with no active plan. | 1. Open the row `more` menu and click `Delete member`.<br>2. Confirm.<br>3. Search for the member. | Member no longer appears in the directory. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc3-delete-same-member.spec.js`) |
| `TC-MEM-POS-27` | Assign Training from the `Trainings` Tab | Live / Derived | `Active` test member; training plans exist. | 1. Open Member Detail → `Trainings`.<br>2. Assign one item each from `Workouts`, `Yoga`, `Cardio`, and `Diet`. | Each item is listed as assigned to the member. *(Assignment rules are in checklist 20.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc4-assigned-training.spec.js` as Admin, Manager, and Trainer) |
| `TC-MEM-POS-28` | Assign Training from the Row Menu | Live / Derived | `Active` test member; training plans exist. | 1. From the `more` menu, use `Assign Workout`, `Assign Yoga Session`, and `Assign Cardio Session` in turn.<br>2. Open the member's `Trainings` tab. | Each assignment opens for the correct member and is then listed under `Trainings`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-29` | Purchased Service in `Session Plans` | Live / Legacy | Test member; a service plan exists. Creates a real sale record. | 1. Click `Sell` and sell a service plan.<br>2. Open Member Detail → `Session Plans`. | The purchased service is listed as active. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-saleserviceplan.spec.js`) |
| `TC-MEM-POS-30` | Member Settings Page | Live | Signed in as `Admin`. | 1. Open `/member-settings`.<br>2. Open the join QR link. | Shows pause configuration (`1–90` days), the join QR, and the custom fields builder. The QR link uses `/share?type=join` with the current workspace and branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-POS-31` | Link Member to the Mobile App | Live / Legacy | Member app user whose phone matches an unlinked CRM member. | 1. Scan the join QR and give consent.<br>2. Check the member in the CRM. | Directory shows the `Mobile app linked` icon. `Overview` shows `Mobile app: Linked`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Verify form validation, pause limits, plan limits, and role restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-NEG-01` | Phone Number with 9 Digits | Live | `Create Member` form is open; throwaway data. | 1. Enter a name and `987654321` as `Phone`.<br>2. Submit. | Creation should be blocked. **Known defect `SD-566`:** the 9-digit number is currently saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-02` | Phone Number with 11 Digits | Derived | `Create Member` form is open. | 1. Enter a name and `98765432100` as `Phone`.<br>2. Submit. | An 11-digit number is not saved. The field either stops at 10 digits or blocks submission. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-03` | Duplicate Member Phone Number | Derived | A member with the phone number exists in the branch. | 1. Create a second member with the same phone. | Record actual behavior. *(The spec has no duplicate rule; see Open Question 3.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-04` | Future Date of Birth | Derived | `Create Member` form is open. | 1. Set `Date of Birth` to tomorrow.<br>2. Submit. | A future date cannot be selected or saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-05` | Missing `Name` or `Phone` | Live | `Create Member` form is open. | 1. Submit with both blank.<br>2. Submit with only `Name`.<br>3. Submit with only `Phone`. | Every attempt is blocked and the missing required field is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-06` | Invalid Email Format | Legacy | `Create Member` form is open with valid name and phone. | 1. Enter `member#domain.com` as `Email` and submit.<br>2. Clear `Email` and submit. | The invalid email is blocked. A blank email is accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-07` | Whitespace-Only Name | Derived | `Create Member` form is open. | 1. Enter only spaces as `Name` and a valid phone.<br>2. Submit. | Submission is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-08` | `Emergency Contact` with 9 Digits | Live | `Create Member` form is open; throwaway data. | 1. Enter valid `Name` and `Phone`.<br>2. Enter a 9-digit `Emergency Contact`.<br>3. Submit. | Creation should be blocked. **Known defect `SD-566`:** the 9-digit number is currently saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-09` | Weight Outside `5–400 kg` | Live | `Create Member` form is open. | 1. Try `Weight` values `4` and `401`. | Both are rejected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-10` | Pause Without a Reason | Live | `Pause member items` dialog is open. | 1. Fill all fields except `Reason`.<br>2. Try to confirm. | Pause is blocked and `Reason` is indicated as required. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-11` | Pause Days Outside the Limit | Live / Legacy | `Pause member items` dialog is open; policy is `1–90` days. | 1. Try `0` days.<br>2. Try `91` days. | Both are rejected and nothing is paused. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-12` | Pause With No Item Selected | Derived | `Pause member items` dialog is open. | 1. Uncheck every item.<br>2. Fill the other fields and try to confirm. | Pause is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-13` | Trainer Cannot Add Members | Derived | Signed in as Trainer. | 1. Open `/members`.<br>2. Open `/members/new` directly. | `Add Member` is not shown and the user does not stay on `/members/new`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc1-create-1-member-each.spec.js`) |
| `TC-MEM-NEG-14` | Trainer Cannot Edit Members | Derived | Signed in as Trainer. | 1. Check a member row and its `more` menu, if shown. | No `Edit` action is available. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc2-edit-same-member.spec.js`) |
| `TC-MEM-NEG-15` | Manager, Receptionist, and Trainer Cannot Delete Members | Derived | Signed in as each role in turn. | 1. Check a member row and its `more` menu, if shown. | No `Delete member` action is available. *(The spec permission matrix differs; see Open Question 5.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc3-delete-same-member.spec.js`) |
| `TC-MEM-NEG-16` | Trainer Cannot Sell | Derived | Signed in as Trainer. | 1. Check a member row.<br>2. Open Member Detail. | `Sell` is not shown in either place. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`, `tests/posmanagement/postc1-saleserviceplan.spec.js`) |
| `TC-MEM-NEG-17` | Receptionist Cannot Use `Trainings` | Derived | Signed in as Receptionist. | 1. Open an `Active` member's detail drawer.<br>2. Scroll the tab list to the end. | `Trainings` is hidden or disabled. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc4-assigned-training.spec.js`) |
| `TC-MEM-NEG-18` | Member Limit Reached | Live (limits) / Legacy (blocking) | Dedicated test workspace at its plan limit, e.g. `Free` with 50 members. | 1. Create one more member. | Creation is denied and the member count does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-19` | No Manual Status Change | Live / Legacy | Signed in as `Admin`. | 1. Check the create form, edit form, row menu, and Member Detail header and footer. | No control sets `Active`, `Inactive`, or `Expired`, and no `Suspend` action exists. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-20` | App Link with a Different Phone | Legacy | Member app account whose phone differs from the CRM member's. | 1. Try to link the account to the member. | Linking is refused (`permission-denied`) and the member stays unlinked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-NEG-21` | App Link to an Already Linked Member | Legacy | Member already linked to another app account. | 1. Try to link a second account. | Linking is refused (`failed-precondition`) and the first link remains. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Security)

**Goal:** Verify boundary values, status rules, rapid interactions, data isolation, and unusual input.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-EDGE-01` | Leap Year Date of Birth | Derived | `Create Member` form is open. | 1. Set `Date of Birth` to `29/02/2000`.<br>2. Save and open `Overview`. | The same date is saved, with a correct `Age`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-02` | Very Old Date of Birth | Derived | `Create Member` form is open. | 1. Set `Date of Birth` to `01/01/1900`.<br>2. Submit. | The date is either rejected with a message or saved with a correct `Age`. The page does not break. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-03` | Status Changes to `Expired` | Legacy | Test member whose only plan ends today. | 1. Check the status after the plan has expired. | Status changes from `Active` to `Expired`, not `Inactive`, because the member had a plan before. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-04` | Bulk Member Import | Legacy | Dedicated test workspace; file with valid and invalid rows. | 1. Locate the import action.<br>2. Import the file. | Record how valid and invalid rows are handled. *(The spec names a bulk import service but defines no UI, file format, or row limit; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-05` | Workspace and Branch Data Isolation | Legacy | Members exist in two workspaces and in two branches. | 1. As a user of workspace A, open `/members/:id` with a member ID from workspace B.<br>2. As branch-specific staff, open a member ID from another branch. | No data for the other member is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-06` | Rapid Double-Click on Submit | Derived | Valid details in the `Create Member` form. | 1. Click the submit button several times rapidly.<br>2. Search for the member. | Only one member is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-07` | Script Input in Text Fields | Derived | Throwaway member. | 1. Enter `<script>alert('xss')</script>` in `Name`, then in `Notes`.<br>2. Save and open the member. | Script never executes. Any accepted value is shown as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-08` | Accented and Non-Latin Names | Derived | Throwaway members. | 1. Create members named `रोहित शर्मा` and `Renée Dupont`.<br>2. Search for each. | Record actual behavior. *(Existing tests assume that names accept only English letters and spaces; see Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-09` | No GST or PIN Code Field | Live | `Create Member` form is open. | 1. Check the address section. | Only `Address`, `Address 2`, `City`, `State`, and `Country` are shown. There is no GST or PIN/postal code field. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-10` | Status Tab Counts Match `All` | Live | On `/members`. | 1. Add the `Active`, `Inactive`, and `Expired` counts.<br>2. Compare with `All`. | Any difference can be explained. **Known discrepancy:** the audit showed `All 94` but the other tabs added up to 85. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-11` | Partial Pause | Live / Legacy | Throwaway member with an active subscription and an active session pack. | 1. Click `Pause`.<br>2. Select only the session pack and confirm. | Only the session pack is paused. The subscription continues and the member stays `Active`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-12` | Pause Length Boundaries | Live / Legacy | Two throwaway members with active plans. | 1. Pause one for `1` day.<br>2. Pause the other for `90` days. | Both are accepted. The start day counts as day 1. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-13` | Pause Submitted Twice | Legacy | Throwaway member with an active plan. | 1. Click confirm in the pause dialog several times rapidly. | One pause is recorded in `Pause history`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-14` | New Member Without a Plan | Legacy | Newly created throwaway member. | 1. Check the status and the `Inactive` tab. | Status is `Inactive`, not `Expired`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-15` | Session-Only Member Status | Legacy | Throwaway member with an active session pack and no subscription; "access requires membership" is off (default). | 1. Check the member's status.<br>2. If the setting can be changed in a test workspace, turn it on and trigger a status update. | Off: status is `Active`. On: status is `Active` only if the session plan allows access during the service; otherwise `Inactive`. The same applies to facility bookings. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-16` | Churn Risk Bands | Live | Members with different risk scores. | 1. Compare scores and labels on `Insights`. | Scores of 70 or more are `High`. Scores from 40 to 69 are `Medium`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-17` | Deleted Member Keeps History | Legacy | Throwaway member with past sales and no active plan. | 1. Note the member's orders and payments.<br>2. Delete the member.<br>3. Check the orders and payments. | Past records remain and the member is gone from the directory. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-18` | Inactivity Nudge | Legacy | App-linked test accounts: (a) `Active`, last visit over 7 days ago, joined over 7 days ago; (b) joined within 7 days. | 1. Wait for the daily 02:00 IST job. | Member (a) receives a push notification. Member (b) does not. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| 9-digit phone accepted (`SD-566`) | `Phone` and `Emergency Contact` save 9 digits despite the `10-digit mobile number` helper text. | `TC-MEM-NEG-01`, `TC-MEM-NEG-08` | - [ ] |
| Status counts do not add up | `All 94` against `Active 22`, `Inactive 48`, `Expired 15` (total 85). | `TC-MEM-EDGE-10` | - [ ] |
| No GST or PIN code field | Fields exist in the older data model but not in the form. | `TC-MEM-EDGE-09` | - [ ] |
| No `Assign Diet` or `Suspend` action | Neither is in the row menu. `Suspend` is also missing from Member Detail. | `TC-MEM-POS-15`, `TC-MEM-NEG-19` | - [ ] |

### Open Questions for the Product Team
1. **Import and export:** Where are they in the UI, which roles can use them, and what are the file formats and limits? `MembersPage.js` looks for both under `More actions`, but the spec does not describe that menu. (`TC-MEM-POS-05`, `TC-MEM-EDGE-04`)
2. **Validation messages:** What is the approved wording for missing name or phone, wrong phone length, invalid email, weight out of range, and pause errors? (`TC-MEM-NEG-01`, `NEG-02`, `NEG-05`, `NEG-06`, `NEG-09` to `NEG-12`)
3. **Duplicate phone:** Can two members in one branch share a phone number? (`TC-MEM-NEG-03`)
4. **Name and birth date rules:** Are names limited to English letters and spaces, as the existing tests assume? What date of birth range is allowed? (`TC-MEM-NEG-04`, `TC-MEM-EDGE-02`, `EDGE-07`, `EDGE-08`)
5. **Who can delete members:** The spec lets staff with `members:*` delete. `tests/data/permissions-matrix.js` allows only Admin. Which is correct? Is delete blocked for a member with an active plan? (`TC-MEM-POS-26`, `TC-MEM-NEG-15`)
6. **Trainer and Receptionist rules:** The spec does not name these roles. The restrictions in `TC-MEM-NEG-13` to `NEG-17` come from the existing tests. Are they approved?
7. **Status count gap:** Which members are in `All` but in no other tab? (`TC-MEM-EDGE-10`)
8. **`Suspended` status:** It exists in the rules but has no UI. How is a member suspended or resumed? (`TC-MEM-NEG-19`)
9. **Pause length:** Is `Maximum reactivation date` based on the days entered in the dialog, or on the workspace maximum? The spec formula uses the maximum. Where in the UI are items reactivated? (`TC-MEM-POS-24`, `POS-25`)
10. **Low risk band:** What label applies to churn scores below 40? (`TC-MEM-EDGE-16`)

---

## 5. Playwright Automation Guidelines: Members

### Current state
- `tests/membermanagement/` covers create (`tc1`), edit (`tc2`), delete (`tc3`), and assigned training (`tc4`) for 4 roles in 3 branches.
- `tests/posmanagement/` covers `Sell` from the directory, the `Active` status after a sale, and the `Session Plans` tab.
- `pages/MembersPage.js` has locators for the directory, form, dialogs, and drawer. It has none for `Sort & filter`, `Insights`, or `Pause`.
- No automated test covers validation errors, pause, insights, community, or member settings.

### Guidelines
1. **Existing data is changed:** `tc2` renames the first member it finds. `tc3` deletes an existing `Inactive` member when one is available. Run them only where this is safe, or change them to create their own member first.
2. **Create assertion:** After submitting in `tc1`, search for the new name and assert the row and phone.
3. **Test names and phones:** Use unique names with letters and spaces only, and unique 10-digit phone numbers.
4. **Known defect tests:** Write `TC-MEM-NEG-01` and `TC-MEM-NEG-08` to expect the correct behavior and mark them with `test.fail()` until `SD-566` is fixed.
5. **Hidden buttons:** `isVisible()` returns immediately and ignores its timeout. Assert that the grid has loaded, then use `await expect(locator).toBeHidden()`.
6. **Counts:** Do not hardcode audit numbers such as `All 94`. Compare counts read from the page.
7. **Status checks:** Assert the status shown in the UI. Status updates run in the background, so use a retrying assertion.
8. **Messages and calls:** Assert the `WhatsApp` and `Call` targets without sending or dialling.

### Suggested automation order
1. `TC-MEM-POS-01`, `POS-03`, `NEG-01`, `NEG-05`, `NEG-08`, `NEG-09` — complete create and edit; validation
2. `TC-MEM-POS-08`, `POS-10`, `POS-11`, `POS-12`, `POS-15`, `POS-19`, `EDGE-09` — directory and detail; read-only
3. `TC-MEM-POS-24`, `NEG-10`, `NEG-11`, `EDGE-11`, `EDGE-12` — pause, with throwaway members

### Execution Commands
```bash
# Optional: save role sessions first (tests also sign in when no cached session exists)
npx playwright test tests/auth.setup.js --project=setup

# Create, edit, delete, and assign training (changes live data)
npx playwright test tests/membermanagement/tc1-create-1-member-each.spec.js --project=all-branches
npx playwright test tests/membermanagement/tc2-edit-same-member.spec.js --project=all-branches
npx playwright test tests/membermanagement/tc3-delete-same-member.spec.js --project=all-branches
npx playwright test tests/membermanagement/tc4-assigned-training.spec.js --project=all-branches

# Role restrictions only (members, training, attendance, and leads)
npx playwright test tests/membermanagement --project=all-branches --grep "@rbac-restriction"
```

> Shortcut: `npm run test:members` runs the create, edit, and delete member tests.
