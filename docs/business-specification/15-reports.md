# 15 — Reports

> **Live UI Audit:** Verified `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`).
>
> **Note on backend references:** Client-side legacy report hooks, selectors, calculations, and source file references preserved from the prior specification are labeled *(legacy code reference — not directly observable in browser UI)*. The live `/reports` hub now displays a BigQuery marts data-source banner.

## 1. Module Overview

### Purpose

Provides **analytical views** across a refreshed **Dashboard** (`/`) and a majorly overhauled **`/reports` Hub** containing **52 reports across 7 categories**, backed by **BigQuery marts** (per the live hub banner: `"Data source: BigQuery marts (may lag until the next mart refresh)."`). Modeled report detail modals now support interactive date ranges and **`Download CSV`** export (superseding the old "no report export" limitation).

### Scope

- **Dashboard (`/`):** Date-range picker, role-based view switcher (`Dashboard view: Admin`), `Ask Score.fit AI` floating widget, and 14+ KPI/chart/feed cards.
- **`/reports` Hub (52 reports, 7 categories):**
  1. `Financial` (`/reports/financial`, **9**)
  2. `Membership` (`/reports/membership`, **12**)
  3. `Attendance` (`/reports/attendance`, **9**)
  4. `PT & Services` (`/reports/pt`, **8**)
  5. `Leads & CRM` (`/reports/leads`, **6**)
  6. `Staff` (`/reports/staff`, **3**)
  7. `Products` (`/reports/products`, **5**)
- **Legacy redirects:** `/tracking` redirects to `/reports/staff/hours`; `/products/reports` redirects to `/reports/products`.

### Business Objectives

- Surface financial, retention, attendance, PT, lead funnel, staff, and retail performance in one catalog.
- Enable period-filtered inspection and CSV export for modeled analytics.
- Drive operational follow-up (dues, expiries, overdue follow-ups, low stock).

### Responsibilities

- Render role-tailored operational cards on `/`.
- Query BigQuery marts for modeled `/reports` metrics (clearly flagging unmodeled metrics).
- Enforce permissions and date filters.

---

## 2. Business Concepts

| Concept                 | Definition |
| ----------------------- | ---------- |
| **BigQuery marts**      | Data source powering the live `/reports` hub (`"Data source: BigQuery marts (may lag until the next mart refresh)."`). |
| **Modeled vs unmodeled metric** | Modeled reports show charts, detail tables, and enabled `Download CSV`; unmodeled metrics show `"This metric is not modeled in analytics yet (no extra Firestore sync)."` with disabled `Download CSV`. |
| **Reportable payment**  | A `completed` payment row; refunds subtract *(legacy code reference — not directly observable in browser UI)*. |
| **Reportable order**    | Not cancelled/voided/refunded *(legacy code reference — not directly observable in browser UI)*. |
| **Outstanding/aging**   | Open order dues bucketed by age (`current` / `overdue` / `critical` / `badDebt`) *(legacy code reference — not directly observable in browser UI)*. |
| **ARPU / LTV**          | Average revenue per active member; historical average lifetime value. |
| **Snoozer**             | Active member inactive for ≥7 days since last check-in *(threshold: legacy code reference)*. |
| **COGS / gross profit** | Product cost of goods / revenue − cost *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                           | Responsibilities / Permissions |
| ------------------------------- | ------------------------------ |
| **Admin (live tested)**         | Full access to Dashboard (with `Dashboard view` switcher: `Admin`, `Manager`, `Receptionist`, `Trainer`) and all 7 `/reports` categories on `Growth Plan`. |
| **Staff with `reports:read`**   | View reports *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `ProductReports`** | View product reports *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin**                 | Full access; tier bypass *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                                    | Type   | Live Behavior / Notes |
| ---------------------------------------------- | ------ | --------------------- |
| `/`                                            | Route  | Home Dashboard with `Date range`, `Dashboard view` switcher, and `Ask Score.fit AI` floating widget. |
| `/reports`                                     | Route  | **Reports Hub:** 52 reports across 7 categories; BigQuery marts banner. |
| `/reports/financial`                           | Route  | 9 Financial reports. |
| `/reports/membership`                          | Route  | 12 Membership reports. |
| `/reports/attendance`                          | Route  | 9 Attendance reports. |
| `/reports/pt`                                  | Route  | 8 PT & Services reports. |
| `/reports/leads`                               | Route  | 6 Leads & CRM reports (e.g., `/reports/leads/funnel`). |
| `/reports/staff`                               | Route  | 3 Staff reports. |
| `/reports/staff/hours`                         | Route  | `Staff attendance & hours` *(legacy `/tracking` redirects here)*. |
| `/reports/products`                            | Route  | 5 Products reports *(legacy `/products/reports` redirects here)*. |
| `revenueService`, `financialSelectors`         | Client | Legacy client-computed hooks *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Dashboard (`/`)

