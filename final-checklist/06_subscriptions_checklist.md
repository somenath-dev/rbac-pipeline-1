# 06 — Subscriptions Manual & Automation QA Checklist

This checklist translates the ScoreFit Subscriptions business specification (`docs/business-specification/06-subscriptions.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/sales/memberships` (`/subscriptions` redirects here), `/members/:id` (`Subscriptions` tab), `/sales-access`, `/member-settings`, and the POS `New Sale` dialog (`Memberships` tab)
- **Coverage**: Memberships list, `Edit subscription`, start date at sale, queued renewals, renewal and late-fine settings, pause and reactivation, daily expiry and activation, and cancellation through sale correction.
- **Dates**: The business calendar is `Asia/Kolkata`. Daily processing is documented to start at `00:30` IST.
- **Test data safety**: Each POS sale creates real orders, invoices, and payments in the test workspace. Use throwaway members. `/sales-access` and `/member-settings` affect the shared workspace, so note the original values and restore them after testing.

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

**Goal:** Verify that memberships are created, listed, edited, renewed, paused, and resumed correctly.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-POS-01` | Subscription Record Created from a Sale | Live / Legacy | Throwaway member with no plan; an active 30-day plan. | 1. Sell the plan at POS with `Auto` start and `Full paid`.<br>2. Find the member on `/sales/memberships`. | One Active row is shown with the correct plan. Start date is today, end date is today + 30 days, and payment is paid. *(There is no documented "Add Subscription" button; subscriptions come from a sale.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` completes the sale but does not check this list or the dates) |
| `TC-SUB-POS-02` | Pause a Subscription | Live / Legacy | Throwaway member with an active subscription. | 1. Open the member and click `Pause`.<br>2. In `Pause member items`, set `Start date` to today and `Number of days to pause` to `14`.<br>3. Enter a `Reason *`, select the subscription, and submit. | `Maximum reactivation date` is shown and the subscription becomes paused. *(The end date is extended on reactivation, not when the pause starts.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-03` | Early Reactivation | Legacy | Subscription was paused for 14 days and 5 days have been used. Note its original end date. | 1. Reactivate the paused item.<br>2. Check the new end date. | Subscription is active again. End date moves by the 5 days actually paused, not by 14. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-04` | Renew Before Expiry (Queued Subscription) | Live / Legacy | Throwaway member with an active subscription. | 1. Sell another membership with `Subscription Start Date` = `Auto`.<br>2. Open the `Upcoming` filter on `/sales/memberships`. | POS shows `Starts after the current subscription`. New subscription is Upcoming, starts 1 day after the current end date, and has no end date yet. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` uses `Auto` but does not check the queue or dates) |
| `TC-SUB-POS-05` | Membership Sale Activates Member | Live / Legacy | Any test member; an inactive member gives the strongest result. | 1. On `/members`, click `Sell`.<br>2. Add a membership with `Auto` start.<br>3. Choose `Full paid` and `Cash`, then complete the sale.<br>4. Check the member's status. | Receipt shows the member, plan, completed order, paid payment, and paid invoice. Member is Active. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`; `Admin`, `Manager`, `Receptionist`) |
| `TC-SUB-POS-06` | Cancel a Subscription | Live / Legacy | **Throwaway sale.** Signed in as `Admin`. | 1. Open the membership's order and choose `More actions` → `Correct sale`.<br>2. Confirm the correction.<br>3. Check the subscription and the member. | Order is refunded. Subscription becomes Cancelled and the member's status is recalculated. *(`Edit subscription` cannot change the status, so there is no direct cancel button.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/refundpermit/rtc1-refund.spec.js` asserts the refund, not the subscription) |
| `TC-SUB-POS-07` | Memberships List | Live | Signed in as `Admin`. | 1. Navigate to `/sales/memberships`.<br>2. Check the view switcher and columns.<br>3. Sort by `START DATE`. | Views are `Orders`, `Memberships`, `Services`, `Facilities`. Columns are `MEMBER`, `CODE`, `PLAN`, `START DATE`, `END DATE`, `STATUS`, `PAYMENT`, `ACTIONS`. Sorting works. | - [ ] Pass<br>- [ ] Fail | `Pending` (locators in `SalesPage.js`) |
| `TC-SUB-POS-08` | Status Filters | Live | Subscriptions exist in several states. | 1. Select `All`, `Active`, `Upcoming`, `Expired`, then `Cancelled`. | Each filter shows only matching rows and its count is correct. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SalesPage.filterMembershipByStatus()`) |
| `TC-SUB-POS-09` | Legacy Route Redirect | Live | Signed in as `Admin`. | 1. Open `/subscriptions` directly. | Redirected to `/sales/memberships`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-10` | Edit Start Date | Live | Throwaway active subscription. | 1. Click `Edit`.<br>2. Change `Start Date`.<br>3. Save. | Helper text is `A new start date moves the end date to match the plan.` End date is recalculated and the list shows both new dates. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-11` | Extend End Date | Live | Throwaway active subscription. | 1. Click `Edit`.<br>2. Choose a later `End Date`.<br>3. Save. | Helper text is `Pick a later date to extend this membership.` The new end date is saved and the start date does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-12` | Custom Start Date at POS | Live / Legacy | Throwaway member with no active or paused plan. | 1. In POS, choose a membership and select `Custom Date`.<br>2. Choose a future date and complete the sale. | Subscription is Upcoming with the chosen start date and no end date yet. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-13` | Member `Subscriptions` Tab | Live | A member with more than one subscription. | 1. Open `/members/:id` → `Subscriptions`.<br>2. Compare it with `/sales/memberships`. | The member's subscriptions are listed with the same plans, dates, and statuses. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-14` | Renewal Settings | Live | Signed in as `Admin`. Note the current values. | 1. Navigate to `/sales-access` and find `Renewals`.<br>2. Change each value, save, and reload.<br>3. Restore the original values. | Shows `Suggest what to renew`, two start date rules (`On the day they renew`, `The day after the old plan ended`), `Charge a fine for late renewal`, `Grace period`, and `Fine per late day`. Changes are kept after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-15` | Renewal Start Date Rules | Derived | Two throwaway members whose plans have ended. | 1. Set `On the day they renew` and renew the first member.<br>2. Set `The day after the old plan ended` and renew the second.<br>3. Restore the setting. | First renewal starts on the renewal date. Second starts the day after the old end date. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-16` | Late Renewal Fine | Derived | Fine is ON with a `5`-day grace period and `₹20 / day`. Members who expired 3 and 10 days ago. | 1. Start a renewal for each member.<br>2. Check the total before paying. | No fine is added within the grace period. A fine is added after it. See Open Question 3 for the exact amount. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-17` | Pause Policy Settings | Live | Signed in as `Admin`. Note the current values. | 1. Navigate to `/member-settings` → `Member Pause`.<br>2. Review each value. | Audited values: `Enable member pause` ON, minimum `1` day, maximum `90` days, `Require pause reason` ON, `Allow partial pause` ON, `Auto-select access items` OFF. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-18` | Partial Pause | Live / Legacy | Throwaway member with an active membership and an active service pack. `Allow partial pause` is ON. | 1. Open `Pause member items`.<br>2. Select only the membership and submit. | Membership is paused. The service pack stays active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-POS-19` | Several Memberships in One Cart | Legacy | Throwaway member with no plan. | 1. Add two membership plans to one cart.<br>2. Complete the sale. | First subscription is Active. Second is Upcoming and queued after the first, with no overlap. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Policy Constraints)

