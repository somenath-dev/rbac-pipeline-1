# ScoreFit — QA & E2E Test Checklist Suite

This folder holds the QA checklists for all 20 ScoreFit modules: **1,073 test cases** for manual testing and Playwright automation. Each checklist is based on the matching specification in `docs/business-specification/`, which was checked against the live app on `2026-12-30`.

- **Test environment:** `https://scorefit-dev.web.app`
- **Checked live as:** `Admin` only, on workspace `Demogym`, `Main Branch`, `Growth Plan`. Rules for other roles were not confirmed live, except for modules 09 and 11 (checked `2027-01-01`).

---

## 📂 Directory Structure & Module Index

```text
final-checklist/
├── README.md                          # This index and execution guide
├── 01_authentication_checklist.md     # Module 01: Sign-In, Sign-Up, Password Reset, Route Guards & Invites
├── 02_tenant_management_checklist.md  # Module 02: Workspaces, Branches, Plan Billing & Pricing
├── 03_members_checklist.md            # Module 03: Member Directory, Profile Tabs, Statuses & Member Settings
├── 04_leads_checklist.md              # Module 04: Lead Stages, Member Requests, Lead Setup & Conversion
├── 05_plans_and_services_checklist.md # Module 05: Setup Hub, Membership & Service Plans, Packages, Charges & Offers
├── 06_subscriptions_checklist.md      # Module 06: Subscriptions, Pauses, Queued Plans & Renewals
├── 07_sales_checklist.md              # Module 07: New Sale Dialog, Orders & Correct Sale
├── 08_payments_checklist.md           # Module 08: Payments, Refunds & Coupons Lock
├── 09_invoices_checklist.md           # Module 09: Invoice Preview, GST Switches & WhatsApp Message
├── 10_attendance_checklist.md         # Module 10: Member & Staff Punches, History, Devices & My Attendance
├── 11_products_checklist.md           # Module 11: Product Catalog, Categories, Brands & Suppliers
├── 12_inventory_checklist.md          # Module 12: Receive Stock, Adjust Stock & Stock Movements
├── 13_staff_and_roles_checklist.md    # Module 13: Staff Wizard, System Roles, Leaves & Payroll
├── 14_marketing_checklist.md          # Module 14: Community, Public Profile, Offers & Coupons
├── 15_reports_checklist.md            # Module 15: Dashboard, Report Categories & CSV Export
├── 16_settings_checklist.md           # Module 16: Workspace Settings Hub, Business Details & Account Settings
├── 17_notifications_checklist.md      # Module 17: In-App & Push Alerts, Categories & Quiet Hours
├── 18_integrations_checklist.md       # Module 18: Devices, Plugins, Score.fit AI, QR & Public Links
├── 19_facilities_checklist.md         # Module 19: Facility Plans, Units, Bookings & Deposits
└── 20_training_checklist.md           # Module 20: Workout, Yoga, Cardio & Diet Plans, Session Packs, Calendar & Events
```

---

## 📊 Summary Matrix

