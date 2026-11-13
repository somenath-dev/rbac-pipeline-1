# 15 — Reports

## 1. Module Overview

### Purpose

Provides **analytical views** over existing operational data: financial (revenue/outstanding/ARPU), attendance/retention, and product retail reports, plus a home **Dashboard** of KPIs. All reports are **computed client-side** from Firestore collections — there is no `reports` collection or server-side aggregation.

### Scope

- Dashboard KPIs (`/`).
- Revenue report (`/reports/revenue`): outstanding/aging, payment methods, ARPU/LTV.
- Attendance report (`/reports/attendance`): Snoozers, heatmap, PT utilization, AI insights.
- Product reports (`/products/reports`): revenue, COGS, profit, purchases, low stock.

### Business Objectives

- Surface revenue, receivables, retention, and product performance.
- Drive operational follow-up (dues, expiries, inactivity).

### Responsibilities

- Query and aggregate operational collections client-side.
- Present metrics; gate by tier and permission.

---

## 2. Business Concepts

| Concept                 | Definition                                                          |
| ----------------------- | ------------------------------------------------------------------- |
| **Reportable payment**  | A `completed` payment row; refunds subtract.                        |
| **Reportable order**    | Not cancelled/voided/refunded.                                      |
| **Outstanding/aging**   | Open order dues bucketed by age (current/overdue/critical/badDebt). |
| **ARPU / LTV**          | Average revenue per active member; lifetime value.                  |
| **Snoozer**             | Active member ≥7 days since last check-in.                          |
| **COGS / gross profit** | Product cost of goods / revenue − cost (from sale snapshots).       |

---

## 3. Actors

| Actor                           | Responsibilities / Permissions                    |
| ------------------------------- | ------------------------------------------------- |
| **Staff with `reports:read`**   | View live reports (revenue/attendance).           |
| **Staff with `ProductReports`** | View product reports.                             |
| **Any staff (dashboard)**       | View `/` KPIs (data limited by collection rules). |
| **Super Admin**                 | Full access; tier bypass.                         |

---

## 4. Entry Points

| Entry point                                    | Type   | Trigger            |
| ---------------------------------------------- | ------ | ------------------ |
| `/` (`DashboardPage`)                          | Route  | Home KPIs.         |
| `/reports/revenue` (`RevenueReportPage`)       | Route  | Financial tabs.    |
| `/reports/attendance` (`AttendanceReportPage`) | Route  | Retention tabs.    |
| `/products/reports` (`ProductsReportsPage`)    | Route  | Product reports.   |
| `revenueService` hooks                         | Client | Financial metrics. |
| `financialSelectors`                           | Client | Shared filters.    |

> `/reports/membership` and `/reports/staff` are **dummy** nav entries with no page/route.

---

## 5. Features

### 5.1 Dashboard KPIs

- **Purpose:** At-a-glance operational health.
- **Description:** Revenue today/MTD, pending dues, expiring-soon subscriptions, 30-day revenue trend, transaction history, income breakdown.
- **Preconditions:** Signed in; underlying collection read perms.

### 5.2 Revenue report

- **Purpose:** Financial analysis.
- **Tabs:**
  - Outstanding & Collection (`RevenueMatrix`): aging buckets from open orders.
  - Payment Methods (`PaymentReconciliation`): today's payments by method.
  - Member Value (`MemberValueAnalytics`): ARPU/LTV/CAC (CAC hardcoded ₹1200).
- **Preconditions:** `ReportRevenue` (Growth+) + `reports:read`.

### 5.3 Attendance report

- **Purpose:** Retention.
- **Tabs:** Snoozers (real), Floor Density heatmap (real heatmap, static alerts), PT Utilization (real data, mock alert), AI Insights (partly real, partly placeholder).
- **Preconditions:** `AttendanceReports` (Growth+).

### 5.4 Product reports

- **Purpose:** Retail performance.
- **Description:** 30-day product revenue, COGS, gross profit/margin, purchases, top products, staff sales, low-stock list.
- **Preconditions:** `ProductReports` (enterprise tier).