**Goal:** Verify read-only fields, pause limits, date rules, and access restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-NEG-01` | Zero or Negative Pause Duration | Live | `Pause member items` is open for a throwaway member. | 1. Enter `0` days and submit.<br>2. Repeat with `-5`. | Both are rejected. The minimum is `1` day. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-02` | Pause Longer than the Maximum | Live | Maximum pause is `90` days. | 1. Enter `91` days and submit. | Pause is rejected or corrected to the maximum. *(The limit is set per workspace in `/member-settings`, not per plan.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-03` | Pause an Expired or Cancelled Subscription | Legacy | Members whose only subscription is expired or cancelled. | 1. Open `Pause member items` for each member. | The expired or cancelled subscription cannot be paused. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-04` | Overlapping Memberships | Live / Legacy | Throwaway member with an active subscription. | 1. In POS, choose another membership with `Custom Date`.<br>2. Choose a date before the current end date and try to complete the sale. | No second overlapping active subscription is created. The sale is rejected, or the overlapping subscription is cancelled afterwards. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-05` | Read-Only Fields in `Edit subscription` | Live | Any test subscription. | 1. Click `Edit`.<br>2. Try to change `Plan`, `Status`, and `Payment Status`. | All 3 fields are disabled. Only `Start Date` and `End Date` can be edited. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-06` | End Date Before Start Date | Derived | Throwaway active subscription. | 1. Click `Edit`.<br>2. Set `End Date` before `Start Date` and try to save. | Saving is blocked. No message is defined in the spec. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-07` | Pause Without a Reason | Live | `Require pause reason` is ON. | 1. Open `Pause member items`.<br>2. Leave `Reason *` empty and submit. | Pause is blocked until a reason is given. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-08` | Pause with No Item Selected | Derived | `Pause member items` is open. | 1. Complete the form but leave every item unchecked.<br>2. Submit. | Nothing is paused and the user is told to choose an item. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-09` | Member Pause Disabled | Derived | **Dedicated test workspace.** `Enable member pause` is OFF. | 1. Open a member with an active subscription.<br>2. Look for `Pause`. | A new pause cannot be started. Restore the setting after the test. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-10` | `Subscription settings` Opens the Wrong Page | Live | Signed in as `Admin`. | 1. On `/sales/memberships`, click `Subscription settings`. | **Known defect:** opens `/plans`. Renewal settings are in `/sales-access`. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SalesPage.openSubscriptionSettings()`) |
| `TC-SUB-NEG-11` | `Trainer` Cannot Sell a Membership | Derived | Signed in as `Trainer`. | 1. On `/members`, check a member row.<br>2. Open the member's details. | `Sell` is hidden in both places. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`) |
| `TC-SUB-NEG-12` | Staff Without Subscription Permissions | Legacy | Test role without `subscriptions` permissions. Do not change a shared role. | 1. Open `/sales/memberships`.<br>2. Look for `Edit`. | Without read access, no data is shown. With read access only, editing is not possible. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-13` | Inactive Plan Cannot Be Sold | Legacy | An inactive membership plan exists. | 1. Open POS → `Memberships`.<br>2. Look for the plan. | Plan cannot be sold. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-NEG-14` | Unpaid or Partly Paid Membership | Live / Legacy | **Throwaway member.** | 1. Sell a membership as `Unpaid`.<br>2. Repeat with `Partial` for another member.<br>3. Check `PAYMENT` on `/sales/memberships`. | Payment is shown as pending, not paid, in both cases. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Date Arithmetic)