- **Top controls:**
  - `Date range` top-bar picker
  - **`Dashboard view: Admin`** role switcher (`Admin`, `Manager`, `Receptionist`, `Trainer`)
  - **`Ask Score.fit AI`** floating widget
- **Dashboard cards (live verified):**
  - `Overview` (`Total Revenue`, `Active Members`, `New Members`, `Overdue Amount`)
  - `Revenue Overview`
  - `Revenue by Source`
  - `Staff Performance`
  - `Overdue Payments`
  - `Latest sales` (5 tabs: `Memberships`, `Services`, `Facilities`, `Products`, `Charges`)
  - `Attendance Overview` (10-day)
  - `Floor Density` (7-day)
  - `Member Growth` (6-month)
  - `Upcoming Expiries` (14-day)
  - `Lead Funnel`
  - `Overdue Follow-ups`
  - `Low Stock`
  - `Quick actions`

### 5.2 `/reports` Hub — 52 Reports Across 7 Categories

- **Global banner:** `"Data source: BigQuery marts (may lag until the next mart refresh)."`
- **Category page controls:** Interactive date-range picker on each category page.
- **Detail modal:** Date badge and **`Download CSV`** button (enabled on modeled reports, disabled on unmodeled reports).

| # | Category | Route | Count | Reports (exact live names) |
| - | -------- | ----- | ----- | -------------------------- |
| 1 | `Financial` | `/reports/financial` | **9** | `Overdue payments & aging`, `Payment methods`, `ARPU (30-day)`, `LTV (historical average)`, `Average ticket size`, `Discount analysis`, `Refunds & corrections`, `Invoice register`, `Revenue per visit` |
| 2 | `Membership` | `/reports/membership` | **12** | `Active members`, `New members`, `Member growth`, `Renewals this month`, `Renewal rate (cohort)`, `Upcoming expiries`, `Expiration pipeline`, `Churn & attrition`, `Retention cohorts`, `Plan mix`, `Pause impact`, `Member activation` |
| 3 | `Attendance` | `/reports/attendance` | **9** | `Attendance rate (MTD)`, `Snoozers (inactive members)`, `At-risk tiers`, `Floor density heatmap`, `Peak capacity / busiest hours`, `Visit frequency`, `Monthly active users (MAU)`, `New member engagement`, `Habit tracker` |
| 4 | `PT & Services` | `/reports/pt` | **8** | `PT pack utilization`, `Session redemption log`, `Trainer utilization`, `Unused sessions liability`, `Expiring PT packs`, `PT attach rate`, `Service sales by plan type`, `Trainer revenue scorecard` |
| 5 | `Leads & CRM` | `/reports/leads` | **6** | `Lead funnel`, `Lead source performance`, `Sales rep scorecard`, `Follow-up compliance`, `Trial conversion`, `Lost reason analysis` |
| 6 | `Staff` | `/reports/staff` | **3** | `Staff sales leaderboard`, `Collections by staff`, `Staff attendance & hours` *(legacy `/tracking` redirects to `/reports/staff/hours`)* |
| 7 | `Products` | `/reports/products` | **5** | `Product revenue & gross profit`, `Top products by revenue`, `Staff product sales`, `Purchase receipts summary`, `Low-stock watchlist` *(legacy `/products/reports` redirects here)* |

