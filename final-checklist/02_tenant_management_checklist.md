# 02 — Tenant Management Manual & Automation QA Checklist

This checklist translates the ScoreFit Tenant Management business specification (`docs/business-specification/02-tenant-management.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/branches`, `/branches/new`, `/billing-invoice`, `/pricing`, `/onboarding?tier=free`, `/tenants` (blocked for `Admin`), `/departments` (404)
- **Coverage**: Workspace Creation, Business ID Rules, Branch Directory and Wizard, Branch Switching, Per-Branch Plans and Billing, Public Pricing, Plan Limits and Gating, Super Admin Access, and Workspace Data Isolation.
- **Covered elsewhere**: `/tenant-settings` and `/settings` fields are in checklist 16. Sign-up, suspended workspaces, and route guards are in checklist 01. Staff seat limits are in checklist 13.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Partial` | Existing code exercises part of the scenario, but no dedicated test asserts all of it. |
| | `Pending` | No automated test exists in this repository. |

### ⚠️ Test data safety
- **Never** delete, rename, or change the plan of `Main Branch`, `max branch`, or `basic branch`. The Playwright suite depends on them.
- Plan changes, resumes, and cancellations affect **real billing state**. Use a throwaway branch and agree the payment method with the team first. Cases marked **Billing** below fall under this rule.
- Creating a workspace or branch leaves permanent data. Use a throwaway account and a clear name such as `QA-<date>`.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify workspace creation, branch management, branch billing, and pricing for valid business owners.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-POS-01` | Create Workspace (Owner Onboarding) | Live / Legacy | Throwaway signed-in account with no workspace. | 1. Open `/pricing` and click `Get started` on the `Free` card.<br>2. Confirm the route is `/onboarding?tier=free`.<br>3. Enter the business details with an unused business ID and submit. | Workspace is created as `Active` on the `Free` tier with a default branch (ID `main`). User becomes `Admin` and enters the CRM at `/`. *(Entry was `/create-business` in older documents; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-02` | Business ID Availability Check | Legacy | On the onboarding form. | 1. Enter an unused business ID of 3 or more characters.<br>2. Leave the field.<br>3. Repeat with an ID that already exists. | The form shows the first ID as available and the second as taken. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-03` | Create Branch | Live / Legacy | Signed in as `Admin`; below the branch limit. **Billing:** throwaway data only. | 1. Navigate to `/branches` and click `Add Branch`.<br>2. On `/branches/new`, enter `Branch Name *` and `Branch ID`.<br>3. Choose an expected members range and a staff & trainers range.<br>4. Complete the wizard. | Branch is created and listed on `/branches`. *(The wizard has no address, city, or phone field in the spec. Steps after these fields are not documented; see Open Question 2.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-04` | Departments Page Is Not Available | Live | Signed in as `Admin`. | 1. Open `/departments` directly. | The route returns 404 Not Found. No department list or `Add` action is shown. *(Replaces "Create Department"; the page no longer exists.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-05` | Workspace Settings Apply to Every Branch | Derived | Signed in as `Admin`; at least 2 branches. Note the original value. | 1. On `/tenant-settings`, change `Short Description` and save.<br>2. Reload the page.<br>3. Switch to another branch and open `/tenant-settings` again.<br>4. Restore the original value. | The new value persists after reload and is the same in both branches, because these settings belong to the workspace. *(Field-level tests are in checklist 16.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-06` | Auto-Generated Business ID | Legacy | On the onboarding form; business ID not edited manually. | 1. Type `Iron Fitness` as the business name.<br>2. Change it to `Gold's Gym Mumbai 2026`. | Business ID updates from the name each time and contains only lowercase letters, numbers, and hyphens, e.g. `iron-fitness`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-07` | No Department Needed to Add Staff | Live / Derived | Signed in as `Admin`; free staff seat. | 1. Navigate to `/staff` and open the add staff form.<br>2. Look for a department field. | Staff can be added without creating a department first. If a department field is shown, record it: departments cannot be managed because `/departments` returns 404. *(Replaces "Multi-Department Assignment to Staff".)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-08` | Branch Directory Content | Live | Signed in as `Admin` in `Demogym`. | 1. Navigate to `/branches`.<br>2. Check the columns and rows. | Columns are `BRANCH NAME`, `PHONE`, `PLAN`, `NEXT RENEWAL`, `STATUS`, and `ACTIONS` (`Edit`, `Delete`). The audited data had 5 active branches: `basic branch`, `Main Branch`, `max branch`, `jhvbhjjhhjh`, `newtown gym`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-09` | Switch Active Branch | Live / Derived | Signed in as `Admin`; on `Main Branch`. | 1. Open the sidebar branch switcher.<br>2. Select `max branch`.<br>3. Open `/members`.<br>4. Switch back to `Main Branch`. | The switcher shows the selected branch, and the page shows that branch's data only. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc1-create-1-member-each.spec.js` switches branch and asserts the switcher label, not the branch data) |
| `TC-TENANT-POS-10` | Add Branch Wizard Fields | Live | Signed in as `Admin`. | 1. Navigate to `/branches/new`.<br>2. Check the fields and options.<br>3. Leave without submitting. | Shows `Branch Name *` and `Branch ID`. Expected members options: `Under 50`, `50–500`, `500–2000`, `2000+`. Staff & trainers options: `Under 3`, `3–10`, `10–25`, `25+`. One option can be selected in each group. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-11` | Branch ID Preview | Live | On `/branches/new` in workspace `demogym`. | 1. Type `qa-branch` in `Branch ID`.<br>2. Leave without submitting. | Preview shows `score.fit/demogym/qa-branch`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-12` | Edit Branch | Live / Legacy | Signed in as `Admin`; throwaway branch. | 1. On `/branches`, click `Edit` for the branch.<br>2. Change the branch name and phone, then save.<br>3. Reload. | New values are shown on `/branches` after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-13` | Delete Branch | Live / Derived | Signed in as `Admin`; empty throwaway branch. | 1. On `/branches`, click `Delete` for the branch and confirm if asked.<br>2. Reload.<br>3. Check `/billing-invoice`. | Branch is removed from `/branches` and stays removed after reload. Record how it appears on `/billing-invoice` (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-14` | Billing Page Lists All Branches | Live | Signed in as `Admin`. | 1. Open Account menu → `Billing`.<br>2. Compare the branch list with `/branches`. | `/billing-invoice` opens and lists the same branches as `/branches`, each with its plan and renewal state. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-15` | Plan Options in `Change plan` | Live | Signed in as `Admin` on `/billing-invoice`. | 1. Click `Change plan` for a branch.<br>2. Check the available plans.<br>3. Close without changing anything. | Offers `Basic`, `Growth`, and `Max`. `Free` is **not** offered. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-16` | Plan Prices in the App | Live | On `/billing-invoice` with the plan options open. | 1. Compare Monthly, 6-month, and Yearly prices with the **Plan reference** table below. | Prices per month before GST match the table, and 18% GST is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-17` | Change Branch Plan | Live / Derived | **Billing:** throwaway branch; payment method agreed. | 1. On `/billing-invoice`, click `Change plan` for the branch.<br>2. Choose another plan and billing period.<br>3. Complete the process.<br>4. Check `/branches`. | The new plan is shown on `/billing-invoice` and `/branches` for this branch only. Other branches keep their plans. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-18` | Cancel Branch Plan | Live / Derived | **Billing:** throwaway branch with an active paid plan. | 1. On `/billing-invoice`, click `Cancel plan` and confirm if asked.<br>2. Reload. | Branch shows `Auto-renew off · access until ...` with an end date, and `Resume plan` is available. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-19` | Resume Branch Plan | Live / Derived | **Billing:** throwaway branch showing `Auto-renew off`. | 1. On `/billing-invoice`, click `Resume plan` and complete the process.<br>2. Reload. | Branch no longer shows `Auto-renew off`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-20` | Invoice History | Live | Signed in as `Admin`; at least one paid invoice. | 1. On `/billing-invoice`, find `Invoice history`.<br>2. Open the link of a paid invoice. | History is a 7-column table. The link opens a Razorpay page at `https://rzp.io/rzp/...` for the same invoice. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-21` | Public Pricing Cards | Live | Signed out. | 1. Navigate to `/pricing`.<br>2. Check the plans and their buttons. | Shows `Free`, `Basic`, `Growth`, and `Max`. `Free` has `Get started`. Paid plans show only `Contact us`; there is no public checkout. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-22` | Public Prices by Billing Period | Live | On `/pricing`. | 1. Switch between monthly, 6 months, and yearly.<br>2. Compare with the **Plan reference** table. | Prices and GST-inclusive totals match the table. `Free` stays ₹0 for every period. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-23` | Plan Limits and Features | Live | On `/pricing`. | 1. Compare each plan's members, staff seats, data history, and SMS with the **Plan reference** table. | Values match the table. Paid plans list Scorefit AI as included. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-24` | `Add a workspace` from Account Menu | Live / Derived | Signed in as a throwaway `Admin`. | 1. Open the Account menu.<br>2. Click `Add a workspace`.<br>3. Leave without submitting. | Workspace creation opens. The current workspace is unchanged after leaving. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-POS-25` | `Coupons` Available on `Max` | Live / Derived | Signed in as `Admin`; active branch is on the `Max` plan. | 1. Navigate to `/payments-workspace/coupons`. | The `Coupons` module opens. *(Coupon tests are in checklist 14.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |

### Plan reference (live, `2026-12-30`)

| Plan | Monthly (incl. GST) | 6 months (total incl. GST) | Yearly (total incl. GST) | Members · Staff | Data history · SMS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Free` | ₹0 | ₹0 | ₹0 | 50 · 1 | Not shown live |
| `Basic` | ₹999 (₹1,179) | ₹899/mo (₹6,365) | ₹699/mo (₹9,898) | 500 · 5 | 12 months · 100 SMS |
| `Growth` | ₹1,499 (₹1,769) | ₹1,299/mo (₹9,197) | ₹1,059/mo (₹14,995) | 2,000 · 10 | 24 months · 500 SMS |
| `Max` | ₹2,999 (₹3,539) | ₹2,599/mo (₹18,401) | ₹2,099/mo (₹29,722) | Unlimited · Unlimited | Unlimited · Unlimited SMS |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify plan restrictions, duplicate prevention, validation, and access control.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-NEG-01` | Duplicate Business ID | Legacy | An existing business ID is known. | 1. On the onboarding form, enter the existing ID.<br>2. Attempt to submit. | Submission is rejected with an error (`already-exists` from the server) and no workspace is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-02` | Invalid Business ID Format | Legacy | On the onboarding form. | 1. Manually enter `Gym@123`, then `my gym`, then `gym_1`.<br>2. Attempt to submit after each. | An ID with uppercase letters, spaces, or symbols is never saved. The form either converts it to lowercase letters, numbers, and hyphens, or blocks submission. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-03` | Branch Limit Reached | Legacy | Workspace already at its plan's branch limit (`Free` allows 1). | 1. Navigate to `/branches`.<br>2. Attempt to add another branch. | Creation is blocked with an upgrade message and no branch is created. *(The limit for paid plans is not documented; `Demogym` has 5 branches. See Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-04` | Branch Creation Without Permission | Legacy | Signed in as staff without `branches:create`. | 1. Check the navigation and settings for branch actions.<br>2. Open `/branches`, then `/branches/new` directly. | Staff member cannot create, edit, or delete a branch. Record whether each page is hidden, redirected, or read-only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-05` | Workspace Update Without Permission | Legacy | Signed in as staff without tenant update permission. | 1. Open `/tenant-settings` directly.<br>2. If the page opens, attempt to change and save a value. | Workspace details cannot be changed: the page is blocked, saving is disabled, or the save is rejected. The value is unchanged for `Admin`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-06` | GST Invoicing Without a GSTIN | Legacy | Signed in as `Admin` on `/tenant-settings`; `Tax ID / GSTIN` is blank. | 1. Turn on `Enable GST tax invoicing`.<br>2. Attempt to save. | Save is blocked with a GSTIN validation message and GST invoicing stays off. *(Malformed GSTIN values are covered in checklist 16, `TC-SET-NEG-01`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-07` | Missing Required Business Details | Legacy | On the onboarding form. | 1. Leave each required field blank in turn: name, type, contact person, email, phone, address.<br>2. Attempt to submit. | Submission is blocked each time and the missing field is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-08` | No Department Entry Points | Live / Derived | Signed in as `Admin`. | 1. Check the sidebar and `/workspace-settings` for a departments link. | No link leads to `/departments`, which returns 404. *(Replaces "Empty Department Name Creation"; there is no form to test.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-09` | Invalid Business Phone Number | Legacy | On the onboarding form. | 1. Enter each value in turn: letters, a number starting with `0`, and a number that is too short.<br>2. Attempt to submit. | Submission is blocked with a phone validation message. *(The rule is 8–20 characters including the country code, not a fixed 10 digits.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-10` | `Admin` Cannot Manage All Workspaces | Live | Signed in as `Admin`. | 1. Open `/tenants` directly.<br>2. Check the sidebar and Account menu for a workspace administration link. | Redirected to `/unauthorized`. No list of other workspaces is shown. *(Page wording is checked in `TC-AUTH-NEG-12`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-11` | Blank Branch Name | Live | On `/branches/new`. | 1. Leave `Branch Name *` blank and fill the other fields.<br>2. Attempt to continue. | Wizard does not continue and the field is indicated as required. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-12` | Duplicate or Invalid Branch ID | Derived | On `/branches/new`; an existing branch ID is known (`main`). | 1. Enter `main` as `Branch ID` and attempt to continue.<br>2. Repeat with `QA Branch@1`. | The existing branch is never overwritten. Invalid characters are converted or rejected. Record the actual message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-13` | Billing Page Blocked for Staff Roles | Derived | Signed in as `Manager`, then `Receptionist`, then `Trainer`. | 1. Check the navigation for a billing link.<br>2. Open `/billing-invoice` directly. | No billing link is shown and the page is not accessible. *(Expected by the repository's permissions data; the spec marks staff access as not tested. See Open Question 5.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-14` | `Coupons` Blocked Below `Max` | Live / Derived | Signed in as `Admin`; active branch is on `Growth`. | 1. Navigate to `/payments-workspace/coupons`. | The module is not usable and the user is told that the `Max` plan is needed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-15` | Leave a Plan Change Unfinished | Derived | **Billing:** throwaway branch; do not pay. | 1. Start `Change plan` and choose another plan.<br>2. Close or go back before completing payment.<br>3. Reload `/billing-invoice`. | Plan, price, and renewal state are unchanged and no paid invoice is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-16` | Dismiss Branch Deletion | Derived | Signed in as `Admin`; throwaway branch. | 1. On `/branches`, click `Delete`.<br>2. Cancel the confirmation. | A confirmation is shown before deletion, and the branch remains after cancelling. **If no confirmation appears, log a defect.** | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-17` | Member Limit Reached | Legacy | Branch on `Free` with 50 members (throwaway workspace). | 1. Attempt to add member 51. | Adding is blocked in the UI with a plan limit or upgrade message. *(Staff seat limits are covered in checklist 13.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-NEG-18` | Invalid Business Email | Legacy | On the onboarding form. | 1. Enter `owner@` as the email.<br>2. Attempt to submit. | Submission is blocked with an email validation message. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify boundary values, repeated actions, billing consistency, and branch isolation.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-EDGE-01` | Plan Change Applies Without Signing In Again | Legacy | Super Admin access; throwaway workspace with a signed-in `Admin`. | 1. As Super Admin, change the workspace plan on `/tenants`.<br>2. As `Admin`, continue using the open session. | Modules allowed by the new plan appear, and modules no longer included disappear, without signing in again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-02` | Manual Business ID Is Kept | Legacy | On the onboarding form. | 1. Type `Mega Gym` as the business name.<br>2. Change the business ID to `custom-slug-99`.<br>3. Change the name to `Mega Gym Deluxe`. | Business ID stays `custom-slug-99`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-03` | International Phone Number | Legacy | On the onboarding form. | 1. Select a non-Indian country code, e.g. `+44`.<br>2. Enter a valid local number.<br>3. Try to type more digits than that country allows. | The valid number is accepted and stored with the country code. Extra digits cannot be entered. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-04` | Workspace With No Plan Set | Legacy | Test workspace with no plan value (needs developer help). | 1. Sign in as its `Admin`.<br>2. Check the navigation. | All modules are visible because plan gating is inactive until a plan is set. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-05` | Rapid Double-Click on Workspace Creation | Derived | Throwaway account; valid onboarding details. | 1. Click the submit button several times rapidly. | Only one workspace is created and no "already exists" error appears. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-06` | Special Characters & Emojis in Business Name | Derived | On the onboarding form. | 1. Enter `PowerHouse 🏋️‍♂️ (Andheri West & Co.)` as the business name. | Name is displayed as typed. The generated ID contains only lowercase letters, numbers, and hyphens. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-07` | Business ID Length Boundary | Legacy | On the onboarding form. | 1. Enter IDs of 2, 3, 40, and 41 characters. | 3 and 40 characters are accepted. 2 and 41 characters are rejected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-08` | Branch Switcher Matches Branch List | Live / Derived | Signed in as `Admin` in `Demogym`. | 1. Count the branches in the sidebar switcher.<br>2. Compare with `/branches` and `/billing-invoice`. | All three show the same branches. **Known defect:** the switcher shows 3, while both pages show 5 (`jhvbhjjhhjh` and `newtown gym` are missing). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-09` | Renewal State Matches on Both Pages | Live / Derived | Signed in as `Admin` in `Demogym`. | 1. Note `NEXT RENEWAL` for each branch on `/branches`.<br>2. Compare with `/billing-invoice`. | Both pages show the same renewal state. **Known defect:** `/branches` shows `Autopay on` with `—` for all 5, while `/billing-invoice` shows `Auto-renew off · access until ...` for `basic branch`, `jhvbhjjhhjh`, and `newtown gym`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-10` | Add Branch Breadcrumb | Live | Signed in as `Admin`. | 1. Navigate to `/branches/new` and read the breadcrumb. | Should show `Branches > Add Branch`. **Known defect:** shows `Workspace settings > Settings`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-11` | Owner Cannot Leave or Delete Workspace | Live | Signed in as the workspace owner. | 1. Navigate to `/settings` and find the Danger Zone. | Shows `You own this workspace, so you can't leave it directly. Transfer ownership or delete the workspace instead.` **Known limitation:** no transfer or delete button is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-12` | Branch Data Isolation | Legacy / Derived | Signed in as `Admin`; 2 branches. | 1. Create a uniquely named member in one branch.<br>2. Switch to the other branch and search for the name.<br>3. Delete the test member. | Member is not found in the other branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-13` | Switch Branch While on a Module Page | Derived | Signed in as `Admin` on `/members`. | 1. Switch branch from the sidebar.<br>2. Wait for the switch to finish.<br>3. Reload. | Selected branch is kept after reload and no data from the previous branch remains on screen. The app may return to `/`; record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-TENANT-EDGE-14` | Delete the Default or Active Branch | Derived | **Throwaway workspace only.** | 1. Attempt to delete the `main` branch.<br>2. Attempt to delete the branch currently selected. | The workspace stays usable and always has a valid active branch. The rule is not documented; record actual behavior (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Branch count mismatch | Sidebar switcher shows 3 branches; `/branches` and `/billing-invoice` show 5. | `TC-TENANT-EDGE-08` | - [ ] |
| Renewal state mismatch | `/branches` shows `Autopay on` for all 5; `/billing-invoice` shows `Auto-renew off` for 3. | `TC-TENANT-EDGE-09` | - [ ] |
| Wrong breadcrumb | `/branches/new` shows `Workspace settings > Settings`. | `TC-TENANT-EDGE-10` | - [ ] |
| Departments removed | `/departments` returns 404. | `TC-TENANT-POS-04` | - [ ] |
| No self-service workspace deletion or transfer | Danger Zone text mentions both, but no buttons are shown. | `TC-TENANT-EDGE-11` | - [ ] |
| No public checkout | Paid plans on `/pricing` show only `Contact us`. | `TC-TENANT-POS-21` | - [ ] |
| Limits partly enforced | Member, staff, and plan limits are enforced in the UI but not in all server rules (legacy code reference). | `TC-TENANT-NEG-17` | - [ ] |
| No data transfer between branches | Not implemented (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **Workspace creation route:** Is `/create-business` still in use? Does `Add a workspace` open the same form as `/onboarding?tier=free`? (`TC-TENANT-POS-01`, `POS-24`)
2. **Branch wizard:** What happens after the documented fields? Is a plan or payment required before the branch becomes active? (`TC-TENANT-POS-03`)
3. **Branch deletion:** Can the default, active, or paid branch be deleted? What happens to its members, invoices, and plan? (`TC-TENANT-POS-13`, `EDGE-14`)
4. **Branch limits:** How many branches do `Basic`, `Growth`, and `Max` allow? Plans are billed per branch, so does a workspace limit still apply? (`TC-TENANT-NEG-03`)
5. **Billing access:** Should any staff role open `/billing-invoice`? The spec marks this as not tested; `tests/data/permissions-matrix.js` treats it as forbidden for `Manager`, `Receptionist`, and `Trainer`. (`TC-TENANT-NEG-13`)
6. **Plan names:** The spec retains `business` and `enterprise` from older code. Are any workspaces still on those values? (`TC-TENANT-EDGE-01`)
7. **Validation messages:** What is the approved wording for a duplicate or invalid business ID, an invalid phone number, and a reached limit? The spec does not define it. (`TC-TENANT-NEG-01`, `NEG-02`, `NEG-03`, `NEG-09`)

---

## 5. Playwright Automation Guidelines: Tenant Management

### Current state
- There are no dedicated tenant, branch, billing, or pricing specs in this repository.
- `pages/BranchPage.js` covers the sidebar branch switcher only, not `/branches` or `/branches/new`. Many specs use `ensureBranch()` before their main steps.
- `verifyAllThreeBranchesExist()` in `BranchPage.js` is not called by any test. It expects the 3 branches in the switcher and would not detect the missing two (`TC-TENANT-EDGE-08`).
- `pages/BillingPage.js` opens `/billing-invoice` and has locators for the billing periods, but none for `Change plan`, `Cancel plan`, or `Resume plan`. It also looks for `Activate plan` and a `Billing & Invoices` heading, which the spec does not mention. Check these against the live page first.
- `tests/data/permissions-matrix.js` lists `/billing-invoice` as allowed or forbidden per role, but no test opens the route. This is data, not coverage.

### Guidelines
1. **Page Objects:** Extend `BillingPage.js` with the plan actions. Add `BranchesPage.js` for the directory and wizard, and `PricingPage.js` for `/pricing`.
2. **Read-only first:** Automate content and comparison checks before anything that saves data. Never automate the final step of a plan change, cancellation, or resume against shared branches.
3. **Shared active branch:** The `Admin` account is shared, and its active branch is stored on the server. Keep `workers: 1` and call `ensureBranch()` at the start of each test.
4. **Known defects:** Mark tests for `EDGE-08`, `EDGE-09`, and `EDGE-10` with `test.fail()` and a reason, so they alert the team when the defect is fixed.
5. **Compare pages, not fixed counts:** For `POS-14`, `EDGE-08`, and `EDGE-09`, read the branch names from each page and compare them. The number of branches will change.
6. **External links:** For `POS-20`, assert the `https://rzp.io/rzp/` link target. Do not automate the Razorpay page.
7. **Sessions:** Use `authenticateSession()` from `tests/support/auth-helper.js`. Run `/pricing` tests in a clean context.

### Suggested automation order
1. `TC-TENANT-POS-08`, `POS-10`, `POS-11`, `POS-14`, `POS-15`, `NEG-10`, `NEG-11` — read-only branch, billing, and access checks
2. `TC-TENANT-POS-21`, `POS-22`, `POS-23` — public pricing; no account needed
3. `TC-TENANT-EDGE-08`, `EDGE-09`, `EDGE-10`, `POS-04` — known defects
4. `TC-TENANT-NEG-13`, `NEG-04`, `NEG-05` — role access, once Open Question 5 is answered

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup

# Closest existing coverage: Admin switches branch, then creates members (WARNING: creates real test members)
npx playwright test tests/membermanagement/tc1-create-1-member-each.spec.js --project=all-branches --grep "@admin"
```

> No tenant management spec exists yet, so there is no command that runs this module.
