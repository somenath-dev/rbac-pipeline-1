# 20 — Training Manual & Automation QA Checklist

This checklist translates the ScoreFit Training business specification (`docs/business-specification/20-training.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Training Routes**: `/training/workouts/plans`, `/training/yoga/plans`, `/training/cardio/plans`, `/training/diet/plans`, `/training/diet/assigned`, `/workout-charts/new`, `/yoga-charts/new`, `/cardio-charts/new`, `/diet-charts/new`
- **Service Session Route**: `/sales/services`
- **Calendar Routes**: `/calendar`, `/calendar/events`, `/calendar/public-events`, `/calendar/public-events/new`, `/calendar/public-events/<id>`
- **Coverage**: Workout, Yoga, Cardio, and Diet plan builders; plan assignment; service session packs and redemption; branch calendar; and public events.
- **Out of scope**: Service Plan setup is in checklist 05, and POS checkout is in checklist 07.
- **Test data safety**: Redeeming a session cannot be assumed to be reversible, so use throwaway packs. Calendar reminders can notify real members. Public events can appear on a public website. Use a throwaway branch or workspace for reminders and publishing.

> The former routes `/training/sessions`, `/training/plans`, and `/training/clients` are not in the current spec.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario or expectation not stated in the spec. For role cases, the expectation comes from `tests/data/permissions-matrix.js`. |
| **Automation Status** | `Automated` | An existing test performs and asserts the scenario. The file is named. This does not mean the latest run passed. |
| | `Partial` | Existing code covers only part of the scenario. |
| | `Pending` | No automated test covers it in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify training plans, assignments, session packs, and calendar events for users with access.

### 1.1 Training Plans & Assignments

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-POS-03` | Create Workout Plan | Live | `Admin` on `/training/workouts/plans`. | 1. Click `New Plan`.<br>2. Enter a unique `Name`; choose `Level`, `Goal`, and `Runs for`.<br>3. Use `Add a day`, then `Add exercises`.<br>4. Set `Sets`, `Reps`, `Weight`, `Rest`, and `Note`, then save. | Plan is listed with the correct goal, exercises, and sets. Reopening it shows the saved values. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-04` | Assign Diet Plan to Member | Live | Active member; at least one diet plan is available. | 1. Open the member and select `Trainings` → `Diet`.<br>2. Click `Assign` on a plan and confirm. | Plan is shown as assigned to the member. *(Diet plans have no macros, and member app display is not described in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc4-assigned-training.spec.js`; `Admin`, `Manager`, `Trainer`) |
| `TC-TRN-POS-05` | Training Navigation | Live | Signed in as `Admin`. | 1. Click `Training` in the sidebar.<br>2. Select `Workout`, `Yoga`, `Cardio`, then `Diet`.<br>3. In each, open `Plans` and `Assigned members`. | Sidebar opens `/training/diet/assigned`. Each track opens its own page. All 4 have `New Plan`, `Plans`, `Assigned members`, and `Show card view`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-06` | Legacy Route Redirects | Live | Signed in as `Admin`. | 1. Open `/workout-charts`.<br>2. Open `/workoutAssignments`.<br>3. Open `/member-sessions`. | Redirected to `/training/workouts/plans`, `/training/workouts/assigned`, and `/sales/services`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-07` | Workout Plans List | Live | At least one workout plan exists. | 1. Navigate to `/training/workouts/plans`.<br>2. Check the columns and row actions.<br>3. Click `Show card view`. | Columns are `PLAN`, `GOAL`, `SPLIT`, `DURATION`, `EXERCISES`, `SETS`, `ACTIVE`, `ACTIONS`. Actions are `View`, `Edit`, `Duplicate`, and `more`. Cards show the same plans. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-08` | Workout Builder Options & Defaults | Live | On `/workout-charts/new`. | 1. Open `Level`, `Goal`, and `Runs for`.<br>2. Add an exercise and check its default values. | Goals: `Muscle Gain`, `Fat Loss`, `Strength`, `Powerlifting`, `General Fitness`, `Endurance`, `Rehabilitation`. `Runs for`: `4`, `6`, `8`, or `12 weeks`. Exercise starts with `3` sets and `10` reps. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-09` | Workout Rest Day, Duplicate Day & Timed Exercise | Live | On `/workout-charts/new` with one completed day. | 1. Duplicate the day.<br>2. Add another day and turn `Rest day` ON.<br>3. On one exercise, choose `Count time instead`.<br>4. Save and reopen. | Copied day has the same exercises. Rest day and timed exercise are saved. The estimated duration updates. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-10` | Create Yoga Plan | Live | `Admin` on `/training/yoga/plans`. | 1. Click `New Plan`.<br>2. Enter `Name`, `Level`, `Style`, and `Session length`.<br>3. Use `Add poses` and check `Hold`.<br>4. Save. | `Hold` starts at `30` seconds. Plan is listed with its category, duration, and number of poses. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-11` | Yoga Builder Options | Live | On `/yoga-charts/new`. | 1. Open `Level`, `Style`, and `Session length`. | Styles: `Flow`, `Stretch`, `Power`, `Restorative`, `Balance`, `Other`. Lengths: `15`, `20`, `30`, `45`, `60`, `90 min`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-12` | Create Cardio Plan | Live | `Admin` on `/training/cardio/plans`. | 1. Click `New Plan`.<br>2. Enter `Name`, `Level`, `Type`, and `Session length`.<br>3. Use `Add exercises` and check the defaults.<br>4. Save. | Defaults are `Work` `60` seconds, `Rest` `15` seconds, and `Reps` `0`. Plan is listed with its category, duration, and number of exercises. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-13` | Cardio Builder Options | Live | On `/cardio-charts/new`. | 1. Open `Type` and `Session length`. | Types: `HIIT`, `Steady state`, `Interval`, `Warm-up`, `Cool-down`, `Other`. Lengths: `15`, `20`, `30`, `45`, `60`, `90 min`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-14` | Create Diet Plan | Live | `Admin` on `/training/diet/plans`. | 1. Click `New Plan` and enter `Name`.<br>2. Add a food to `Breakfast` on `Mon`.<br>3. Check `Amount` and `Unit`.<br>4. Add a custom meal with `Add meal`.<br>5. Save. | Grid shows `Mon`–`Sun` with `Breakfast`, `Lunch`, `Snacks`, and `Dinner`. `Amount` starts at `100`. Plan is listed with the correct meals, foods, and days planned. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-15` | Copy a Diet Day | Live | On `/diet-charts/new` with foods added to `Mon`. | 1. Use the action to copy Monday to other days.<br>2. Choose the target days.<br>3. Edit a food on one copied day. | Foods appear on the chosen days. Editing the copy does not change Monday. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-16` | Start from a Template | Live | Each of the 4 builders. | 1. Click `Use Templates`.<br>2. Choose a template.<br>3. Change one value and save with a unique name. | Builder is filled from the template and the changed plan is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-17` | Edit & Duplicate a Plan | Live | A test workout plan exists. | 1. Edit the plan and save.<br>2. Duplicate it.<br>3. Edit the copy. | Changes are saved. The copy is a separate plan and does not change the original. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-18` | Assign Workout with `Assign Plan` | Live | Active test member; a workout plan exists. | 1. On the Workout page, click `Assign Plan`.<br>2. Choose `Member` and a plan.<br>3. Click `Next: adjust for this member`.<br>4. Adjust and finish. | The 2-step wizard completes and the member appears under `Assigned members`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-19` | Assign Workout, Yoga & Cardio from Member Details | Live | Active member; one plan is available in each track. | 1. Open the member → `Trainings`.<br>2. In `Workouts`, `Yoga`, and `Cardio`, click `Assign` on a plan and confirm. | Each plan is shown as assigned, with an option to unassign it. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc4-assigned-training.spec.js`; `Admin`, `Manager`, `Trainer`) |
| `TC-TRN-POS-20` | Member Row Assignment Shortcuts | Live | Signed in as `Admin` on `/members`. | 1. Open a row's `more` menu.<br>2. Open each assignment action. | Menu has `Assign Workout`, `Assign Yoga Session`, and `Assign Cardio Session`. Each opens the matching assignment flow. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-21` | Hide a Yoga or Cardio Plan from Assignment | Live / Legacy | A test yoga plan and a test cardio plan exist. | 1. Turn `Show this plan when assigning` OFF and save.<br>2. Look for the plan when assigning.<br>3. Turn it ON and check again. | Plan is offered for assignment only when the switch is ON. | - [ ] Pass<br>- [ ] Fail | `Pending` |

