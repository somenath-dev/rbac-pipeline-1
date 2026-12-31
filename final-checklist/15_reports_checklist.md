# 15 — Reports Manual & Automation QA Checklist

This checklist translates the ScoreFit Reports business specification (`docs/business-specification/15-reports.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/` (Dashboard), `/reports`, `/reports/financial`, `/reports/membership`, `/reports/attendance`, `/reports/pt`, `/reports/leads`, `/reports/staff`, `/reports/products`
- **Coverage**: Dashboard cards and controls, the Reports hub (52 reports in 7 categories), date ranges, report details, `Download CSV`, reports without data, redirects, and role permissions.

> **Before comparing numbers:** Reports read from a separate analytics store that may lag behind the app. The hub shows `Data source: BigQuery marts (may lag until the next mart refresh).` Compare totals for a past, closed period. Do not log a defect because a sale made minutes ago is missing.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Partial` | Existing code exercises part of the scenario, but no dedicated test asserts all of it. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that the Dashboard and all report categories load, filter, and export correctly.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-POS-01` | Financial Reports | Live / Derived | Payments and invoices exist in a past, closed month. | 1. Open `/reports/financial` and select that month.<br>2. Open `Payment methods`.<br>3. Compare it with completed payments on `/payments-workspace/payments` for the same dates. | 9 reports are listed: `Overdue payments & aging`, `Payment methods`, `ARPU (30-day)`, `LTV (historical average)`, `Average ticket size`, `Discount analysis`, `Refunds & corrections`, `Invoice register`, `Revenue per visit`. Payment totals match; record how refunds are counted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-02` | No GST Summary Report | Live / Derived | Signed in as `Admin`. | 1. Check all 7 categories for a GST or tax summary.<br>2. Open `Invoice register` for a past month. | No GST summary is listed among the 52 reports. `Invoice register` opens and lists that month's invoices. *(Replaces the former CGST/SGST/IGST report test.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-03` | Attendance Reports and Busiest Hours | Live / Derived | Attendance exists in the selected period. | 1. Open `/reports/attendance`.<br>2. Open `Floor density heatmap` and `Peak capacity / busiest hours`.<br>3. Compare the busiest hour with the records on `/attendance`. | 9 reports are listed: `Attendance rate (MTD)`, `Snoozers (inactive members)`, `At-risk tiers`, `Floor density heatmap`, `Peak capacity / busiest hours`, `Visit frequency`, `Monthly active users (MAU)`, `New member engagement`, `Habit tracker`. The busiest hour matches the records. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-04` | Download a Report as CSV | Live / Derived | `/reports/leads/funnel` shows data. | 1. Click `Download CSV`.<br>2. Open the file and compare it with the `Detail` table. | File downloads and its rows and values match the table for the selected dates. *(CSV is the only documented format; the former PDF step was removed.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-05` | Membership, Retention, and Churn Reports | Live / Derived | Renewals and expiries exist in the period. | 1. Open `/reports/membership`.<br>2. Open `Renewal rate (cohort)`, `Churn & attrition`, and `Retention cohorts`. | 12 reports are listed: `Active members`, `New members`, `Member growth`, `Renewals this month`, `Renewal rate (cohort)`, `Upcoming expiries`, `Expiration pipeline`, `Churn & attrition`, `Retention cohorts`, `Plan mix`, `Pause impact`, `Member activation`. Rates are between 0% and 100%. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-06` | Reports Hub | Live | Signed in as `Admin`. | 1. Open `/reports`.<br>2. Open each category. | Hub shows the data source banner and 7 categories with 52 reports: `Financial` 9, `Membership` 12, `Attendance` 9, `PT & Services` 8, `Leads & CRM` 6, `Staff` 3, `Products` 5. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-07` | PT & Services Reports | Live | Signed in as `Admin`. | 1. Open `/reports/pt` and open each report. | 8 reports open: `PT pack utilization`, `Session redemption log`, `Trainer utilization`, `Unused sessions liability`, `Expiring PT packs`, `PT attach rate`, `Service sales by plan type`, `Trainer revenue scorecard`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-08` | Leads & CRM Reports | Live | Signed in as `Admin`. | 1. Open `/reports/leads` and open each report. | 6 reports open: `Lead funnel`, `Lead source performance`, `Sales rep scorecard`, `Follow-up compliance`, `Trial conversion`, `Lost reason analysis`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-09` | Staff Reports | Live | Signed in as `Admin`. | 1. Open `/reports/staff` and open each report. | 3 reports open: `Staff sales leaderboard`, `Collections by staff`, `Staff attendance & hours` (`/reports/staff/hours`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-10` | Products Reports on `Growth Plan` | Live | `Admin` on a `Growth Plan` branch. | 1. Open `/reports/products` and open each report. | No upgrade prompt. 5 reports open: `Product revenue & gross profit`, `Top products by revenue`, `Staff product sales`, `Purchase receipts summary`, `Low-stock watchlist`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-11` | Report Detail View | Live | Lead data exists in the period. | 1. Open `/reports/leads/funnel`. | Shows a bar chart, a `Detail` table, a date badge, and an enabled `Download CSV`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-12` | Change the Report Date Range | Live / Derived | A report with data in two different periods. | 1. On the category page, change the date range.<br>2. Open the report and check the date badge, chart, and table. | Date badge shows the new range. Chart and table both update to match it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-13` | Dashboard Cards | Live | Signed in as `Admin`; `Dashboard view` is `Admin`. | 1. Open `/` and scroll through the page. | Shows `Overview`, `Revenue Overview`, `Revenue by Source`, `Staff Performance`, `Overdue Payments`, `Latest sales`, `Attendance Overview`, `Floor Density`, `Member Growth`, `Upcoming Expiries`, `Lead Funnel`, `Overdue Follow-ups`, `Low Stock`, and `Quick actions`. Every card loads. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-14` | Dashboard `Overview` Figures | Live / Derived | Signed in as `Admin`. | 1. Check the 4 figures in `Overview`.<br>2. Compare `Active Members` with the active count on `/members`. | Shows `Total Revenue`, `Active Members`, `New Members`, and `Overdue Amount`. The active member count matches. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-15` | Dashboard Date Range | Live / Derived | Sales exist in two different periods. | 1. On `/`, change `Date range`. | `Total Revenue` and `New Members` update to the selected period. Record which cards keep a fixed period, e.g. `Upcoming Expiries` (14-day). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-16` | Dashboard View Switcher | Live | Signed in as `Admin`. | 1. Open `Dashboard view: Admin`.<br>2. Select `Manager`, `Receptionist`, and `Trainer` in turn, then return to `Admin`. | All 4 views can be selected and each one loads without errors. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-17` | `Latest sales` Tabs | Live | Recent sales exist. | 1. On `/`, open each tab of `Latest sales`. | 5 tabs: `Memberships`, `Services`, `Facilities`, `Products`, `Charges`. Each shows only its own sale type or an empty state. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-18` | `Ask Score.fit AI` | Live / Derived | Signed in as `Admin`. | 1. On `/`, open the `Ask Score.fit AI` widget.<br>2. Close it. | Widget opens and closes without blocking the page. AI answers are covered in checklist 18. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-19` | Old Report Links Redirect | Live | Signed in as `Admin`. | 1. Open `/tracking`.<br>2. Open `/products/reports`. | They redirect to `/reports/staff/hours` and `/reports/products`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Verify role restrictions, unavailable metrics, and empty states.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-NEG-01` | Role Without Report Access | Derived | Signed in as `Receptionist`, then `Trainer`. | 1. Check the sidebar for Reports.<br>2. Open `/reports` and `/reports/financial` directly. | Reports is not in the sidebar and no report data is shown on direct access. *(Expectation comes from `tests/data/permissions-matrix.js`; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-02` | End Date Before Start Date | Derived | On any category page. | 1. Try to select a start date later than the end date. | The picker prevents or clearly rejects the range. The report does not show wrong or misleading data. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-03` | New Workspace with No Data | Derived | New test workspace with no members or sales. | 1. Open `/` and one report in each category. | Zero values or an empty state are shown. No `NaN`, `undefined`, or raw error. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-04` | Metric Not Available Yet | Live | Signed in as `Admin`. | 1. Open `/reports/financial/discounts`. | Shows `This metric is not modeled in analytics yet (no extra Firestore sync).` and `Try a different period or check back after data syncs.` `Download CSV` is disabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-05` | `Revenue per visit` Without a Value | Live | Signed in as `Admin`. | 1. Open `/reports/financial` → `Revenue per visit`. | Shows `Revenue / visit: —`. No `NaN` or `0` shown as if it were real data. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-06` | Period with No Data | Derived | On `Lead funnel`. | 1. Select a period before the workspace existed. | A clear empty state or zero values are shown. Record whether `Download CSV` stays enabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-07` | Signed-Out Access to Reports | Derived | Signed out. | 1. Open `/reports/financial` directly.<br>2. Send a request to `/api/v1/reports/revenue` without signing in. | Page redirects to `/signin`. The request returns no report data. *(This API address comes from the existing test, not the spec; see Open Question 2.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/api/rbac-endpoints.spec.js` checks step 2 only) |
| `TC-REP-NEG-08` | Unknown Report Address | Derived | Signed in as `Admin`. | 1. Open `/reports/financial/does-not-exist`. | A not-found message or the category page is shown. No raw error page. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Data Accuracy & Display)