**Goal:** Verify date calculations, daily processing, queued plans, and pause boundaries.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SUB-EDGE-01` | Leap Year End Date | Legacy | Throwaway member; a 30-day plan; past dates are allowed in `Custom Date`. | 1. Sell the plan with start date `01/02/2024`.<br>2. Check the end date and status. | End date is `02/03/2024` (30 calendar days, including 29 February). Subscription is Expired. *(The former expected date, 29/02/2024, did not match the 30-day rule.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-02` | Daily Expiry | Legacy | Throwaway subscription that ends today, with no queued plan. | 1. Check the status today.<br>2. Check again the next day after `00:30` IST processing. | It stays Active through its end date. The next day it is Expired and the member's status is recalculated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-03` | Pause Across Month or Year End | Legacy | Throwaway subscription that can be paused across a month or year change. | 1. Pause it, for example, from 25 December.<br>2. Reactivate it on 10 January.<br>3. Compare the old and new end dates. | End date moves by the actual number of paused days, with no error at the month or year change. See Open Question 5 for the day count. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-04` | Renewal During Daily Processing | Legacy | Throwaway subscription ending today. | 1. Sell a renewal close to `00:30` IST.<br>2. Check both subscriptions after processing. | Old subscription is Expired and exactly one new subscription exists. There is no overlap or duplicate. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-05` | Upcoming Subscription Activates | Legacy | Throwaway member with a plan ending today and one queued renewal. | 1. Check the renewal the next day after `00:30` IST processing. | Renewal becomes Active and receives an end date based on the plan's duration. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-06` | Two Queued Renewals | Legacy | Throwaway member with two Upcoming subscriptions. | 1. Let the current subscription expire.<br>2. Check both queued subscriptions after processing. | Only one becomes Active. The other stays Upcoming until the first has ended. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-07` | Pause Duration Boundaries | Live | Maximum pause is `90` days. | 1. Pause one throwaway member for `1` day.<br>2. Pause another for `90` days. | Both are accepted. `Maximum reactivation date` matches the number of days, counting the start date as day 1. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-08` | Maximum Pause Reached | Legacy | A paused throwaway subscription whose maximum reactivation date has passed. | 1. Check the subscription after the date passes. | Subscription is reactivated automatically and its end date is extended by the paused days. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-09` | Pause with a Queued Renewal | Legacy | Throwaway member with an active and an Upcoming subscription. | 1. Pause the active subscription for 14 days, then reactivate it.<br>2. Check the Upcoming subscription. | **Known behavior:** the Upcoming subscription is cancelled if the extended end date overlaps its start date. Record the result (see Open Question 6). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-10` | Sell While the Current Plan Is Paused | Legacy | Throwaway member with a paused subscription. | 1. Sell another membership with `Auto` start. | New subscription is Upcoming, not Active. It starts 1 day after the end date the paused plan had before the pause. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-11` | Plan Edited After Sale | Legacy | Throwaway member with an active subscription. | 1. Change the plan's price and duration on `/plans`.<br>2. Check the subscription. | Its existing dates and sold values do not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-12` | Backdated Sale That Has Already Ended | Legacy | Throwaway member; past dates are allowed in `Custom Date`. | 1. Sell a 30-day plan with a start date more than 30 days ago. | Subscription is created as Expired and does not make the member Active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-13` | Rapid Double-Click on `Complete sale` | Derived | **Throwaway member.** Membership is in the cart. | 1. Click `Complete sale` several times rapidly.<br>2. Check orders and subscriptions. | Exactly one order and one subscription are created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-14` | Late Fine Boundary | Derived | `Grace period` is `5` days. Members who expired 5 and 6 days ago. | 1. Start a renewal for each member and compare the totals. | No fine on day 5. A fine is added on day 6. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-15` | No Automatic Renewal | Legacy | Throwaway member with an ending plan and no queued plan. | 1. Let the plan end.<br>2. Check orders and payments. | Subscription expires. No new subscription, order, or charge is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SUB-EDGE-16` | Expiry Notices | Legacy | **Sends real notifications.** Throwaway member linked to a test phone; no queued plan. | 1. Let the plan reach 7 days, 3 days, and then past its end date. | Member receives notices 7 and 3 days before expiry and one after expiry. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Wrong settings link | `Subscription settings` on `/sales/memberships` opens `/plans` instead of `/sales-access`. | `TC-SUB-NEG-10` | - [ ] |
| Status cannot be edited | `Plan`, `Status`, and `Payment Status` are read-only, so there is no direct cancel action. | `TC-SUB-NEG-05`, `TC-SUB-POS-06` | - [ ] |
| No automatic renewal or recurring billing | Only plans that were already sold are activated (legacy code reference). | `TC-SUB-EDGE-15` | - [ ] |
| No proration | A mid-cycle plan change is not calculated (legacy code reference). Upgrades and downgrades are not documented. | None | - [ ] |
| Queued plan may be cancelled | Extending a paused plan can cancel an overlapping Upcoming plan (legacy code reference). | `TC-SUB-EDGE-09` | - [ ] |