### 1.2 Service Session Packs

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-POS-01` | Sell a Service & Assign Staff | Live / Legacy | Test member; an active service plan; active staff. | 1. On `/members`, click `Sell` → `Services`.<br>2. Choose a service and staff member, then complete the sale.<br>3. Open the member's `Session Plans` tab. | Receipt shows the service and staff member. The active pack is shown for the member. *(There is no `/training/clients` page; staff is assigned during the sale.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-saleserviceplan.spec.js` asserts the sale and pack; staff is checked only when the dropdown offers one) |
| `TC-TRN-POS-02` | Redeem a Session | Live / Legacy | **Throwaway** active pack with sessions left. Note the current count. | 1. On `/sales/services`, click `Redeem`.<br>2. Check `Valid within`.<br>3. Click `Confirm Redeem`.<br>4. Click `View session pack`. | Options are `1 hour`, `12 hours` (default), and `1 day`. Redeemed count increases by 1 and `Redemptions` shows a new entry. *(The app redeems sessions; it does not schedule them.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-22` | Session Packs List | Live | Signed in as `Admin`; packs exist. | 1. Navigate to `/sales/services`.<br>2. Check the header, columns, and filters. | `Scan session QR` is in the header. Columns are `MEMBER`, `PLAN`, `STAFF`, `REDEEMED`, `EXPIRY`, `VALID UNTIL`, `STATUS`, `PAYMENT`, `ACTIONS`. Filtered rows match. | - [ ] Pass<br>- [ ] Fail | `Pending` (locators in `SalesPage.js`) |
| `TC-TRN-POS-23` | View Session Pack | Live | A pack with at least one redemption. | 1. Click `View session pack`. | Shows sessions left out of the total, `Redemptions` history, `Edit`, and `Redeem session`. Values match the list. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-24` | Redeem from a Session QR | Live / Legacy | **Throwaway** active pack and its QR code; camera access. | 1. On `/sales/services`, click `Scan session QR`.<br>2. Scan the code and complete the redemption. | Correct member and pack are found and one session is redeemed. The spec confirms only the button; record the full flow. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-25` | Service Pack Starting Later | Legacy | Test member; a service plan. | 1. Sell the service with a future `Custom Date`.<br>2. Check the pack now and after the start date. | Pack is Upcoming until its start date, then becomes Active after daily processing (`00:45` IST). | - [ ] Pass<br>- [ ] Fail | `Pending` |

### 1.3 Calendar & Public Events

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-POS-26` | Calendar Views | Live | Signed in as `Admin`. | 1. Navigate to `/calendar`.<br>2. Select `Month`, `Week`, then `Day`.<br>3. Open the `Show: All` filter. | Each view shows the same events on the correct dates. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-27` | Add Calendar Event | Live | `Admin` on `/calendar`. Leave the reminder unset. | 1. Click `Add event`.<br>2. Enter a unique `Title *`, a `Type`, a description, and the start and end dates.<br>3. Turn `All day` ON and save. | Types are `Holiday`, `Event`, `Maintenance`, `Unforeseen`, `Others`. Event appears on the correct dates in `/calendar` and `/calendar/events`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-28` | Event Reminder & Branch Closure | Live | **Can notify members. Use a throwaway branch.** | 1. Create an event with `Branch closed` ON.<br>2. Choose a reminder and save.<br>3. Reopen the event. | Reminder options are the same day (2 hours before) and `1`, `2`, `3`, or `7` days before. Closure and reminder are saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-29` | Annual Events List | Live | Past and future events exist. | 1. Navigate to `/calendar/events`.<br>2. Select `Upcoming`, `Past`, then `All`.<br>3. Change the year. | Each filter and year shows only matching events. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-30` | Create Public Event | Live | **Throwaway branch or workspace.** `Admin` on `/calendar/public-events`. | 1. Click `Add public event`.<br>2. Complete `Event details`, `Dates & schedule`, `Venue & contacts`, `Disciplines & categories`, and `Requirements`.<br>3. Finish without opening registration. | All 5 steps can be completed. Event appears under `Drafts`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-31` | Public Event Lifecycle | Live | **Publishes to a public website. Use a throwaway event.** | 1. Open the draft and check the readiness checklist.<br>2. Move it through each stage. | Stages follow `Draft` → `Registration open` → `Registration closed` → `Event day`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-32` | Share a Public Event | Live | A test public event exists. | 1. Use `Copy link`, `Open page`, and `QR code`. | All 3 lead to the same page on `https://scorefit-website-dev.web.app/events/...`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-POS-33` | Event Categories & Registrations | Live | A test event with at least one test registration. | 1. Open `Categories`.<br>2. Open `Registrations` and search for the entrant. | Categories show age, weight, fee, and capacity. Registrations show pass code, payment status, approval status, and a WhatsApp link. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify redemption rules, required fields, unsupported features, and role restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-NEG-01` | Redeem When No Sessions Remain | Legacy | **Throwaway** pack with every session redeemed. | 1. Find the pack on `/sales/services`.<br>2. Try to redeem again. | Redemption is blocked and the count does not go above the total. The spec does not define a message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-02` | Assign Inactive Staff to a Session Pack | Derived | An inactive test staff member. Do not deactivate a shared account. | 1. Click `Edit session pack`.<br>2. Open `Staff *` and look for the inactive person. | Inactive staff cannot be newly assigned. If one is already assigned, a name is shown, not an internal ID (see `TC-CAT-NEG-06`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-03` | No Session Scheduling | Live / Legacy | An active session pack. | 1. Check `Edit session pack`, `View session pack`, and `Redeem Session`. | No session time slot can be booked, so there is no staff conflict check. *(The former booking-conflict case tested a feature that does not exist.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-04` | Redeem an Unavailable Pack | Legacy | Test packs that are Expired, Upcoming, Cancelled, and Paused. | 1. Try to redeem each pack. | Every attempt is blocked and no count changes. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-05` | Redeem for an Inactive Member | Legacy | Inactive test member with a pack that still has sessions. | 1. Try to redeem a session. | Redemption is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-06` | Plan Without a Name | Derived | Each of the 4 builders. | 1. Leave `Name` empty and add valid content.<br>2. Try to save. | Saving is blocked and no plan is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-07` | Plan Without Exercises, Poses, or Foods | Derived | Each of the 4 builders. | 1. Enter only the name and required choices.<br>2. Try to save. | Record whether an empty plan is accepted. The spec does not define this rule. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-08` | Invalid Exercise Values | Derived | Workout, Yoga, and Cardio builders. | 1. Enter negative values for sets, reps, weight, hold, work, and rest.<br>2. Try to save. | Negative values are not accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-09` | Invalid Food Amount | Derived | A food is open on `/diet-charts/new`. | 1. Enter `-1` in `Amount`.<br>2. Repeat with a blank food name. | Invalid food is not saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-10` | Unsupported Fields in Plan Builders | Live | Each of the 4 builders. | 1. Look for media upload and trainer fields.<br>2. In Diet, also look for goal, level, active switch, calories, and macros. | None of these fields are present. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-11` | No `Assign Diet` Shortcut | Live | Signed in as `Admin` on `/members`. | 1. Open a member row's `more` menu. | **Known gap:** there is no `Assign Diet`. Diet plans can still be assigned from the member's `Trainings` tab. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-12` | Diet Permissions Missing | Live | Signed in as `Admin`. | 1. Open `/staff/roles` and check the training permissions. | **Known gap:** Workout, Yoga, and Cardio permissions are listed, but `Diet Plans` and `Assigned Diets` are not. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-13` | `Receptionist` Cannot Open Member Trainings | Derived | Signed in as `Receptionist`. | 1. Open an active member's details.<br>2. Find the `Trainings` tab. | Tab is hidden or disabled. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc4-assigned-training.spec.js`) |
| `TC-TRN-NEG-14` | `Receptionist` Opens Training Routes | Derived | Signed in as `Receptionist`. | 1. Open `/training/workouts/plans` and `/training/diet/plans` directly. | No training data is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-15` | `Trainer` Cannot Add Calendar Events | Derived | Signed in as `Trainer`. | 1. Navigate to `/calendar`.<br>2. Look for `Add event`. | Calendar is visible and `Add event` is hidden. | - [ ] Pass<br>- [ ] Fail | `Pending` (expected in `permissions-matrix.js`; no test opens this page) |
| `TC-TRN-NEG-16` | `Trainer` Cannot Sell a Service | Derived | Signed in as `Trainer`. | 1. On `/members`, check a member row.<br>2. Open the member's details. | `Sell` is hidden in both places. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-saleserviceplan.spec.js`) |
| `TC-TRN-NEG-17` | Read-Only Session Pack Fields | Live | An active session pack. | 1. Click `Edit session pack`. | Only `Start date` and `Staff *` can be edited. Sessions, plan, and status cannot. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-NEG-18` | Calendar Event Without a Title or with Reversed Dates | Live / Legacy | `Add event` is open. | 1. Leave `Title *` empty and try to save.<br>2. Enter a title, set the end date before the start date, and try again. | Missing title is blocked. Reversed dates should also be blocked, although the spec does not state that rule. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify session limits, expiry, staff changes, repeated clicks, and unusual input.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRN-EDGE-01` | Pack Expires with Unused Sessions | Legacy | Throwaway pack with unused sessions that ends today. | 1. Check it today.<br>2. Check it the next day after `00:45` IST processing.<br>3. Try to redeem a session. | Pack is Active through its end date and Expired the next day. Unused sessions cannot be redeemed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-02` | Change Staff Partway Through a Pack | Live / Legacy | Throwaway pack with some sessions redeemed. | 1. Click `Edit session pack`.<br>2. Choose another active staff member and save.<br>3. Click `View session pack`. | New staff member is shown. Remaining sessions and past redemptions do not change. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SalesPage.editSessionPack()`) |
| `TC-TRN-EDGE-03` | Redeem the Last Session | Legacy | **Throwaway** pack with 1 session left. | 1. Redeem the session.<br>2. Check the pack. | Count equals the total and the pack becomes Completed. It does not later change to Expired. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-04` | Rapid Double-Click on `Confirm Redeem` | Derived | **Throwaway** pack with at least 2 sessions left. | 1. Click `Confirm Redeem` several times rapidly. | Exactly one session is redeemed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-05` | Redeem the Same Pack in Two Tabs | Legacy | **Throwaway** pack with 1 session left, open in two tabs. | 1. Confirm redemption in both tabs at the same time. | One succeeds and one is blocked. The count does not go above the total. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-06` | Redemption Validity Options | Live / Legacy | **Throwaway** pack with at least 3 sessions left. | 1. Redeem one session with each `Valid within` option.<br>2. Check the valid-until times. | Times are 1, 12, and 24 hours after each redemption. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-07` | Pack Validity Calculation | Legacy | A service with `30` validity days. | 1. Sell it with a start date of today.<br>2. Check the end date. | End date is today + 30 calendar days. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-08` | Pause & Reactivate a Pack | Legacy | Throwaway active pack. | 1. Pause it from the member's details.<br>2. Try to redeem a session.<br>3. Reactivate it. | Redemption is blocked while paused. After reactivation, the end date is extended by the actual paused days. See checklist 06 for pause rules. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-09` | Refund a Service Sale | Legacy | **Throwaway sale.** Signed in as `Admin`. | 1. Correct the service sale from its order.<br>2. Check `/sales/services`. | Pack becomes Cancelled and can no longer be redeemed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-10` | Same Plan Assigned Twice | Legacy | A member who already has the plan. | 1. Open the member's assignment flow.<br>2. Try to assign the same plan again. | Duplicate assignment is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-11` | Edit a Plan After It Is Assigned | Derived | A test plan assigned to a test member. | 1. Edit the original plan.<br>2. Check the member's assigned plan. | Record whether the assigned copy changes. The spec does not define this rule. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-12` | Personal Adjustments Stay Separate | Derived | A test workout plan and two test members. | 1. Assign the plan to both members, adjusting it for the first only.<br>2. Check the original and both assignments. | Only the first member's assignment is changed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-13` | Unassign a Plan | Derived | A test member with an assigned plan. | 1. Open the member → `Trainings`.<br>2. Unassign the plan. | Plan is removed from the member and can be assigned again. The original plan remains. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc4-assigned-training.spec.js` unassigns only when no other plan is available) |
| `TC-TRN-EDGE-14` | Script in Plan, Food, or Event Text | Derived | **Test branch.** | 1. Enter `<script>alert(1)</script>` as a plan name, food name, and calendar event title.<br>2. Save and view each one. | Script never runs. Any saved value is shown as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-15` | Large Workout Plan | Derived | On `/workout-charts/new`. | 1. Add 7 days with 10 exercises each.<br>2. Save and reopen. | Every day and exercise is kept in the same order, and the page stays usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TRN-EDGE-16` | Multi-Day Event Across Two Months | Derived | `Admin` on `/calendar`. | 1. Create an event from the last day of one month to the second day of the next.<br>2. Check all 3 views in both months. | Event appears on every included date. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Missing diet permissions | `/staff/roles` has no `Diet Plans` or `Assigned Diets` permissions. | `TC-TRN-NEG-12` | - [ ] |
| Missing diet shortcut | Member row menu has no `Assign Diet`. | `TC-TRN-NEG-11` | - [ ] |
| No media or trainer in plans | None of the 4 builders has these fields. | `TC-TRN-NEG-10` | - [ ] |
| Limited diet plans | No calories, macros, goal, level, or active switch. | `TC-TRN-NEG-10` | - [ ] |
| QR scanner only in the header | `Redeem Session` does not include a scanner. | `TC-TRN-POS-24` | - [ ] |
| No session scheduling | Appointments, classes, and assessments are not supported (legacy code reference). | `TC-TRN-NEG-03` | - [ ] |
| Unexpected landing page | Sidebar `Training` opens assigned diets, not workout plans. | `TC-TRN-POS-05` | - [ ] |