### 5.3 Verified Report Detail Behaviors

- **Modeled report (`/reports/leads/funnel`):**
  - Renders SVG bar chart (observed truncated axis labels: `cont…`, `follo…`).
  - `Detail` table displays raw snake_case values (e.g., `walk_in`, `member_app_qr`, `public_form`, `follow_up`).
  - Shows date badge and **enabled `Download CSV`**.
- **Unmodeled report (`/reports/financial/discounts`):**
  - Shows **`"This metric is not modeled in analytics yet (no extra Firestore sync)."`** / **`"Try a different period or check back after data syncs."`**
  - **`Download CSV` is disabled.**
- **Sparse/null metric (`Revenue per visit`):**
  - Displayed **`"Revenue / visit: —"`**.

---

## 6. Business Workflows

### 6.1 View Dashboard (primary)

1. Staff lands on `/`.
2. Selects `Date range` and optionally switches `Dashboard view` (`Admin`, `Manager`, `Receptionist`, `Trainer`).
3. Reviews KPIs, `Latest sales` tabs, trends, follow-ups, `Low Stock`, or opens `Ask Score.fit AI`.

### 6.2 Explore a report & export CSV (primary)

1. Staff navigates to `/reports` and selects one of the 7 category routes.
2. Adjusts the interactive date-range picker and opens a report detail modal/route.
3. If modeled, inspects SVG chart and `Detail` table and clicks **`Download CSV`**. If unmodeled, reads the `"not modeled in analytics yet"` notice (`Download CSV` disabled).

### 6.3 Exceptional flows

- **Mart lag:** Displayed banner cautions that BigQuery mart data may lag until the next refresh.
- **Unmodeled metric:** Renders empty/notice state with disabled `Download CSV`.
- **Legacy bookmarks:** `/tracking` redirects to `/reports/staff/hours`; `/products/reports` redirects to `/reports/products`.

---

## 7. Business Rules

| #     | Rule                                                                                    | Source / Verification |
| ----- | --------------------------------------------------------------------------------------- | --------------------- |
| BR-1  | Net payment = amount if completed; refunds negative; non-completed = 0. | *(Legacy code reference — not directly observable in browser UI: `financialSelectors.ts:22-30`)* |
| BR-2  | Reportable order excludes cancelled/voided/refunded. | *(Legacy code reference — not directly observable in browser UI: `financialSelectors.ts:40-53`)* |
| BR-3  | Aging buckets: current, overdue (1–7d), critical (7–30d), badDebt (30d+). | *(Legacy code reference — not directly observable in browser UI: `revenueService.ts:79-106`)* |
| BR-4  | Payment reconciliation = today only (legacy hook). | *(Legacy code reference — not directly observable in browser UI: `usePaymentReconciliation`; live category page has interactive date picker)* |
| BR-5  | ARPU = last-30-day revenue / active members; LTV from payments; CAC hardcoded 1200. | *(Legacy code reference — not directly observable in browser UI: `revenueService.ts:213-232`)* |
| BR-6  | Snoozer = active member, ≥7 days since last check-in (join fallback). | *(Legacy code reference — not directly observable in browser UI: `SnoozerList.tsx:61-88`)* |
| BR-7  | Product reports = last 30 days (legacy page); COGS/profit from order line snapshots. | *(Legacy code reference — not directly observable in browser UI: `ProductsReportsPage.tsx`, `productSalesReporting.ts`)* |
| BR-8  | Live `/reports` reads from **BigQuery marts** (superseding old "client-computed only" description). Legacy `reports:read` permission index `23` remains in RBAC model. | Live UI (`2026-12-30`); *(legacy: `permissions.ts:45`)* |
| BR-9  | **Updated:** **`Download CSV`** is enabled inside modeled report detail modals and disabled on unmodeled metrics. | Live UI (`2026-12-30`) |
| BR-10 | All 7 `/reports` categories (including `Products`) are accessible on **`Growth Plan`**. | Live UI (`2026-12-30`, `Demogym` / `Growth Plan`) |

