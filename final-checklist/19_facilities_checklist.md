# 19 — Facilities Manual & Automation QA Checklist

This checklist translates the ScoreFit Facilities business specification (`docs/business-specification/19-facilities.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/facility-plans`, `/facilities`, `/sales/facility-bookings`, and the `Facilities` tab in the `New Sale` dialog
- **Coverage**: Facility plans, physical units, POS facility sales, bookings, redemption, availability, deposit settlement, and role access.
- **Covered elsewhere**: `Plans & Setup` hub and packages (checklist 05), full POS checkout (07), member pause and the member `Facilities` tab (03), access settings (16).

| Term | Meaning |
| :--- | :--- |
| **Facility plan** | What the gym sells, e.g. a 30-day locker rental (`/facility-plans`). |
| **Facility** | One physical unit, e.g. locker 12 (`/facilities`). |
| **Facility booking** | A member's purchased plan, with an optional assigned unit (`/sales/facility-bookings`). |

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Live / Legacy` | Part was seen live and part comes from code references. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing test performs and asserts the scenario. The file is named. |
| | `Partial` | An existing test covers only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

> **Test data safety:** Cases marked **[Care]** create sales, bookings, or refunds, or delete records. Use throwaway plans and members. Never settle or delete a real member's booking.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify facility setup, sale, booking, redemption, and deposit settlement.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-POS-01` | Create Physical Facility Units | Live | Signed in as `Admin`. **[Care]** | 1. Open `/facilities` directly.<br>2. Open the create dialog.<br>3. Enter `Facility name *`, set `Total Units` to `2`, and use a unique `Prefix`.<br>4. Click `Create facility`. | Facility is created and its units appear in the list as `Free` and `Available`. *(The dialog has no slot duration or hourly rate. How many records it creates is unconfirmed; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-02` | Sell a Facility Plan | Live / Legacy | Active facility plan; test member who meets its membership rule. **[Care]** | 1. Open `New Sale` for the member.<br>2. Open the `Facilities` tab and select the plan.<br>3. Choose the start date and, if needed, a unit.<br>4. Complete the sale.<br>5. Open `/sales/facility-bookings`. | A booking appears for the member with the correct plan, unit, validity, payment, and deposit. *(There is no time-slot calendar. Bookings are created by a sale.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-03` | Unit Under Maintenance | Legacy | A test unit in maintenance or retired status. | 1. Open the plan on the POS `Facilities` tab.<br>2. Look for the unit in the unit grid. | The unit cannot be assigned or sold. *(No maintenance schedule screen is documented. Record whether the `Edit` dialog lets you set this status.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-04` | Create Facility Plan | Live | Signed in as `Admin`, then `Manager`. **[Care]** | 1. Navigate to `/facility-plans`.<br>2. Click `Add Facility Plan`.<br>3. Enter a unique name, type `Custom`, units, validity, price, and deposit.<br>4. Click `Create facility`.<br>5. Search for the plan. | Plan is listed with the correct price, type, validity, `Required`, `No gym access`, and active status. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js`; units and deposit are entered but not checked afterwards) |
| `TC-FAC-POS-05` | Edit Facility Plan | Live | A throwaway plan exists. Signed in as `Admin`, then `Manager`. **[Care]** | 1. On `/facility-plans`, click `Edit` on the plan.<br>2. Change the name, price, and validity.<br>3. Save and search for the new name. | The row shows the new values. The type is unchanged. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js`) |
| `TC-FAC-POS-06` | Delete Facility Plan | Live | A throwaway plan with no bookings. Signed in as `Admin`. **[Care]** | 1. Click `Delete` on the plan and confirm.<br>2. Search for its name. | The plan is removed from the list. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js`) |
| `TC-FAC-POS-07` | Facility Plans Table | Live | Signed in as `Admin`. | 1. Navigate to `/facility-plans`.<br>2. Check the columns. | Columns are `NAME`, `PRICE`, `TYPE`, `VALIDITY (DAYS)`, `MEMBERSHIP`, `ACCESS`, `ACTIVE`, and `ACTIONS` (`Edit`, `Delete`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-08` | Facility Plan Filters | Live | Plans of several types exist. | 1. Click each type filter.<br>2. Use the `Status: All` control. | Each filter shows only matching plans, and its count matches the rows. Audit example: `All 5`, `Locker 1`, `Bath 1`, `Parlor 1`, `Custom 2`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-09` | Search Facility Plans | Derived | At least 2 plans exist. | 1. On `/facility-plans`, search for one plan's full name.<br>2. Clear the search. | Only matching plans are shown, and the full list returns after clearing. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js` checks that the match is found, not that others are hidden) |
| `TC-FAC-POS-10` | Physical Facilities Table | Live | Signed in as `Admin`. | 1. Open `/facilities`.<br>2. Check the columns.<br>3. Compare a free unit with an assigned one. | Columns are `TYPE`, `NUMBER`, `LABEL`, `BANK`, `AVAILABILITY`, `STATUS`, `OCCUPIED BY`, `RATE`, and `ACTIONS`. A free unit shows `Free` and `Available`. An assigned unit shows `Assigned`, `Occupied`, and who has it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-11` | Edit and Delete a Physical Unit | Live | A free throwaway unit. **[Care]** | 1. On `/facilities`, click `Edit`, change a value, and save.<br>2. Click `Delete` on the same unit and confirm. | The change is shown, then the unit is removed. Other units are not affected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-12` | Create Dialog Defaults | Live | Create dialog is open on `/facility-plans`. | 1. Check each field before typing. | `Facility type` is `Locker`, `Total Units` `40`, `Valid for (days)` `30`, `Starting number *` `1`, `Price` `300`, `Deposit` `0`, `Membership required to purchase` `Required`, and `Gym access while active` `No gym access`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-13` | Facility Types | Live | Create dialog is open. | 1. Open `Facility type`. | Exactly 6 options: `Locker`, `Bath`, `Parlor`, `Space`, `Ground`, `Custom`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-14` | Unit Number Preview | Live | Create dialog is open. | 1. Check the preview with default values.<br>2. Set `Total Units` to `3`, `Prefix` to `QA-`, and `Starting number *` to `10`. | Default preview is `Units: 1 2 … 40`. The preview then updates to 3 units starting at 10 with the prefix. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-15` | Free Facility Plan | Live / Derived | Create dialog is open. **[Care]** | 1. Switch pricing from `PAID` to `FREE`.<br>2. Enter a unique name and click `Create facility`. | Plan is created with no charge. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-16` | Deposit Options | Live | Create dialog is open. | 1. Enter a `Deposit`.<br>2. Switch between `Refundable` and `Non-refundable`. | Both options can be selected, one at a time. The effect of `Non-refundable` at settlement is not defined; see Open Question 4. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-17` | POS `Facilities` Tab | Live | Active plan with a deposit; test member. Do not complete the sale. | 1. Open `New Sale` → `Facilities`.<br>2. Select the plan. | Shows `Rent`, `Refundable deposit · not billed`, `Start Date` (`Auto` / `Custom Date`), and the `Optional facility asset` unit grid. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-18` | Custom Start Date | Live / Derived | Active plan; test member. **[Care]** | 1. Select the plan in POS.<br>2. Choose `Custom Date` and pick a future date.<br>3. Complete the sale. | The booking starts on the chosen date and its end date matches the plan's validity. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-19` | Sell with a Chosen Unit | Live / Legacy | Active plan with free units; test member. **[Care]** | 1. Select the plan and pick a free unit from the grid.<br>2. Complete the sale.<br>3. Check `/sales/facility-bookings` and `/facilities`. | The booking shows the unit under `ASSIGNED UNIT`. The unit is now `Assigned` and `Occupied` by that member. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-20` | Facility Bookings Page | Live | Signed in as `Admin`. | 1. Open `Sales` → `Facilities`.<br>2. Check the buttons and columns. | Route is `/sales/facility-bookings`. Shows `Scan facility QR` and `Availability`. Columns are `MEMBER`, `PLAN`, `ASSIGNED UNIT`, `REDEEMED`, `EXPIRY`, `VALID UNTIL`, `STATUS`, `PAYMENT`, `DEPOSIT`, and `ACTION`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-21` | Booking Filters | Live | Bookings of several types exist. | 1. Click each type filter.<br>2. Change the status menu from `Active`. | Only matching bookings are shown for each choice. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-22` | Availability Window | Live | On `/sales/facility-bookings`. | 1. Click `Availability`.<br>2. Open the `Baths`, `Custom`, `Lockers`, and `Parlors` tabs. | Each tab shows unit or seat counts and a progress bar. Counts agree with `/facilities`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-23` | Redeem a Booking | Live | Throwaway active booking with redemptions left. **[Care]** | 1. Note the `REDEEMED` value.<br>2. Click `Redeem` and finish any confirmation. | `REDEEMED` goes up by one use. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-24` | Scan Facility QR | Live / Derived | Device with a camera; a valid facility QR for a test booking. **[Care]** | 1. Click `Scan facility QR`.<br>2. Allow the camera and scan the code. | The scanner opens and finds the correct booking. What happens next is not defined in the spec. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-25` | Extend a Booking via POS | Live / Legacy | Throwaway active booking. **[Care]** | 1. Open the row's `Actions` menu and click `Extend via POS`.<br>2. Complete the sale. | POS opens for the same member and plan. The existing booking gets a later end date, and no second booking is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-26` | End Booking: Keep Part of the Deposit | Live | Throwaway booking with a held deposit, e.g. `₹30 held`. **[Care]** | 1. Open `End booking / settle deposit`.<br>2. Select `Refund, keeping a deduction`.<br>3. Enter a deduction of `10` and a reason.<br>4. Click `End booking and settle`. | `Give back` shows ₹20 and `Keep` shows ₹10 before submitting. The booking ends and the deposit is no longer held. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-27` | End Booking: Keep the Whole Deposit | Live | Throwaway booking with a held deposit. **[Care]** | 1. Open `End booking / settle deposit`.<br>2. Select `Keep the whole deposit` and enter a reason.<br>3. Click `End booking and settle`. | `Give back` is zero and `Keep` is the full deposit. The booking ends. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-POS-28` | Refund Payment Method | Live | Booking with a held deposit. | 1. Open `End booking / settle deposit`.<br>2. Check `Pay the refund by` and open its options.<br>3. Close without submitting. | Default is `Same as the sale` and other methods can be selected. Closing changes nothing. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Validation & Access Control)

**Goal:** Prevent invalid setup, conflicting assignments, and actions outside a user's role.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-NEG-01` | Assign a Unit That Is Already Taken | Legacy | A unit is assigned to Member A. **[Care]** | 1. In POS, select the same plan for Member B.<br>2. Try to pick the taken unit. | The unit cannot be assigned to Member B. Member A's booking is unchanged. The message wording is undefined. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-02` | Membership Required but Missing | Legacy | Plan with `Membership required to purchase` set to `Required`; test member with no active membership. **[Care]** | 1. Add the plan in POS.<br>2. Try to complete the sale. | The sale is rejected at checkout and no booking is created. **Known limitation:** POS gives no earlier warning. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-03` | Empty Required Fields | Live / Derived | Create dialog is open. | 1. Leave `Facility name *` blank and submit.<br>2. Enter a name, clear `Starting number *`, and submit. | Submission is blocked and the missing field is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-04` | `Total Units` Out of Range | Live | Create dialog is open. | 1. Enter `0` and submit.<br>2. Enter `201` and submit. | Both are blocked. The allowed range is `1–200`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-05` | Validity Below Minimum | Live | Create dialog is open. | 1. Set `Valid for (days)` to `0` and submit. | Blocked. The minimum is `1`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-06` | Negative Price or Deposit | Derived | Create dialog is open. | 1. Enter `-1` in `Price` and submit.<br>2. Repeat for `Deposit`. | Negative amounts are not accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-07` | Deduction Without a Reason | Live | Throwaway booking with a held deposit. | 1. Open `End booking / settle deposit`.<br>2. Select `Refund, keeping a deduction`, enter an amount, and leave the reason blank.<br>3. Try to submit. | Submission is blocked until a reason is entered. The booking stays active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-08` | Keep Deposit Without a Reason | Live | Throwaway booking with a held deposit. | 1. Select `Keep the whole deposit` and leave the reason blank.<br>2. Try to submit. | Submission is blocked until a reason is entered. The booking stays active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-09` | Deduction Larger Than the Deposit | Derived | Throwaway booking with a held deposit, e.g. ₹30. | 1. Select `Refund, keeping a deduction`.<br>2. Enter an amount above the deposit, then a negative amount. | Neither can be submitted. `Give back` never becomes negative. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-10` | Inactive Plan Not Sold | Legacy | Throwaway plan set to inactive. | 1. Open `New Sale` → `Facilities` and look for the plan. | The plan cannot be sold. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-11` | Unit Required but Not Chosen | Legacy | Plan that requires a unit. The create dialog may not offer this setting; see Open Question 5. | 1. Add the plan in POS without choosing a unit.<br>2. Try to complete the sale. | The sale is blocked until a unit is chosen. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-12` | Manager Cannot Delete Plans | Derived | Signed in as `Manager`. | 1. Navigate to `/facility-plans`.<br>2. Check the row actions. | `Edit` is available and `Delete` is not shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js`) |
| `TC-FAC-NEG-13` | Receptionist Has Read-Only Plans | Derived | Signed in as `Receptionist`. | 1. Navigate to `/facility-plans`. | The list is visible. `Add Facility Plan`, `ACTIONS`, `Edit`, and `Delete` are hidden. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js`, `tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js`) |
| `TC-FAC-NEG-14` | Trainer Blocked from Plans | Derived | Signed in as `Trainer`. | 1. Open `/plans` and look for the facility plans card.<br>2. Open `/facility-plans` directly. | The card is hidden. The direct link leads to `/unauthorized` or `/dashboard` and shows no plans. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js`, `tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js`) |
| `TC-FAC-NEG-15` | Role Access to Units and Bookings | Derived | `Manager`, `Receptionist`, and `Trainer` accounts. | 1. As each role, open `/facilities` and `/sales/facility-bookings` directly.<br>2. Record access and available actions. | Access matches the approved rules. The test matrix expects `/facilities` to be open to `Receptionist` but not `Manager` or `Trainer`; this is not tested or in the spec (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-16` | Cancel a Delete | Derived | Any plan and any unit. | 1. Click `Delete`, then cancel the confirmation.<br>2. Do this on `/facility-plans` and `/facilities`. | Nothing is deleted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-17` | Redeem with Nothing Left | Derived | Throwaway booking with all redemptions used. | 1. Try to click `Redeem`. | Redemption is unavailable or refused. `REDEEMED` never exceeds the total. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-NEG-18` | Delete a Member with an Active Booking | Legacy | Throwaway member with an active or upcoming facility booking. **[Care]** | 1. Try to delete the member. | Deletion is blocked while the booking is active or upcoming. See checklist 03. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Timing & Consistency)

**Goal:** Verify limits, simultaneous actions, deposits, and links between plans, units, and bookings.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-FAC-EDGE-01` | Two Sales for the Same Unit | Derived | One free unit, 2 test members, and 2 browser sessions. **[Care]** | 1. In both sessions, select the same plan and unit for different members.<br>2. Complete both sales at nearly the same time. | Only one member gets the unit. The other sale is refused or completes without that unit, and the user is told. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-02` | End Booking with a Full Refund | Live | Throwaway booking with a held deposit and an assigned unit. **[Care]** | 1. Open `End booking / settle deposit`.<br>2. Keep the default `Refund in full`.<br>3. Click `End booking and settle`.<br>4. Check `/facilities`. | `Give back` equals the full deposit and `Keep` is zero. No reason is needed. The booking ends and its unit becomes `Free`. *(Replaces the former 24-hour cancellation policy, which is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-03` | `Total Units` Limits | Live | Create dialog is open. **[Care]** 200 units may be hard to clean up; use a test workspace. | 1. Create a facility with `1` unit.<br>2. Create another with `200` units. | Both are accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-04` | One-Day Validity | Live / Derived | Throwaway plan with `Valid for (days)` set to `1`; test member. **[Care]** | 1. Sell the plan.<br>2. Check `VALID UNTIL`. | Plan is accepted and the booking is valid for one day only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-05` | Live Refund Split | Live | Booking with a held deposit. Do not submit. | 1. Open `End booking / settle deposit`.<br>2. Switch between all 3 options.<br>3. Change the deduction amount several times. | `Give back` and `Keep` update each time and always add up to the held deposit. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-06` | Deposit Is Not Billed | Live / Derived | Plan with a rent and a deposit, e.g. ₹400 and ₹40. **[Care]** | 1. Add the plan in POS and check the total.<br>2. Complete the sale and check the order and invoice. | The total and invoice include the rent only. The booking shows the deposit as held. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-07` | End a Booking with No Deposit | Derived | Throwaway booking with a deposit of `0`. **[Care]** | 1. Open `End booking / settle deposit`.<br>2. Finish the action. | The booking can be ended and no refund is recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-08` | Automatic Expiry | Legacy | Throwaway booking whose last day has passed. | 1. Check the booking and its unit after the daily job at `00:50 IST`. | The booking is expired and the unit is free again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-09` | Same Dialog on Both Pages | Live | Signed in as `Admin`. | 1. Open the create dialog on `/facilities`.<br>2. Open it on `/facility-plans` and compare. | **Known limitation:** both use the same form and the `Create facility` button. Record what each page creates (see Open Question 1). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-10` | `/facilities` Has No Link | Live | Signed in as `Admin`. | 1. Look for a link to `/facilities` in the sidebar and on `/setup`.<br>2. Open the route directly. | **Known defect:** no link exists, but the page works when opened directly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-11` | Availability Tabs vs Filters | Live | On `/sales/facility-bookings`. | 1. Compare the `Availability` tabs with the list filters. | **Known mismatch:** the list has a `Ground` filter, but `Availability` has no tab for it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-12` | Old Bookings Route | Live / Derived | Signed in as `Admin`. | 1. Open `/facility-bookings` directly. | Record actual behavior. The working route is `/sales/facility-bookings`. No link in the app should use the old one. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-13` | More Than One Locker in a Cart | Legacy | Active `Locker` plan; test member. Do not complete the sale. | 1. Add the locker plan to the cart.<br>2. Try to add another. | Only one locker is allowed per cart. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-14` | Plan Change After Sale | Legacy | Throwaway booking sold from a throwaway plan. **[Care]** | 1. Edit the plan's price and gym access.<br>2. Check the existing booking. | The booking keeps the values from the time of sale. New sales use the new values. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-15` | Delete a Plan or Unit in Use | Derived | Throwaway plan and unit with an active booking. **[Care]** | 1. Try to delete the plan.<br>2. Try to delete the assigned unit. | The action is blocked, or the booking stays complete and readable. The spec does not define this. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-16` | Gym Access from a Booking | Legacy | Test workspace with `Require an active membership` turned on; 2 members with only a facility booking, one with gym access and one with `No gym access`. **[Care]** | 1. Check both members' status. | Only the member whose plan gives gym access is active. See checklists 03 and 16. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-17` | Pause a Facility Booking | Legacy | Throwaway member with an active booking. **[Care]** | 1. Pause the member's booking.<br>2. Reactivate it. | The booking is paused, then active again. Pause rules are covered in checklist 03. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-18` | Separate Data per Branch | Derived | Two branches with different plans and units. | 1. Open `/facility-plans`, `/facilities`, and `/sales/facility-bookings` in one branch.<br>2. Switch branch and compare. | Each branch shows only its own records. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-19` | Rapid Clicks on Submit | Derived | Throwaway data. **[Care]** | 1. Click `Create facility` several times quickly.<br>2. On a test booking, do the same with `End booking and settle`. | One facility is created and the deposit is settled once. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-FAC-EDGE-20` | Special Characters in the Name | Derived | Create dialog is open. **[Care]** | 1. Use `<script>alert(1)</script>` as `Facility name *`.<br>2. Check the list and the POS tab. | The script never runs. Any accepted value is displayed as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Hidden page | `/facilities` works but is not linked from `/setup` or the sidebar. | `TC-FAC-EDGE-10` | - [ ] |
| Same create dialog | `/facilities` and `/facility-plans` use the same form, so it is unclear what is being created. | `TC-FAC-EDGE-09` | - [ ] |
| Type lists differ | The UI has 6 facility types; the legacy backend list has 9. | `TC-FAC-POS-13` | - [ ] |
| Availability tabs differ | `Availability` tabs do not match the booking filters. | `TC-FAC-EDGE-11` | - [ ] |
| Late membership check | POS does not warn before checkout (legacy code reference). | `TC-FAC-NEG-02` | - [ ] |
| No per-member limit | A limit on facilities per member is defined but not enforced (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **What does the dialog create?** Does `Create facility` create a plan, physical units, or both? Does the answer depend on the page? (`TC-FAC-POS-01`, `TC-FAC-EDGE-09`)
2. **Link to `/facilities`:** Should this page be linked? The spec says it is not, but the page objects still contain a `Facilities & Lockers` card. (`TC-FAC-EDGE-10`)
3. **Role access:** Who may use `/facilities`, `/sales/facility-bookings`, and deposit settlement? The spec names no roles. The plan rules in `TC-FAC-NEG-12` to `NEG-14` come from the test matrix. That matrix also lets `Manager` create facility plans but not open `/facilities`. (`TC-FAC-NEG-15`)
4. **Non-refundable deposits:** What should `End booking / settle deposit` offer when the deposit is `Non-refundable`? (`TC-FAC-POS-16`)
5. **Required unit:** Can staff make unit selection required? The backend supports it, but POS labels the grid `Optional facility asset`. (`TC-FAC-NEG-11`)
6. **Records in use:** Can a plan or unit with active bookings be deleted? (`TC-FAC-EDGE-15`)
7. **Messages:** What is the approved wording for field errors, a taken unit, a missing membership, and a missing reason? (`TC-FAC-NEG-01` to `NEG-08`)

---

## 5. Playwright Automation Guidelines: Facilities

### Current state
- **Facility plans are automated** for 3 branches and 4 roles:
  - `tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js` — create as `Admin` and `Manager`; restrictions for `Receptionist` and `Trainer`.
  - `tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js` — edit as `Admin` and `Manager`; delete as `Admin`; restrictions for the other roles.
- **Physical units, bookings, POS facility sales, and deposit settlement have no tests.**
- `pages/FacilitiesPage.js` covers all 3 pages, but only its facility plan methods are used by tests. The other sections do not match the live UI:
  - `createFacility()` expects capacity, monthly rate, and a `Save` button. The live dialog has none of these fields and uses `Create facility`.
  - Booking methods use `Release` and `Redeem unit`. The live UI has `End booking / settle deposit` and `Redeem`.
  - Booking column locators include assigned locker, start, end, and rent. The live columns are listed in `TC-FAC-POS-20`.

> **Warning:** `ptc5` edits an existing plan, and as `Admin` also deletes it. It prefers plans whose names look automated, but **falls back to the first row in the table**. Run `ptc4` first so that a throwaway plan exists, and do not run `ptc5` where real plans matter.

### Guidelines
1. **Page Objects:** Update the units and bookings sections of `FacilitiesPage.js` before writing tests for them. Add methods for `Availability` and deposit settlement.
2. **Session reuse:** Use `authenticateSession()` from `tests/support/auth-helper.js`, and `BranchPage.ensureBranch()` to confirm the branch.
3. **Role rules:** Read expected access from `tests/data/permissions-matrix.js`, as `ptc4` and `ptc5` do.
4. **Clean up:** `ptc4` leaves the plans it creates. Delete them after the run, including any units that were created with them.
5. **Safer deletes:** Make `ptc5` create its own plan, and fail instead of falling back to the first row.
6. **Missing checks:** In `ptc4`, reopen the plan and check `Deposit` and `Total Units`.
7. **Settlement tests:** Create a new booking for every test. Settlement cannot be assumed to be reversible.

### Suggested automation order
1. `TC-FAC-POS-07`, `POS-08`, `POS-12`, `POS-13`, `POS-14`, `NEG-03`, `NEG-04`, `NEG-05` — plan page and dialog checks; nothing needs to be saved
2. `TC-FAC-POS-10`, `POS-17`, `POS-20`, `POS-22`, `POS-28`, `EDGE-05` — read-only checks on units, POS, and bookings
3. `TC-FAC-POS-02`, `POS-19`, `POS-26`, `NEG-01`, `NEG-07`, `EDGE-02` — full booking life cycle with throwaway data

### Execution Commands
```bash
# Create facility plans (all branches and roles)
npx playwright test tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js --project=all-branches

# Edit and delete facility plans (run after ptc4; see the warning above)
npx playwright test tests/planandsetupmanagement/ptc5-edit-delete-facilityplan.spec.js --project=all-branches

# Main Branch only
npx playwright test tests/planandsetupmanagement/ptc4-create-facilityplan.spec.js --project=all-branches --grep "@branch-main"
```