### Open Questions for the Product Team
1. **Diet access:** Which roles should manage diet plans while the permissions are missing? Existing tests expect `Manager` and `Trainer` to assign them. (`TC-TRN-NEG-12`, `TC-TRN-POS-04`)
2. **Assigning plans:** The spec describes the `Assign Plan` wizard only for Workout. Do Yoga, Cardio, and Diet use the same steps? (`TC-TRN-POS-18`)
3. **Validation:** What are the required fields, limits, and approved messages for each plan builder and for calendar events? (`TC-TRN-NEG-06` to `NEG-09`, `NEG-18`)
4. **Redemption messages:** What should users see when a pack has no sessions, or is expired, paused, or cancelled? (`TC-TRN-NEG-01`, `NEG-04`, `NEG-05`)
5. **Assigned plans:** Should editing a plan also change plans already assigned to members? (`TC-TRN-EDGE-11`)
6. **Undoing a redemption:** Can staff reverse a session redeemed by mistake? (`TC-TRN-POS-02`)
7. **Member view:** Where do members see their assigned plans? (`TC-TRN-POS-04`)
8. **Calendar and public events:** Which roles can manage them, and who approves registrations? (`TC-TRN-NEG-15`, `TC-TRN-POS-30` to `POS-33`)

---

## 5. Playwright Automation Guidelines: Training

