# 05 — Plans & Services Manual & Automation QA Checklist

This checklist translates the ScoreFit Plans & Services business specification (`docs/business-specification/05-plans-and-services.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/setup`, `/plans`, `/session-plans`, `/packages`, `/fees`, `/offers` (live but not linked from `/setup` or the sidebar)
- **Coverage**: `Plans & Setup` hub, Membership Plans, Service Plans, Packages, Charges, Offers, role access, and how catalog items behave at POS.
- **Out of scope**: Facility Plans (`/facility-plans`) and `/facilities` are covered in checklist 19. The full POS checkout is covered in checklist 07.
- **Test data safety**: Use a unique name for every plan, service, package, charge, and offer. Edit or delete only records you created. Publishing an offer may send a push notification to all branch members, so use a throwaway branch or workspace.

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

**Goal:** Verify that catalog items can be created, edited, listed, and removed by users with access.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-POS-01` | Create Membership Plan | Live | `Admin` on `/plans`. | 1. Click `Add Plan`.<br>2. Enter a unique `Plan Name`, keep `Duration (days)`, and enter `45` days and price `2499`.<br>3. Add a tag, keep `Active` ON, and save.<br>4. Search for the plan. | Plan appears in the list with `45 days`, the price, and Active status. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc-create-membershipplan.spec.js`; `Admin` and `Manager`) |
| `TC-CAT-POS-02` | Create Service Plan | Live | `Admin` on `/session-plans`. | 1. Click `Add Service`.<br>2. Enter a unique `Service name`, `10` sessions, `45` validity days, `60` minutes, and price `2499`.<br>3. Save, then search for the service. | Service appears with its sessions, price, validity, and Active status. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc2-create-serviceplan.spec.js`; `Admin` and `Manager`) |
| `TC-CAT-POS-03` | Service Plan with Membership Not Required | Live / Legacy | `Create Service` form is open. A test member without a membership exists. | 1. Set `Membership required to purchase` to `Not required`.<br>2. Set `Gym access while active` to `Grant access during service`.<br>3. Save and reopen the service.<br>4. Sell it to the test member. | Both settings are saved. The sale is allowed without a membership and the member has gym access while the service is active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-04` | Assign Default Staff to Service Plan | Live / Legacy | At least one active staff member exists. | 1. Open the `Create Service` form.<br>2. Choose a staff member in `Default staff (Optional)`.<br>3. Save and reopen the service.<br>4. Select it in the POS `Services` tab. | Default staff is saved and is used at POS. *(The live label is `Default staff`, not "Default trainer".)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-05` | Edit Plan Price & Duration | Live / Legacy | A test plan that has already been sold to a test member. | 1. Click `Edit` on the plan.<br>2. Change the duration and price, then save.<br>3. Check the list, the POS price, and the existing subscription. | List and POS show the new values. The sold subscription keeps its original values. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/planandsetupmanagement/ptc1-edit-delete-membershipplan.spec.js` asserts the edited list row only) |
| `TC-CAT-POS-06` | Plan Form Fields (No Tax Setting) | Live | `Admin` on `/plans`. | 1. Click `Add Plan`.<br>2. Review every field. | Form shows `Plan Name *`, `Length type`, `Duration (days) *`, `Price *`, `Tags`, a description editor, and `Active`. No tax setting is listed in the spec. *(The former GST-per-plan case was replaced. See checklist 09 for invoice tax.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-07` | Deactivate a Membership Plan | Live / Legacy | An active test plan with one active test subscriber. | 1. Edit the plan and turn `Active` OFF.<br>2. Save and select the `Inactive` filter.<br>3. Look for the plan at POS.<br>4. Check the subscriber. | Plan is listed as inactive and cannot be sold. The existing subscription is unchanged. *(There is no separate "Archive" action.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-08` | `Plans & Setup` Hub | Live | Signed in as `Admin`. | 1. Navigate to `/setup`.<br>2. Open each card. | Exactly 5 cards: `Membership Plans` (`/plans`), `Service Plans` (`/session-plans`), `Facility Plans` (`/facility-plans`), `Packages` (`/packages`), and `Charges` (`/fees`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-09` | Membership Plans List | Live | Active and inactive plans exist. | 1. Navigate to `/plans`.<br>2. Check the columns.<br>3. Select `All`, `Active`, then `Inactive`. | Columns are `PLAN`, `PRICE`, `STATUS`, `ACTIONS`. Each filter shows matching rows and its count is correct. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-10` | Create Plan Form Defaults | Live | `Admin` on `/plans`. | 1. Click `Add Plan` and check the values before typing. | `Length type` is `Duration (days)`, duration is `30`, price is `0`, and `Active` is ON. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-11` | `End of month` Plan | Live | `Create Plan` form is open. | 1. Select `End of month` as the `Length type`.<br>2. Complete the form and save.<br>3. Reopen the plan. | Plan is saved and `End of month` is still selected. See Open Question 3 for the date rule. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-12` | Rich-Text Plan Description | Live | `Create Plan` form is open. | 1. Enter text and apply bold, a heading, a list, and a color.<br>2. Use undo and redo.<br>3. Save and reopen. | Editor actions work and the formatting is kept after saving. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-13` | Delete Membership Plan as `Admin` | Live | An unsold test plan exists. | 1. Click `Delete` and confirm.<br>2. Search for the plan. | Plan is no longer listed. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc1-edit-delete-membershipplan.spec.js`) |
| `TC-CAT-POS-14` | Edit Service Plan | Live | A test service exists. | 1. Click `Edit`.<br>2. Change name, sessions, validity, minutes, price, and description.<br>3. Save and search for the new name. | Row shows the new name, sessions, price, validity, and Active status. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc3-edit-delete-serviceplan.spec.js`; minutes and description are entered but not asserted) |
| `TC-CAT-POS-15` | Delete Service Plan as `Admin` | Live | An unsold test service exists. | 1. Click `Delete` and confirm.<br>2. Search for the service. | Service is no longer listed. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc3-edit-delete-serviceplan.spec.js`) |
| `TC-CAT-POS-16` | Create Service Form Defaults | Live | `Admin` on `/session-plans`. | 1. Click `Add Service` and check the values before typing. | `Personal Training`, `Workout`, `Redeemable`, `8` sessions, `30` validity days, `60` minutes, `Assign staff at sale` = `Optional`, `Membership required to purchase` = `Required`, `Gym access while active` = `No gym access`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-17` | Service Types & Categories | Live | `Create Service` form is open. | 1. Open `Service type`.<br>2. Open `Category`.<br>3. Save one service that does not use the defaults. | Types: `Group Classes`, `Personal Training`, `Body Massage`, `Physiotherapy`, `Custom`. Categories: `Workout`, `Cardio`, `Yoga`, `Other`. The chosen values are kept. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-18` | `Assignable` Service | Live | `Create Service` form is open. | 1. Select `Assignable`.<br>2. Complete the visible fields and save.<br>3. Reopen the service. | Service is saved and `Assignable` is still selected. | - [ ] Pass<br>- [ ] Fail | `Pending` (`PlansPage.createServicePlan()` supports `mode`) |
| `TC-CAT-POS-19` | Free Service | Live | `Create Service` form is open. | 1. Select `Free`.<br>2. Complete the form and save. | Service is saved without a charge. Switching back to `Paid` allows a price again. | - [ ] Pass<br>- [ ] Fail | `Pending` (`PlansPage.createServicePlan()` supports `pricing`) |
| `TC-CAT-POS-20` | Service Plans List | Live | Services of more than one type exist. | 1. Navigate to `/session-plans`.<br>2. Check the columns.<br>3. Use the service type and `Status` filters. | Columns are `SERVICE`, `PRICE`, `VALIDITY`, `STATUS`, `ACTIONS`. Filtered rows and counts match. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-21` | Create Package | Live | An active plan, service, facility plan, and product exist. | 1. On `/packages`, start a new package.<br>2. In `Details`, enter `Title *`, `Membership plan *`, and `Category *`.<br>3. In `Items`, add a service, facility, and product.<br>4. Review `Total` and save. | All 3 steps can be completed and the package is listed. The spec did not verify steps 2 and 3 with saved data; record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-22` | Package `Details` Options | Live | Package wizard is open on step 1. | 1. Check `Active`.<br>2. Open `Category` and `Goal`.<br>3. Check `Running dates`. | `Active` is ON. Categories: `General`, `Couple`, `Family`, `Women`, `Students`, `Seniors`, `Corporate`. Goals: `None`, `Weight Loss`, `Muscle & Strength`, `Yoga & Meditation`, `Cardio & Zumba`, `Sports & Swimming`. `Starts` and `Ends` are optional. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-23` | Packages List | Live | Signed in as `Admin`. | 1. Navigate to `/packages`. | Columns are `PACKAGE`, `INCLUDES`, `PRICE`, `RUNNING`, `STATUS`, `ACTIONS`. An empty list is handled cleanly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-24` | Create, Edit & Delete Charge | Live | `Admin` on `/fees`. | 1. Click `Add Fee`.<br>2. Enter a unique `Fee Name`, a description, an amount, and the tag `joining_fee`. Save.<br>3. Edit the amount.<br>4. Delete the charge. | Charge is listed under `CHARGE` and `AMOUNT`, shows the new amount after editing, and is removed after deletion. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SalesPage.createCharge()`, `editCharge()`, `deleteCharge()`) |
| `TC-CAT-POS-25` | Charge Form Fields | Live | `Admin` on `/fees`. | 1. Click `Add Fee` and review the form. | Shows `Fee Name`, `Description`, `Amount` (default `0`), and `Tags` with `Optional POS filter labels (e.g. joining_fee, penalty).` There is no active switch, frequency, or tax/HSN field. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-26` | Save Draft Offer | Live | `Admin` opens `/offers` directly. | 1. Click `Add Offer`.<br>2. Enter a name, percentage, description, and `Valid Till`.<br>3. In `Select items`, choose items from `Membership Plans` and `Session Packs`.<br>4. Click `Save Draft`. | `Percentage (%)` starts at `10`. Offer is listed as a draft with its percentage and valid-till date. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-POS-27` | Publish Offer & Open Public Page | Live / Legacy | **Throwaway branch or workspace.** A draft offer with at least one item. | 1. Click `Publish`.<br>2. Open the public URL from the share dialog while signed out. | Form shows `Prices will be snapshotted on publish.` Offer becomes public, and a share dialog shows a URL and QR code. The page shows pricing and gym contact, with no checkout. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify required fields, limits, role restrictions, and unavailable catalog items.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-NEG-01` | Negative or Zero Plan Price | Live / Legacy | `Create Plan` form is open. | 1. Enter `-50` as the price and try to save.<br>2. Repeat with `0`. | `-50` is blocked with a validation message. `0` is accepted, because the documented minimum is `0`. *(The former rule that zero is invalid is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-02` | Zero or Negative Plan Duration | Legacy | `Create Plan` form is open with `Duration (days)`. | 1. Enter `0` and try to save.<br>2. Repeat with `-10`. | Both are blocked. The documented minimum is 1 day. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-03` | Duplicate Plan Name | Derived | A test plan exists. | 1. Create another plan with the same name. | Record actual behavior. The spec has no unique-name rule (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-04` | Missing Plan or Service Name | Live / Legacy | `Create Plan` form, then `Create Service` form. | 1. Leave the name blank and complete the other fields.<br>2. Try to save. | Saving is blocked and the name field is indicated. No record is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-05` | Service Validity Out of Range | Live | `Create Service` form is open. | 1. Try `Validity (days)` = `-5`, `0`, and `1826`. | Each value is rejected or corrected. The allowed range is `1–1825`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-06` | Inactive Default Staff | Live | A test service whose default staff was later made inactive. Do not deactivate a shared account. | 1. Open the service at POS (`Services` tab).<br>2. Check the service configuration alert and the `Invoice Preview`. | Staff name or a clear message is shown, never an internal ID. **Known defect:** the raw staff ID is displayed in both places. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-07` | Service Sessions Below Minimum | Live | `Create Service` form is open. | 1. Enter `0` in `Number of sessions`.<br>2. Repeat with `-1`. | Each value is rejected or corrected. The minimum is `1`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-08` | Minutes per Session Out of Range | Live | `Create Service` form is open. | 1. Enter `0`, then `481`, in `Minutes per session`. | Each value is rejected or corrected. The allowed range is `1–480`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-09` | Service Price Out of Range | Live | `Create Service` form is open with `Paid`. | 1. Enter `-1`, then `1000001`.<br>2. Try to save each. | Neither value is stored. The allowed range is `0–1,000,000`. **Known data issue:** `SrvPlan DQCG` holds a 200+ digit price. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-10` | Package Missing Required Details | Live | Package wizard is open on step 1. | 1. Leave `Title *`, `Membership plan *`, and `Category *` empty one at a time.<br>2. Try to continue. | The wizard does not accept a package that is missing any of the 3 required fields. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-11` | Invalid Charge | Legacy | `Create Fee` form is open. | 1. Save with a blank `Fee Name`.<br>2. Save with a negative `Amount`. | Both are blocked. An amount of `0` is allowed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-12` | Publish Offer Without Items | Legacy | `Create Offer` form is open. | 1. Complete all fields but add no items.<br>2. Check `Publish`. | Offer cannot be published. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-13` | Offer Percentage or Date Invalid | Legacy | `Create Offer` form is open. | 1. Try percentages `-1` and `101`.<br>2. Leave `Valid Till` empty and try to save. | Percentages outside `0–100` and a missing date are not accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-14` | Signed-Out User Opens `/offers` | Live | Signed out. | 1. Open `/offers` directly. | Redirected to `/signin?callbackUrl=%2Foffers`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-15` | `Receptionist` & `Trainer`: Read-Only Membership Plans | Derived | Signed in as each role. | 1. Navigate to `/plans`.<br>2. Look for add, edit, and delete controls. | List is visible. `Add Plan`, the `ACTIONS` column, `Edit`, and `Delete` are hidden. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc-create-membershipplan.spec.js`, `ptc1-edit-delete-membershipplan.spec.js`) |
| `TC-CAT-NEG-16` | `Receptionist` & `Trainer`: Read-Only Service Plans | Derived | Signed in as each role. | 1. Navigate to `/session-plans`.<br>2. Look for add, edit, and delete controls. | List is visible. `Add Service`, the `ACTIONS` column, `Edit`, and `Delete` are hidden. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc2-create-serviceplan.spec.js`, `ptc3-edit-delete-serviceplan.spec.js`) |
| `TC-CAT-NEG-17` | `Manager` Cannot Delete Plans or Services | Derived | Signed in as `Manager`. | 1. Create and edit a test plan on `/plans`.<br>2. Repeat with a service on `/session-plans`.<br>3. Look for `Delete`. | Create and edit work. `Delete` is hidden on both pages. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/planandsetupmanagement/ptc1-edit-delete-membershipplan.spec.js`, `ptc3-edit-delete-serviceplan.spec.js`) |
| `TC-CAT-NEG-18` | Staff Access to Packages, Charges & Offers | Legacy | Signed in as `Manager`, `Receptionist`, then `Trainer`. | 1. Open `/packages`, `/fees`, and `/offers` with each role. | Access matches the permissions shown in `/staff/roles`. The spec did not test staff access to packages (see Open Question 7). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-19` | Sell an Inactive Service | Legacy | An inactive test service exists. | 1. Open POS and look for the service in `Services`. | Service cannot be sold. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-20` | Service Requires Membership | Live / Legacy | A service with `Membership required to purchase` = `Required`; a member with no active membership. | 1. Try to sell only the service.<br>2. Add a membership to the same cart and try again. | First checkout is rejected. The second is allowed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-21` | Staff Required at Sale | Live / Legacy | A service with `Assign staff at sale` = `Required` and no default staff. | 1. Try to sell it without choosing staff. | Sale is blocked until a staff member is chosen. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-NEG-22` | Plan Limit by Tier | Legacy | **Separate `Free` or `Basic` test workspace.** | 1. Create plans up to the limit (`Free`: 3, `Basic`: 10).<br>2. Try to add one more. | Creation is blocked with an upgrade message. `Growth` and higher have no limit. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify boundaries, catalog snapshots, repeated clicks, and unusual input.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-EDGE-01` | Very Long Plan Duration | Derived | `Create Plan` form is open. | 1. Enter `3650` days and save.<br>2. Reopen the plan. | Value is handled safely. No maximum is documented for membership plans; record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-02` | Decimal Price | Derived | `Create Plan` form is open. | 1. Enter `999.99` and save.<br>2. Compare the list and POS prices. | Price is handled the same way in both places. Decimal and rounding rules are not documented; record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-03` | Rapid Double-Click on `Save` | Derived | Valid details entered in the `Create Plan` form. | 1. Click `Save` several times rapidly.<br>2. Search for the plan. | Exactly one plan is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-04` | Edit or Deactivate Plan with Active Subscribers | Legacy | A test plan with an active test subscriber. | 1. Change the plan's duration and price.<br>2. Turn `Active` OFF.<br>3. Check the subscriber. | Existing subscription keeps its dates and sold values. Changes affect future sales only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-05` | Service Validity Boundaries | Live | `Create Service` form is open. | 1. Save one service with `1` day and one with `1825` days. | Both are saved and shown correctly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-06` | Service Minutes & Price Boundaries | Live | `Create Service` form is open. | 1. Save with `1` minute and price `0`.<br>2. Save with `480` minutes and price `1000000`. | Boundary values are accepted and displayed correctly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-07` | Service Name Length | Live | `Create Service` form is open. | 1. Enter 100 characters, then try to add one more. | Counter reaches `100/100`. No more than 100 characters are saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-08` | Offer Price Calculation | Live / Legacy | `Create Offer` form with a plan priced ₹999. | 1. Set `15` percent.<br>2. Check the offer price.<br>3. Repeat with `0` and `100`. | Offer price is `round(price × (1 − percent / 100))`: ₹849, ₹999, and ₹0. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-09` | Offer Keeps Its Published Price | Live | **Throwaway branch or workspace.** A published test offer. | 1. Change the source plan's price.<br>2. Reopen the public offer. | Offer still shows the price saved when it was published. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-10` | Expired Offer | Legacy | A published offer whose `Valid Till` date has passed. | 1. Open the public page.<br>2. Check the status on `/offers`. | Public page shows an "Expired" chip. **Known limitation:** the stored status does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-11` | Offers Are Separate from Coupons | Live / Legacy | A published test offer. | 1. Sell the offer's plan at POS.<br>2. Check the price and the `Coupon code` field. | The offer price is not applied. `Coupon code` is a separate feature (checklist 07). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-12` | Packages with Past or Reversed Running Dates | Derived | Package wizard is open on step 1. | 1. Set `Ends` before `Starts`.<br>2. Repeat with both dates in the past. | Reversed dates are blocked. Record how a past range is handled; the spec defines neither rule. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-13` | Script in Name or Description | Derived | `Create Plan` form is open. | 1. Enter `<script>alert(1)</script>` in the name and description.<br>2. Save, then view the plan in the list and at POS. | Script never runs. Any saved value is shown as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-CAT-EDGE-14` | Branch Separation | Legacy | Two test branches. | 1. Create a plan in one branch.<br>2. Switch branch and check `/plans`. | Plan is not listed in the other branch, because catalogs are stored per branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw staff ID shown | A service with an inactive default staff member shows an internal ID in the POS Service configuration alert and `Invoice Preview`. | `TC-CAT-NEG-06` | - [ ] |
| Invalid stored price | `SrvPlan DQCG` on `/session-plans` has a 200+ digit price even though the field maximum is `1,000,000`. | `TC-CAT-NEG-09` | - [ ] |
| Hidden routes | `/offers` and `/facilities` work but are not linked from `/setup` or the sidebar. | `TC-CAT-POS-08`, `TC-CAT-POS-26` | - [ ] |
| Offers never expire in storage | Only the public page shows an "Expired" chip (legacy code reference). | `TC-CAT-EDGE-10` | - [ ] |
| Public offer page may fail | The page may load an offer without its branch (legacy code reference). | `TC-CAT-POS-27` | - [ ] |
| Offer notification text may be wrong | The notification reads different field names from the ones saved on the offer (legacy code reference). | `TC-CAT-POS-27` | - [ ] |
| No plan freeze, grace, capacity, or branch access | These fields do not exist on the plan form. | `TC-CAT-POS-06` | - [ ] |

### Open Questions for the Product Team
1. **Validation messages:** What is the approved wording for missing names and out-of-range prices, durations, sessions, validity, and minutes? (`TC-CAT-NEG-01`, `NEG-02`, `NEG-04`, `NEG-05`, `NEG-07` to `NEG-13`)
2. **Duplicate names:** Should two plans or services in one branch be allowed to share a name? (`TC-CAT-NEG-03`)
3. **`End of month`:** How is the end date calculated, and is `Duration (days)` still required? (`TC-CAT-POS-11`)
4. **Limits and decimals:** Is there a maximum plan duration or price, and are decimals allowed? (`TC-CAT-EDGE-01`, `EDGE-02`)
5. **Packages:** What are the rules for `Items`, `Total`, running dates, and access by role and tier? (`TC-CAT-POS-21`, `NEG-18`, `EDGE-12`)
6. **Staff at sale:** Spec 05 says `Assign staff at sale` defaults to `Optional`, but spec 07 lists `Staff *` as required in the POS `Services` tab. Which is correct? (`TC-CAT-NEG-21`)
7. **Staff permissions:** Only `Admin` was audited live. Please confirm the role rules used by the Playwright tests and define access to `/packages`, `/fees`, and `/offers`. (`TC-CAT-NEG-15` to `NEG-18`)
8. **Offers:** Is `/offers` still a supported feature, or should the route be removed? (`TC-CAT-POS-26`, `POS-27`)

---

## 5. Playwright Automation Guidelines: Plans & Services

### Current state
- `tests/planandsetupmanagement/` covers create, edit, delete, and role restrictions for membership and service plans across 3 branches and 4 roles. Facility plan tests in the same folder belong to checklist 19.
- `pages/PlansPage.js` covers `/plans` and `/session-plans`. `pages/SalesPage.js` has locators and methods for `/fees`, but no test uses them.
- There is no page object or test for `/setup`, `/packages`, or `/offers`.
- The POS tests in `tests/posmanagement/` sell an existing plan or service. They do not check that a newly created, edited, or inactive item is handled correctly at POS.

### Guidelines
1. **Page Objects:** Extend `PlansPage.js`. Add separate page objects for packages and offers.
2. **Missing locators:** Add `Length type` and the description editor to `PlansPage.js`. Its "Facilities & Lockers" card is not one of the 5 cards in the spec; check it before use.
3. **Status filters:** `PlansPage.js` models the service status filter as radio buttons, while the spec records `Status: All`. Confirm the control before automating `TC-CAT-POS-20`.
4. **Reuse options:** `createServicePlan()` already accepts service type, category, mode, pricing, staff assignment, membership requirement, and access policy. Save, then reopen the service to assert them.
5. **Unique names:** Generate a unique name per test, as the current tests do.
6. **Clean up:** The create tests and the `Manager` edit tests leave records behind. Delete new test data as `Admin`.
7. **Counts:** Do not hard-code audit counts such as `All 25`. They change with test data.
8. **Membership requirement:** New services default to `Required`. Set `Not required`, or use a member with an active membership, when a test sells a service.

### Suggested automation order
1. `TC-CAT-POS-10`, `POS-16`, `NEG-04`, `NEG-05`, `NEG-07`, `NEG-08`, `NEG-09` — form defaults and validation; little or no saved data
2. `TC-CAT-POS-08`, `POS-09`, `POS-20`, `POS-23`, `NEG-14` — navigation, lists, and access
3. `TC-CAT-POS-24`, `POS-03`, `POS-07`, `NEG-20`, `NEG-21` — charges and POS rules

### Execution Commands
```bash
# Membership plan tests
npx playwright test tests/planandsetupmanagement/ptc-create-membershipplan.spec.js --project=all-branches
npx playwright test tests/planandsetupmanagement/ptc1-edit-delete-membershipplan.spec.js --project=all-branches

# Service plan tests
npx playwright test tests/planandsetupmanagement/ptc2-create-serviceplan.spec.js --project=all-branches
npx playwright test tests/planandsetupmanagement/ptc3-edit-delete-serviceplan.spec.js --project=all-branches

# One branch only
npx playwright test tests/planandsetupmanagement/ptc-create-membershipplan.spec.js --project=all-branches --grep "@branch-main"
```

> Shortcuts: `npm run test:membership-plan` and `npm run test:service-plan`.