### Open Questions for the Product Team
1. **Validation messages:** What is the approved wording for invalid pause days, a missing reason, overlapping dates, and invalid edited dates? (`TC-SUB-NEG-01`, `NEG-02`, `NEG-04`, `NEG-06` to `NEG-08`)
2. **Paused subscriptions:** `/sales/memberships` has no Paused filter. Where should paused subscriptions appear? (`TC-SUB-POS-02`, `POS-08`)
3. **Late fine:** Is the fine counted from the day after expiry or the day after the grace period? How is it shown at POS? (`TC-SUB-POS-16`, `EDGE-14`)
4. **`End of month` plans:** Date rules in this module only cover a number of days. How are end dates calculated for `End of month` plans? (`TC-SUB-POS-10`, `EDGE-05`)
5. **Paused days:** Does the reactivation date itself count as a paused day? (`TC-SUB-POS-03`, `EDGE-03`)
6. **Queued renewal after a pause:** Should a paid Upcoming plan be cancelled, or moved to a later date? (`TC-SUB-EDGE-09`)
7. **Queued start date:** The spec gives two rules for activation: start today, or start on the latest of the stored date, today, and the day after the old plan. Which is correct? (`TC-SUB-EDGE-05`)
8. **Overlapping sale:** Should POS reject the sale, or accept it and cancel the subscription later? (`TC-SUB-NEG-04`)