### Current state
- `tests/membermanagement/tc4-assigned-training.spec.js` assigns one Workout, Yoga, Cardio, and Diet plan from the member's `Trainings` tab. It also checks that `Receptionist` has no access to that tab.
- `tests/posmanagement/postc1-saleserviceplan.spec.js` sells a service and checks the member's active pack.
- No test opens `/training/*`, any plan builder, `/sales/services`, or `/calendar`.
- `pages/TrainingPage.js` is not used by any test. It has no Diet support, and it expects older button names such as `New Chart`, `Create Workout Plan`, and `Add Cardio Assignment`. The current spec shows `New Plan` and `Assign Plan`.
- `pages/SalesPage.js` has locators for `/sales/services`. Its column and edit dialog locators use "Trainer", while the spec shows `STAFF` and `Staff *`.

### Guidelines
1. **Page Objects:** Update `TrainingPage.js` against the live UI before use, and add Diet. Add page objects for the plan builders, calendar, and public events.
2. **Session packs:** Update the "Trainer" locators in `SalesPage.js` and add methods for redeeming a session.
3. **Assignment data:** `TC-TRN-POS-04` and `POS-19` need at least one plan in each track. The current test may unassign an existing plan when no other is available, so run it with test members only.
4. **Service sales:** New services require a membership by default. Use a member with an active membership, or a service set to `Not required`.
5. **Daily processing:** Pack activation and expiry run on the server. Changing the browser clock does not trigger them.
6. **QR scanning:** Test camera scanning manually. Automate only opening the scanner.
7. **Public events and reminders:** Keep automated events as drafts and leave reminders unset.

### Suggested automation order
1. `TC-TRN-POS-05`, `POS-06`, `POS-08`, `POS-11`, `POS-13`, `NEG-10`, `NEG-11` — navigation and builder options; no saved data
2. `TC-TRN-POS-03`, `POS-10`, `POS-12`, `POS-14`, `POS-17` — create and edit plans
3. `TC-TRN-POS-02`, `POS-22`, `POS-23`, `NEG-01`, `EDGE-03` — redeem sessions from a newly sold test pack
4. `TC-TRN-POS-26`, `POS-27`, `POS-29` — calendar

### Execution Commands
```bash
# Training assignment and role restriction tests
npx playwright test tests/membermanagement/tc4-assigned-training.spec.js --project=all-branches

# Service sale tests (creates real test orders)
npx playwright test tests/posmanagement/postc1-saleserviceplan.spec.js --project=all-branches
```