**Goal:** Verify large data sets, date boundaries, data freshness, calculation rules, and known display issues.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-EDGE-01` | Large Date Range | Derived | Workspace with the largest available data set. | 1. Select a full year in `/reports/financial`.<br>2. Open `Invoice register` and download the CSV. | Report finishes loading and the page stays responsive. CSV contains all rows, not only the visible page. Record the load time. *(No time limit is documented.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-02` | Leap Day and Month End | Derived | Data exists on the last day of a month; for the leap day, data on `2024-02-29`. | 1. Select `2024-02-01` to `2024-02-29`.<br>2. Repeat for a 31-day month. | The last day is included in the date badge, table, and CSV. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-03` | Data Lag After a New Sale | Live / Derived | Test member; sale can be recorded safely. | 1. Complete a small test sale.<br>2. Check the matching report now and after the next data refresh. | The sale may be missing at first and appears after the refresh. The banner explains the delay. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-04` | Shortened Chart Labels | Live | Lead data exists. | 1. Open `/reports/leads/funnel` and read the chart labels. | Labels should be readable in full. **Known defect:** they are cut off, e.g. `cont…`, `follo…`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-05` | Raw Values in the `Detail` Table | Live | Lead data exists. | 1. Open `/reports/leads/funnel` and read the `Detail` table. | Values should be readable names. **Known defect:** raw values are shown, e.g. `walk_in`, `member_app_qr`, `public_form`, `follow_up`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-06` | Which Reports Have No Data Model | Live / Derived | Signed in as `Admin`; period with data. | 1. Open all 52 reports and list each one showing the "not modeled" message. | `Download CSV` is disabled on every report with the message and enabled on the others. Attach the list to the test run. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-07` | Overdue Aging Groups | Legacy | Test dues that are about 3, 15, and 45 days old. | 1. Open `Overdue payments & aging`. | Dues fall into overdue (1–7 days), critical (7–30 days), and bad debt (30+ days). Record where exactly 7 and 30 days fall (see Open Question 4). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-08` | Snoozer Threshold | Legacy | Active test members whose last check-in was 6 and 7 days ago. | 1. Open `Snoozers (inactive members)`. | The 7-day member is listed. The 6-day member is not. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-09` | Refunds in Revenue | Legacy | Past period with a known refund. | 1. Compare the revenue total with completed payments and refunds for the period. | Refunds reduce the total. Payments that were not completed are not counted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-10` | Report Matches After Branch Switch | Derived | `Admin` with access to two branches. | 1. Note a figure on `/` and in a report.<br>2. Switch branch and check both again. | Figures belong to the selected branch. No data from the first branch remains. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-11` | Quick Date Changes | Derived | On a report with data. | 1. Change the date range several times quickly. | Final figures match the last range selected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-12` | CSV with Special Characters | Derived | A listed record contains a comma, a quote, an emoji, or starts with `=`. | 1. Download the CSV and open it in a spreadsheet. | Text stays in the correct column and is readable. A value starting with `=` does not run as a formula. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-13` | Reports Are Read-Only | Live / Derived | Signed in as `Admin`. | 1. Open several reports, change dates, and download a CSV.<br>2. Check the related orders, members, and leads. | Nothing in the underlying records changes. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Reports without a data model | At least `/reports/financial/discounts` is listed but has no data, and its CSV is disabled. | `TC-REP-NEG-04`, `TC-REP-EDGE-06` | - [ ] |
| `Revenue per visit` empty | Shows `Revenue / visit: —`. | `TC-REP-NEG-05` | - [ ] |
| Chart labels cut off | `Lead funnel` shows labels such as `cont…`. | `TC-REP-EDGE-04` | - [ ] |
| Raw values shown | `Lead funnel` details show values such as `walk_in`. | `TC-REP-EDGE-05` | - [ ] |
| Data lag | Reports may be behind until the next refresh. | `TC-REP-EDGE-03` | - [ ] |
| Placeholder values in code | A fixed acquisition cost of `₹1200` and a mock PT trainer alert exist in older code (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **Role access:** The spec confirms report access for `Admin` only. The test matrix allows `Manager` and blocks `Receptionist` and `Trainer`. Is that correct, and where should a blocked user be sent? (`TC-REP-NEG-01`)
2. **Report API:** The existing API test calls `/api/v1/reports/revenue`, which is not in the spec. Does it exist? (`TC-REP-NEG-07`)
3. **Refresh schedule:** How often is report data refreshed, and can users see the last refresh time? (`TC-REP-EDGE-03`)
4. **Aging groups:** The documented ranges overlap at 7 and 30 days. Which group is correct? (`TC-REP-EDGE-07`)
5. **Missing reports:** Which of the 52 reports are not modeled yet, and when are they expected? (`TC-REP-EDGE-06`)
6. **GST report:** Is a GST summary report planned? (`TC-REP-POS-02`)
7. **Dashboard views:** Which cards should `Manager`, `Receptionist`, and `Trainer` see, and does `Date range` apply to every card? (`TC-REP-POS-15`, `POS-16`)
8. **Empty states:** What is the approved wording for a period with no data and for an invalid date range? (`TC-REP-NEG-02`, `NEG-03`, `NEG-06`)

---

## 5. Playwright Automation Guidelines: Reports

### Current state
- There are no UI specs for reports or the Dashboard, and there is no reports page object.
- `tests/api/rbac-endpoints.spec.js` checks that an unauthenticated request to `/api/v1/reports/revenue` returns 401 or 403. The check is skipped if the request itself fails. It does not cover signed-in roles.
- The role audit in the same file (`TC-RBAC-API-03`) only checks values in the data file and sends no requests. It is not proof of report permissions.
- `pages/DashboardPage.js` opens `/dashboard`, but the spec documents the Dashboard at `/`. Its locators do not match the documented cards, and no test uses it.

### Guidelines
1. **Page objects:** Add `ReportsPage.js` with one method that opens a category and report by name. Update `DashboardPage.js` to use `/`.
2. **Data-driven checks:** Keep the 7 categories and their report names in one data file and loop over it for `TC-REP-POS-06` to `POS-10`.
3. **CSV downloads:** Start `page.waitForEvent('download')` before clicking `Download CSV`. Check the header row and compare the rows with the table.
4. **Avoid live totals:** Use a past, closed period. Never assert a sale that was just created.
5. **Disabled export:** For `TC-REP-NEG-04`, assert `toBeDisabled()` on `Download CSV`. Do not try to click it.
6. **Charts:** Assert the `Detail` table instead of chart shapes.
7. **Session and branch:** Use `authenticateSession()` from `tests/support/auth-helper.js` and `BranchPage.ensureBranch()` before reading figures.

### Suggested automation order
1. `TC-REP-POS-06` to `POS-10`, `POS-19`, `NEG-04` — hub, categories, redirects, and unavailable metric
2. `TC-REP-POS-04`, `POS-11`, `POS-12` — report details and CSV
3. `TC-REP-POS-13`, `POS-16`, `POS-17` — Dashboard
4. `TC-REP-NEG-01` — role access, once Open Question 1 is answered

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup

# Run the API authorization checks, including the report endpoint
npx playwright test tests/api/rbac-endpoints.spec.js --project=all-branches
```
