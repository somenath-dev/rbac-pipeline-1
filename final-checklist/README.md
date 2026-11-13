# ScoreFit — Final Consolidated QA & E2E Test Checklist Suite

Welcome to the **ScoreFit Master QA Checklist Suite**. This consolidated checklist unites 100% of the coverage from the original QA checklists (`end_to_end_testing/qa_checklist/`) with all test scenarios, boundary validations, error cases, and Playwright automation specifications from the test plans and documentation in `tests/` (`under-test`).

---

## 📂 Directory Structure & Module Index

```text
final-checklist/
├── README.md                          # Master Index & QA Execution Framework
├── 01_authentication_checklist.md     # Module 01: Authentication, Sign-In, Sign-Up & RBAC
├── 02_tenant_management_checklist.md  # Module 02: Workspaces, Branches, Departments & Settings
├── 03_members_checklist.md            # Module 03: Member Directory & Derived Statuses
├── 04_leads_checklist.md              # Module 04: Lead Lifecycle, Pipeline & Conversion
├── 05_plans_and_services_checklist.md # Module 05: Membership Plans & Service/Session Plans
├── 06_subscriptions_checklist.md      # Module 06: Subscriptions, Pauses & Renewals
├── 07_sales_checklist.md              # Module 07: POS Drawer, Cart, Coupons & Idempotency
├── 08_payments_checklist.md           # Module 08: Payment Ledger, Partial Payments & Refunds
├── 09_invoices_checklist.md           # Module 09: Tax Invoicing, GST Breakdown & PDF Export
├── 10_attendance_checklist.md         # Module 10: Biometric Sync, Check-Ins & Telemetry
├── 11_products_checklist.md           # Module 11: Product Catalog, SKUs & In-Modal Stock
├── 12_inventory_checklist.md          # Module 12: Stock Inward/Outward & Low Stock Alerts
├── 13_staff_and_roles_checklist.md    # Module 13: Staff Profiles, Roles & RBAC Claims
├── 14_marketing_checklist.md          # Module 14: Campaigns, Broadcasts & Discount Coupons
├── 15_reports_checklist.md            # Module 15: Financial, Attendance & Churn Analytics
├── 16_settings_checklist.md           # Module 16: Gym Settings, GST, Branding & Operating Hours
├── 17_notifications_checklist.md      # Module 17: Renewal Alerts, Push & Multi-Tab Sync
├── 18_integrations_checklist.md       # Module 18: Payment Gateways, Biometric Gateways & SMS
├── 19_facilities_checklist.md         # Module 19: Facility/Court Booking & Maintenance
└── 20_training_checklist.md           # Module 20: Personal Training, Workout & Diet Plans
```

---

## 📊 Consolidation Summary Matrix

| # | Module Name | Target Routes | Flow Coverage | Primary Automation File |
| :- | :--- | :--- | :--- | :--- |
| **01** | [Authentication](01_authentication_checklist.md) | `/signin`, `/signup`, `/accept-invite`, `/pricing` | Positive (9), Negative (11), Edge (11) | `authentication-positive.spec.js`, `LoginPage.js` |
| **02** | [Tenant Management](02_tenant_management_checklist.md) | `/create-business`, `/branches`, `/departments` | Positive (7), Negative (9), Edge (6) | `tenantmanagement-positive.spec.js` |
| **03** | [Members](03_members_checklist.md) | `/members`, `/members/new`, `/members/[id]` | Positive (7), Negative (7), Edge (8) | `member-positive.spec.js`, `MembersPage.js` |
| **04** | [Leads](04_leads_checklist.md) | `/leads`, `/leads/new`, `/leads/[id]` | Positive (5), Negative (4), Edge (4) | `LeadsPage.js`, `LeadDetailModal.js` |
| **05** | [Plans & Services](05_plans_and_services_checklist.md) | `/plans`, `/session-plans` | Positive (7), Negative (6), Edge (4) | `PlansPage.js`, `ServicePlansPage.js` |
| **06** | [Subscriptions](06_subscriptions_checklist.md) | `/subscriptions`, `/members/[id]/subscriptions` | Positive (6), Negative (4), Edge (4) | `SubscriptionModal.js` |
| **07** | [Sales & POS](07_sales_checklist.md) | `/pos`, `/orders` | Positive (6), Negative (5), Edge (4) | `PosDrawer.js`, `order-positive.spec.js` |
| **08** | [Payments](08_payments_checklist.md) | `/payments`, `/invoices/[id]/pay` | Positive (5), Negative (5), Edge (4) | `payment-positive.spec.js`, `PaymentModal.js` |
| **09** | [Invoices](09_invoices_checklist.md) | `/invoices`, `/invoices/[id]` | Positive (4), Negative (3), Edge (3) | `InvoiceDetailPage.js` |
| **10** | [Attendance](10_attendance_checklist.md) | `/attendance`, `/attendance/history` | Positive (6), Negative (5), Edge (4) | `attendance-positive.spec.js` |
| **11** | [Products](11_products_checklist.md) | `/products`, `/products/catalog` | Positive (6), Negative (3), Edge (3) | `product-positive.spec.js` |
| **12** | [Inventory](12_inventory_checklist.md) | `/inventory`, `/inventory/adjustments` | Positive (4), Negative (3), Edge (3) | `InventoryDashboardPage.js` |
| **13** | [Staff & Roles](13_staff_and_roles_checklist.md) | `/staff`, `/staff/new`, `/departments` | Positive (5), Negative (6), Edge (5) | `staff-positive.spec.js`, `StaffDirectoryPage.js` |
| **14** | [Marketing](14_marketing_checklist.md) | `/marketing`, `/marketing/campaigns` | Positive (4), Negative (3), Edge (2) | `CouponsPage.js`, `CampaignsPage.js` |
| **15** | [Reports](15_reports_checklist.md) | `/reports`, `/reports/financial` | Positive (5), Negative (3), Edge (2) | `ReportsDashboardPage.js` |
| **16** | [Settings](16_settings_checklist.md) | `/settings`, `/settings/general`, `/settings/tax` | Positive (4), Negative (3), Edge (2) | `SettingsGeneralPage.js` |
| **17** | [Notifications](17_notifications_checklist.md) | `/notifications`, `/settings/notifications` | Positive (4), Negative (3), Edge (2) | `NotificationCenterDrawer.js` |
| **18** | [Integrations](18_integrations_checklist.md) | `/settings/integrations`, `/integrations/biometric` | Positive (3), Negative (2), Edge (2) | `IntegrationsPage.js` |
| **19** | [Facilities](19_facilities_checklist.md) | `/facilities`, `/facilities/booking` | Positive (3), Negative (2), Edge (2) | `FacilitiesBookingPage.js` |
| **20** | [Training](20_training_checklist.md) | `/training`, `/training/sessions` | Positive (4), Negative (3), Edge (2) | `PersonalTrainingPage.js` |

---

## ⚡ Execution Guidelines for QA Engineers

1. **Manual Execution:**
   - Execute each test case according to the listed **Execution Steps** and verify the **Expected Result**.
   - Check the corresponding `- [ ] Pass` or `- [ ] Fail` checkbox upon completion.
2. **Automated Playwright Execution:**
   - Run specific modules using:
     ```bash
     npx playwright test tests/<module-name>
     ```
   - Run the full regression test suite:
     ```bash
     npx playwright test
     ```
   - Run in interactive UI mode:
     ```bash
     npx playwright test --ui
     ```