---

## 6. Business Workflows

### 6.1 View revenue report (primary)

1. Staff opens `/reports/revenue`.
2. Hooks query `orders`/`payments`/`members`; selectors filter reportable rows.
3. Tabs render aging, today's methods, ARPU.

### 6.2 View dashboard (primary)

1. Home loads; KPIs computed from `payments`/`orders`/`subscriptions`.

### 6.3 Exceptional flows

- **Tier without report module:** `UpgradePrompt`/gate blocks page.
- **No data:** empty/zero metrics.

---

## 7. Business Rules

| #     | Rule                                                                                    | Source                                                |
| ----- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| BR-1  | Net payment = amount if completed; refunds negative; non-completed = 0.                 | `financialSelectors.ts:22-30`                         |
| BR-2  | Reportable order excludes cancelled/voided/refunded.                                    | `financialSelectors.ts:40-53`                         |
| BR-3  | Aging buckets: current, overdue (1–7d), critical (7–30d), badDebt (30d+).               | `revenueService.ts:79-106`                            |
| BR-4  | Payment reconciliation = today only.                                                    | `usePaymentReconciliation`                            |
| BR-5  | ARPU = last-30-day revenue / active members; LTV from payments; CAC hardcoded 1200.     | `revenueService.ts:213-232`                           |
| BR-6  | Snoozer = active member, ≥7 days since last check-in (join fallback).                   | `SnoozerList.tsx:61-88`                               |
| BR-7  | Product reports = last 30 days; COGS/profit from order line snapshots.                  | `ProductsReportsPage.tsx`, `productSalesReporting.ts` |
| BR-8  | Reports require `reports:read`; no `reports` collection (client-computed).              | `permissions.ts:45`, no Firestore collection          |
| BR-9  | No report export; CSV export exists on Payments/Orders/Members/Inventory pages instead. | `downloadCsv.ts`                                      |
| BR-10 | Tier gating: revenue/attendance reports Growth+; product reports enterprise.            | `workspaceTiers.ts`                                   |

---

## 8. Validation Rules

### Client

- Selectors validate payment status (`completed`), refund detection, order reportability.
- Date ranges hardcoded per hook (today / 30 days / 6 months).

### Server / Rules

- No `reports` collection; access governed by underlying collection rules (orders/payments/members/etc.).
- `reports` permission index `23` exists for RBAC consistency.

---

## 9. Permission Matrix

| Operation         | Staff                                      | Super Admin |
| ----------------- | ------------------------------------------ | ----------- |
| Dashboard         | signed in (data per collection perms)      | ✅          |
| Revenue report    | `reports:read` + `ReportRevenue` (Growth+) | ✅ (bypass) |
| Attendance report | `AttendanceReports` (Growth+)              | ✅          |
| Product reports   | `ProductReports` (enterprise)              | ✅          |
| Export report     | ❌ (no report export)                      | —           |

`AppAction.Export` applies to Members/Payments/Inventory/PurchaseReceipts, **not** Reports.

---

## 10. State Model

Reports are stateless, recomputed on each load. No persisted report entities.

---

## 11. Data Model

No dedicated collection. Reports read:

- `orders`, `payments`, `invoices` → financial.
- `members`, `subscriptions` → ARPU/expiry/outstanding.
- `attendance`, `member-sessions`, `staffs` → retention/PT.
- order line `catalogSnapshot` (cost/profit), `purchase-receipts`, product variants → product reports.

### Derived / calculated

- Aging buckets, ARPU, LTV, snoozer days, habit score, COGS, gross profit, margins.

---

## 12. Business Calculations