| # | Module | Main Routes | Positive | Negative | Edge | Total | Automated | Partial | Pending | Existing Test Evidence |
| :- | :--- | :--- | -: | -: | -: | -: | -: | -: | -: | :--- |
| **01** | [Authentication](01_authentication_checklist.md) | `/signin`, `/signup`, `/settings`, `/unauthorized` | 22 | 22 | 20 | **64** | 0 | 1 | 63 | `tests/auth.setup.js` |
| **02** | [Tenant Management](02_tenant_management_checklist.md) | `/branches`, `/branches/new`, `/billing-invoice`, `/pricing` | 25 | 18 | 14 | **57** | 0 | 1 | 56 | `tc1-create-1-member-each` |
| **03** | [Members](03_members_checklist.md) | `/members`, `/members/:id`, `/member-settings` | 31 | 21 | 18 | **70** | 8 | 7 | 55 | `tc1` to `tc4`, `postc1-salemembership`, `postc1-saleserviceplan` |
| **04** | [Leads](04_leads_checklist.md) | `/leads`, `/leads/:id`, `/leads/member-requests`, `/lead-settings` | 25 | 14 | 17 | **56** | 4 | 3 | 49 | `tc6-create-lead`, `tc7-delete-lead` |
| **05** | [Plans & Services](05_plans_and_services_checklist.md) | `/setup`, `/plans`, `/session-plans`, `/packages`, `/fees`, `/offers` | 27 | 22 | 14 | **63** | 8 | 1 | 54 | `ptc-create-membershipplan`, `ptc1` to `ptc3` |
| **06** | [Subscriptions](06_subscriptions_checklist.md) | `/sales/memberships`, `/members/:id` | 19 | 14 | 16 | **49** | 2 | 3 | 44 | `postc1-salemembership`, `rtc1-refund` |
| **07** | [Sales & Orders (POS)](07_sales_checklist.md) | `/sales/orders`, `/sales/services`, and the `New Sale` dialog | 30 | 16 | 15 | **61** | 5 | 2 | 54 | `postc1-salemembership`, `postc1-saleserviceplan`, `rtc1-refund` |
| **08** | [Payments](08_payments_checklist.md) | `/payments-workspace/payments`, `/payments-workspace/refunds`, `/payments-workspace/coupons` | 21 | 12 | 11 | **44** | 4 | 2 | 38 | `rtc1-refund`, `postc1-salemembership` |
| **09** | [Invoices](09_invoices_checklist.md) | `/sales/orders`, `/payments-workspace/payments`, `/tenant-settings` | 15 | 10 | 14 | **39** | 19 | 4 | 16 | `itc1` to `itc3`, `postc1-salemembership`, `postc1-saleserviceplan` |
| **10** | [Attendance](10_attendance_checklist.md) | `/attendance`, `/me?view=attendance`, `/devices` | 18 | 12 | 12 | **42** | 4 | 1 | 37 | `tc5-attendance-member` |
| **11** | [Products](11_products_checklist.md) | `/products/catalog`, `/products/suppliers` | 19 | 12 | 12 | **43** | 33 | 3 | 7 | `prtc1` to `prtc5` |
| **12** | [Inventory](12_inventory_checklist.md) | `/products/inventory`, `/products/receive-stock`, `/products/movements` | 19 | 10 | 14 | **43** | 0 | 0 | 43 | None |
| **13** | [Staff & Roles](13_staff_and_roles_checklist.md) | `/staff`, `/staff/roles`, `/staff/leaves`, `/staff/payroll` | 27 | 15 | 16 | **58** | 3 | 7 | 48 | `stc1-stafffullpermission`, `stc2-staffmanagepermission`, `sltc1-staffleave` |
| **14** | [Marketing](14_marketing_checklist.md) | `/members/community`, `/community-settings`, `/public-profile`, `/offers` | 22 | 15 | 16 | **53** | 0 | 0 | 53 | None |
| **15** | [Reports](15_reports_checklist.md) | `/`, `/reports`, `/reports/financial` | 19 | 8 | 13 | **40** | 0 | 1 | 39 | `rbac-endpoints` |
| **16** | [Settings](16_settings_checklist.md) | `/workspace-settings`, `/tenant-settings`, `/sales-access`, `/settings` | 29 | 16 | 19 | **64** | 0 | 0 | 64 | None |
| **17** | [Notifications](17_notifications_checklist.md) | `/notification-settings`, `/settings`, and the bell drawer | 18 | 8 | 12 | **38** | 0 | 0 | 38 | None |
| **18** | [Integrations](18_integrations_checklist.md) | `/devices`, `/plugins`, `/ai-assistant` | 25 | 15 | 16 | **56** | 0 | 0 | 56 | None |
| **19** | [Facilities](19_facilities_checklist.md) | `/facility-plans`, `/facilities`, `/sales/facility-bookings` | 28 | 18 | 20 | **66** | 6 | 1 | 59 | `ptc4-create-facilityplan`, `ptc5-edit-delete-facilityplan` |
| **20** | [Training](20_training_checklist.md) | `/training/workouts/plans`, `/training/diet/plans`, `/sales/services`, `/calendar` | 33 | 18 | 16 | **67** | 4 | 2 | 61 | `tc4-assigned-training`, `postc1-saleserviceplan` |
| | **Total** | | **472** | **296** | **305** | **1,073** | **100** | **39** | **934** | |

