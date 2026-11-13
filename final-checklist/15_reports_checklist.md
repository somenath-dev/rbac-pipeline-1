# 15 — Reports Manual & Automation QA Checklist

This checklist translates the ScoreFit Business Intelligence & Reporting specification (`docs/business-specification/15-reports.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/reports`, `/reports/financial`, `/reports/attendance`, `/reports/members`
- **Coverage**: Financial Revenue Reports, GST Summary Reports, Attendance Heatmaps, Member Retention & Churn Analytics, Date Range Filters, and CSV/PDF Data Exports.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify accurate report generation, data aggregation, interactive charting, and export features.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-POS-01` | Monthly Financial Revenue Report | Invoices and payments recorded for month. | 1. Navigate to `/reports/financial`.<br>2. Select "Current Month".<br>3. Inspect Gross Revenue, Taxes, and Discounts. | Aggregations match sum of underlying invoice ledger transactions exactly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-02` | Monthly GST Inward/Outward Tax Report | Tax invoices generated. | 1. Generate GST Summary Report for fiscal quarter.<br>2. Verify Taxable Turnover, CGST, SGST, IGST. | Tax amounts calculate precisely according to 9%+9% / 18% tax slabs. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-03` | Attendance Heatmap & Peak Hours Report | Attendance punch logs exist. | 1. Navigate to `/reports/attendance`.<br>2. View Hourly Peak Check-In distribution graph. | Graph highlights busy hours (e.g. 6-9 AM, 5-8 PM) with accurate check-in density counts. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-04` | Export Financial Report to CSV and PDF | Report populated. | 1. Click "Export CSV".<br>2. Click "Export PDF". | Both files download cleanly with accurate formatting, headers, and totals. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-POS-05` | Member Retention & Churn Report | Member renewals and expiries recorded. | 1. Navigate to `/reports/members`.<br>2. Inspect New Signups vs Expired vs Renewed cohorts. | Cohort metrics accurately calculate Retention Rate % and Churn Rate %. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Enforce RBAC access restrictions and handle empty report states gracefully.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-NEG-01` | Unauthorized Report Access | Staff with `Front Desk` role (no `reports:read`). | 1. Attempt direct navigation to `/reports/financial`. | Access is denied; redirected to dashboard with `"403 Forbidden"` notice. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-02` | Invalid Custom Date Range | Navigated to Report Date Filter. | 1. Set Start Date: `2026-12-31`, End Date: `2026-01-01` (Start > End). | Validation error: `"Start date cannot be after end date."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-NEG-03` | Empty State Rendering for New Tenant | Brand new workspace with 0 transactions. | 1. Open Financial Reports. | Displays clean empty state graphic `"No data available for selected period"` without NaN errors. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Performance)

**Goal:** Verify report generation latency under heavy tenant datasets (10,000+ invoices).

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-REP-EDGE-01` | Large Dataset Financial Report Generation Latency | Tenant with 10,000+ invoices. | 1. Run annual financial report. | Report is generated and rendered within 5 seconds without Cloud Function timeout. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-REP-EDGE-02` | Leap Year Date Range Aggregation | Date range includes Feb 29. | 1. Run report from `2024-02-01` to `2024-02-29`. | Aggregates all 29 days without truncating the 29th. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Reports

1. **Page Objects:** `ReportsDashboardPage.js` and `ReportFilterComponent.js`.
2. **Download Assertions:** Validate CSV file checksum or verify header structure programmatically.