---

## 8. Validation Rules

### Live UI & Legacy Client

- **Live UI:** Each `/reports` category page provides an interactive date-range picker; report modals display date badge and enable/disable `Download CSV` based on whether the metric is modeled.
- *(Legacy code reference — not directly observable in browser UI)* Selectors validate payment status (`completed`), refund detection, order reportability.

### Server / Rules *(legacy code reference — not directly observable in browser UI)*

- No Firestore `reports` collection; access governed by underlying collection rules and `reports` permission index `23`.

---

## 9. Permission Matrix

| Operation         | Staff / Admin | Super Admin *(legacy)* |
| ----------------- | ------------- | ---------------------- |
| Dashboard (`/`)   | Signed in; `Dashboard view` switcher (`Admin`, `Manager`, `Receptionist`, `Trainer`) | ✅ |
| All 7 `/reports` categories (incl. `Products`) | Admin on **`Growth Plan`** (live tested); `reports:read` *(legacy)* | ✅ |
| `Download CSV` (report detail) | Enabled for modeled reports; disabled for unmodeled metrics | ✅ |

---

## 10. State Model

Reports are read-only analytical views served from BigQuery marts (may lag until the next mart refresh); no persisted report-configuration entities were observed in the live UI.

---

## 11. Data Model

- **Live primary source:** BigQuery marts (referenced in hub banner; schema not observable in browser UI).
- **Legacy Firestore source collections *(legacy code reference — not directly observable in browser UI)*:**
  - `orders`, `payments`, `invoices` → financial.
  - `members`, `subscriptions` → ARPU/expiry/outstanding.
  - `attendance`, `member-sessions`, `staffs` → retention/PT.
  - order line `catalogSnapshot` (cost/profit), `purchase-receipts`, product variants → product reports.

---

## 12. Business Calculations *(legacy code reference — not directly observable in browser UI)*

| Metric              | Legacy Formula | Source |
| ------------------- | -------------- | ------ |
| Net payment         | completed ? (refund ? −amt : amt) : 0 | `financialSelectors.ts` |
| Outstanding age     | `now - order.createdAt` (days) → bucket | `revenueService.ts:79-106` |
| Today methods       | sum `netPaymentAmount` by method (today) | `usePaymentReconciliation` |
| ARPU                | last30Revenue / activeMembers | `revenueService.ts:213` |
| LTV                 | ltvTotal / activeMembers | `revenueService.ts` |
| CAC                 | 1200 (static) | `revenueService.ts:215` |
| Snoozer days        | `now - max(punchedAt)`, ≥7 | `SnoozerList.tsx` |
| Product COGS/profit | from `catalogSnapshot.lineCostTotal`/`grossProfit` | `productSalesReporting.ts` |

---

## 13. Side Effects

| Operation                | Side effects |
| ------------------------ | ------------ |
| View report              | None (read-only). |
| `Download CSV`           | Client downloads CSV for modeled report. |
| WhatsApp nudge (Snoozer) | Opens `wa.me` (no persisted change) *(legacy code reference — not directly observable in browser UI)*. |
| PT "Alert Trainer"       | Mock `alert()` (no notification) *(legacy code reference — not directly observable in browser UI)*. |

---

## 14. Dependencies

**Upstream:** Sales/Payments/Invoices (`07`/`08`/`09`), Members (`03`), Leads (`04`), Subscriptions (`06`), Attendance/Member-sessions (`10`), Products/Inventory (`11`/`12`), Staff (`13`), BigQuery marts pipeline.

**Downstream:** None (terminal analytics). Drives manual operational actions.

---

## 15. Failure Conditions