| Metric              | Formula                                            | Source                     |
| ------------------- | -------------------------------------------------- | -------------------------- |
| Net payment         | completed ? (refund ? −amt : amt) : 0              | `financialSelectors.ts`    |
| Outstanding age     | `now - order.createdAt` (days) → bucket            | `revenueService.ts:79-106` |
| Today methods       | sum `netPaymentAmount` by method (today)           | `usePaymentReconciliation` |
| ARPU                | last30Revenue / activeMembers                      | `revenueService.ts:213`    |
| LTV                 | ltvTotal / activeMembers                           | `revenueService.ts`        |
| CAC                 | 1200 (static)                                      | `revenueService.ts:215`    |
| Snoozer days        | `now - max(punchedAt)`, ≥7                         | `SnoozerList.tsx`          |
| Product COGS/profit | from `catalogSnapshot.lineCostTotal`/`grossProfit` | `productSalesReporting.ts` |

---

## 13. Side Effects

| Operation                | Side effects                         |
| ------------------------ | ------------------------------------ |
| View report              | None (read-only).                    |
| WhatsApp nudge (Snoozer) | Opens `wa.me` (no persisted change). |
| PT "Alert Trainer"       | Mock `alert()` (no notification).    |

---

## 14. Dependencies

**Upstream:** Sales/Payments/Invoices (`07`/`08`/`09`), Members (`03`), Subscriptions (`06`), Attendance/Member-sessions (`10`), Products/Inventory (`11`/`12`), Tenant tier.

**Downstream:** None (terminal analytics). Drives manual operational actions.

---

## 15. Failure Conditions

| Scenario                      | Behavior                                      |
| ----------------------------- | --------------------------------------------- |
| Tier lacks report module      | Gate/UpgradePrompt blocks.                    |
| Missing collection read perms | Underlying queries return limited/empty data. |
| No data in range              | Zero/empty metrics.                           |

---

## 16. Edge Cases

- **CAC hardcoded** ₹1200 — not data-driven.
- **Payment reconciliation today-only** — not range-selectable.
- **AI Insights / heatmap alerts** partly hardcoded placeholders.
- **PT alert** is a mock, no real notification.
- **Membership/Staff reports** are dummy nav with no pages.
- **Product reports enterprise-only** via tier list omission.

---

## 17. External Integrations

| Integration | Purpose                                      |
| ----------- | -------------------------------------------- |
| Firestore   | Source data for all client-side aggregation. |
| `wa.me`     | Snoozer outreach from report.                |

> No server-side report aggregation or BI/export integration.

---

## 18. Known Functional Limitations

| Item                                   | Status              | Evidence                            |
| -------------------------------------- | ------------------- | ----------------------------------- |
| Report export (CSV/Excel/PDF)          | **Not implemented** | No export in reports pages.         |
| Membership / Staff reports             | **Dummy**           | Nav-only, no page.                  |
| Server-side aggregation                | **Not implemented** | All client-computed.                |
| CAC                                    | **Hardcoded**       | ₹1200 constant.                     |
| Date-range pickers                     | **Limited**         | Fixed ranges per hook.              |
| AI insights / anomaly detection        | **Placeholder**     | Hardcoded cards.                    |
| Reports collection / permissions write | **None**            | `reports` permission for read only. |

---

## 19. Traceability

| Behavior          | Implementation                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| Dashboard         | `src/features/dashboard/components/DashboardPage.tsx` (+ widgets)                                                  |
| Revenue report    | `src/features/reports/components/{RevenueReportPage,RevenueMatrix,PaymentReconciliation,MemberValueAnalytics}.tsx` |
| Financial hooks   | `src/features/reports/api/revenueService.ts`, `financialSelectors.ts`                                              |
| Attendance report | `src/features/reports/components/AttendanceReportPage.tsx`, `components/attendance/*`                              |
| Product report    | `src/features/products/components/ProductsReportsPage.tsx`, `utils/productSalesReporting.ts`                       |
| Export helper     | `src/utils/downloadCsv.ts`                                                                                         |
| Tier gating       | `src/configs/workspaceTiers.ts`, `src/hooks/useWorkspaceGate.ts`                                                   |
| Permission        | `src/configs/permissions.ts` (`reports`, id 23)                                                                    |