---

## 5. Playwright Automation Guidelines: Subscriptions

### Current state
- No test opens `/sales/memberships`, `/sales-access`, `/member-settings`, or the pause dialog.
- `tests/posmanagement/postc1-salemembership.spec.js` sells a membership in each branch and asserts the receipt and the member's Active status. It does not check subscription dates, payment status, or queue order.
- That test prefers an inactive member and then reuses the same member for the other roles. Later sales should create queued plans, but this is not asserted.
- `pages/SalesPage.js` covers the `/sales/memberships` list and filters. `pages/MembershipsPage.js` uses `/members/memberships`, a route that is not in the spec; no test uses it.

### Guidelines
1. **Page Objects:** Use `SalesPage.js` for `/sales/memberships`. Confirm whether `MembershipsPage.js` is still needed.
2. **Missing locators:** Add the `Edit subscription` dialog fields, the pause dialog, and the settings pages.
3. **Custom start date:** `sellMembershipInPos()` only selects the `Auto` start date. Add date selection before automating `TC-SUB-POS-12`, `NEG-04`, `EDGE-01`, or `EDGE-12`.
4. **Daily processing:** Expiry and activation run on the server. `page.clock` changes only the browser's time and cannot trigger them. Use prepared data, or a test-only server trigger if the team provides one.
5. **Dates:** Calculate expected dates in `Asia/Kolkata`, not in the test machine's time zone.
6. **Test data:** Create a new member for each date-based test. Do not reuse members with existing plans.
7. **Settings:** Restore `/sales-access` and `/member-settings` values even when a test fails.

### Suggested automation order
1. `TC-SUB-POS-07`, `POS-08`, `POS-09`, `POS-17`, `NEG-05`, `NEG-10` — read-only checks
2. `TC-SUB-POS-01`, `POS-04`, `POS-12`, `POS-19` — extend the existing sale test with list and date checks
3. `TC-SUB-POS-02`, `NEG-01`, `NEG-02`, `NEG-07` — pause validation

### Execution Commands
```bash
# Membership sale and role restriction tests (creates real test orders)
npx playwright test tests/posmanagement/postc1-salemembership.spec.js --project=all-branches

# Sale correction tests (refunds a completed order)
npx playwright test tests/refundpermit/rtc1-refund.spec.js --project=all-branches
```

> Shortcuts: `npm run test:sales` and `npm run test:refunds` run the related suites. Both change shared data.