| Scenario                      | Behavior |
| ----------------------------- | -------- |
| Unmodeled metric (e.g., `/reports/financial/discounts`) | Shows `"This metric is not modeled in analytics yet (no extra Firestore sync)."` / `"Try a different period or check back after data syncs."`; `Download CSV` disabled. |
| Sparse/unavailable metric (e.g., `Revenue per visit`) | Displays `"Revenue / visit: —"`. |
| Mart refresh lag              | Banner notes data may lag until next mart refresh. |
| Tier lacks report module      | Gate/UpgradePrompt blocks *(legacy code reference)*. |

---

## 16. Edge Cases

- **Axis truncation on charts:** Live `/reports/leads/funnel` SVG bar chart truncated axis labels (`cont…`, `follo…`).
- **Raw snake_case in detail tables:** `/reports/leads/funnel` `Detail` table showed raw values like `walk_in`, `member_app_qr`, `public_form`, `follow_up`.
- **Unmodeled metrics exist inside live hub:** At least `/reports/financial/discounts` is listed in the catalog yet not modeled in BigQuery marts; `Revenue per visit` rendered `—`.
- **Legacy hardcoded values *(legacy code reference — not directly observable in browser UI)*:** CAC `₹1200`, mock `alert()` on PT "Alert Trainer", static AI Insights / heatmap alerts.

---

## 17. External Integrations

| Integration | Purpose |
| ----------- | ------- |
| BigQuery marts | Analytics data source for `/reports` hub (per live UI banner). |
| `Ask Score.fit AI` | Floating AI assistant widget on `/` Dashboard. |
| Firestore | Legacy client-computed source *(legacy code reference — not directly observable in browser UI)*. |
| `wa.me` | Snoozer outreach *(legacy code reference — not directly observable in browser UI)*. |

---

## 18. Known Functional Limitations

| Item                                   | Status | Evidence |
| -------------------------------------- | ------ | -------- |
| Report CSV export (`Download CSV`)     | **NOW LIVE (modeled reports)** | Enabled on `/reports/leads/funnel`; disabled on unmodeled metrics (`2026-12-30`). |
| Membership / Staff / Leads / PT / Products reports | **NOW LIVE (52 reports total)** | Supersedes legacy "dummy nav" status (`2026-12-30`). |
| Unmodeled analytics metrics            | **Partial coverage** | `/reports/financial/discounts` shows `"not modeled in analytics yet"` (`2026-12-30`). |
| `Revenue per visit` value              | **Empty / `—`** | Displayed `"Revenue / visit: —"` (`2026-12-30`). |
| Chart label truncation & raw enums     | **UI polish gap** | `cont…`, `follo…` labels and raw snake_case values (`walk_in`, `member_app_qr`, `public_form`, `follow_up`) in `/reports/leads/funnel` (`2026-12-30`). |
| Mart refresh latency                   | **Eventual consistency** | Banner states data may lag until next BigQuery mart refresh (`2026-12-30`). |
| Legacy CAC constant / PT mock alert    | **Legacy code ref** | `revenueService.ts:215`, mock `alert()` *(not directly observable in live UI)*. |

---

## 19. Traceability *(legacy code reference — not directly observable in browser UI)*

| Behavior          | Implementation |
| ----------------- | -------------- |
| Dashboard         | `src/features/dashboard/components/DashboardPage.tsx` (+ widgets) |
| Revenue report    | `src/features/reports/components/{RevenueReportPage,RevenueMatrix,PaymentReconciliation,MemberValueAnalytics}.tsx` |
| Financial hooks   | `src/features/reports/api/revenueService.ts`, `financialSelectors.ts` |
| Attendance report | `src/features/reports/components/AttendanceReportPage.tsx`, `components/attendance/*` |
| Product report    | `src/features/products/components/ProductsReportsPage.tsx`, `utils/productSalesReporting.ts` |
| Export helper     | `src/utils/downloadCsv.ts` |
| Tier gating       | `src/configs/workspaceTiers.ts`, `src/hooks/useWorkspaceGate.ts` |
| Permission        | `src/configs/permissions.ts` (`reports`, id 23) |