Test names are shortened. Each checklist names the exact file for every `Automated` and `Partial` case. Update this table when cases or statuses change.

---

## 🔎 How to Read the Checklists

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Seen in the live app. A mismatch is a likely defect. |
| | `Legacy` | Comes from older code notes and was not confirmed live. Check with the team before logging a defect. |
| | `Live / Legacy` | Part was seen live and part comes from older code notes. |
| | `Derived` | A QA scenario or expectation that the spec does not state. |
| **Automation Status** | `Automated` | An existing test performs and checks the scenario. It does not mean the test currently passes. |
| | `Partial` | An existing test covers only part of the scenario. |
| | `Pending` | No automated test exists. |

Each checklist also lists **Known Defects & Limitations** and **Open Questions for the Product Team**. Read both before logging a new defect.

**Test case IDs:** Modules 09 and 12 both use the `TC-INV-` prefix. Quote the module number with these IDs, e.g. `09 / TC-INV-POS-01`.

---

## ⚡ Execution Guidelines for QA Engineers

### Manual testing

Modules 09 and 11 also have step-by-step manual cases with priorities and an RBAC matrix in [`test-cases/`](../test-cases/).

1. Read the module's test data and safety notes first.
2. Follow the **Execution Steps** and compare with the **Expected Result**.
3. Mark `Pass` or `Fail` in the **Manual Check** column.
4. If a case says "record actual behavior", note what happens and share it with the product team.

### Automated testing

> **⚠️ The existing tests change data in the shared workspace.** Check these before running them:
> - `tc2-edit-same-member` renames an existing member.
> - `tc3-delete-same-member` can delete an existing `Inactive` member.
> - `tc5-attendance-member` punches attendance for people already in the list.
> - `ptc5-edit-delete-facilityplan` edits and deletes an existing plan, which could be a real one.
> - `postc1-*` and `rtc1-refund` create real sales and refunds. The refund test can refund an existing order.
> - `tests/productmanagement` creates `QA-` products, categories, brands, and suppliers, and deletes them afterwards.
> - `sltc1-staffleave` uses a fixed date, 21 December 2026, which has passed.

Save sign-in sessions for all roles:
```bash
npx playwright test tests/auth.setup.js --project=setup
```

Run one feature folder:
```bash
npx playwright test tests/<folder> --project=all-branches
```

| Folder | Covers |
| :--- | :--- |
| `tests/membermanagement` | Members, leads, assigned training, attendance |
| `tests/planandsetupmanagement` | Membership, service, and facility plans |
| `tests/productmanagement` | Products, categories, brands, and suppliers |
| `tests/invoicemanagement` | Invoice preview, settings, and billing access (read-only) |
| `tests/posmanagement` | Membership and service sales |
| `tests/refundpermit` | Refunds |
| `tests/staffpermission` | Staff management permissions |
| `tests/staffleave` | Staff leave requests |
| `tests/api` | API access checks |

Run every test once, or list tests without running them:
```bash
npx playwright test --project=all-branches
npx playwright test --project=all-branches --list --reporter=list
```

Always include `--project=all-branches`. Without it, tests tagged with a role run again in that role's project. The `npm run test:*` shortcuts in `package.json` already include it, except `test:ui`; see the [main README](../README.md).
