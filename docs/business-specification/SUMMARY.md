# Product Business Specification

Business specification for **Score.fit Business** (`https://scorefit-dev.web.app/` — formerly `fitzocrm`, with some legacy `"Fitzo CRM"` / `"Fitzo Business"` strings still present in UI copy).

> **Last Live UI Audit:** `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). All routes, tabs, fields, options, pricing tiers, redirects, 404s, and known UI defects reflect direct browser observation. Backend/Firestore/Cloud Function/cron internals preserved from the prior `fitzocrm` source-code specs are explicitly labeled as legacy code references where not directly observable in the browser UI.

## Chapters

| #   | Module                                       | Live Entry Points & Scope                                                                                                                               |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | [Authentication](01-authentication.md)       | `/signin`, `/signup` (5 password rules + Terms gate), `/accept-invite`, `/create-business`, `/unauthorized`, Google auth, reset password, self-service `/me` |
| 02  | [Tenant Management](02-tenant-management.md) | Workspaces, `/branches` & `/branches/new`, per-branch **Free / Basic / Growth / Max** billing (`/billing-invoice`), legacy `/tenants` & `/departments` |
| 03  | [Members](03-members.md)                     | `/members`, `/members/:id` (9 tabs incl. `Insights` AI churn score), `Add Member` (custom fields), `Sort & filter`, `Pause member items`, `/members/community` |
| 04  | [Leads](04-leads.md)                         | `/leads` (19 sources, 5 create stages, 9 lost reasons), `/leads/:id`, `/leads/member-requests`, `/lead-settings` (`Website form` & `Member app (QR)` drafts/embed) |
| 05  | [Plans & Services](05-plans-and-services.md) | `/setup` hub, `/plans`, `/session-plans`, `/packages` (3-step wizard), `/fees`, plus unlinked live `/offers`                                            |
| 06  | [Subscriptions](06-subscriptions.md)         | `/sales/memberships` (legacy `/subscriptions` redirects), `Edit subscription`, queueing (`Auto`/`Custom Date`), pause/extension, lifecycle rules       |
| 07  | [Sales & Orders (POS)](07-sales.md)          | `New Sale` POS (6 tabs: `Packages`, `Memberships`, `Services`, `Facilities`, `Products`, `Charges`), `/sales/orders`, `Correct sale`, coupon quirk      |
| 08  | [Payments](08-payments.md)                   | `/payments-workspace/payments` (`Payments` / `Coupons` [Max-gated] / `Refunds`), `New refund`, `Correct sale`, overdue collections                      |
| 09  | [Invoices](09-invoices.md)                   | Order/payment invoice preview (`INV{YY}...`, `SAC: 999723`, Thermal 80mm / A4 / WhatsApp), `/tenant-settings` WhatsApp invoice message builder          |
| 10  | [Attendance](10-attendance.md)               | `/attendance` (`Manual punch`, `Check-out`, history drawer, `Delete a punch`), `/me?view=attendance`, `/devices` (ZKTeco/eSSL/Hikvision), legacy `/tracking` redirect |
| 11  | [Products (Catalog)](11-products.md)         | `/products/catalog` (`Products`, `Categories`, `Brands`; `HSN code`, `Track stock`), `/products/suppliers`                                              |
| 12  | [Inventory (Stock)](12-inventory.md)         | `/products/inventory` (`/products` redirects), `Add Stock` (dialog & `/products/receive-stock`), `Adjust Stock` (`Add`/`Remove`/`Set count`), `/products/movements` |
| 13  | [Staff & Roles](13-staff-and-roles.md)       | `/staff` (4-step wizard, detail drawer, Archive/Restore/Delete), `/staff/roles` (8 read-only roles), `/staff/leaves` (6 tabs), `/staff/payroll` & `/salaries` |
| 14  | [Marketing](14-marketing.md)                 | `/members/community` (`Posts` & `Community Members`), `/community-settings` (badges), `/calendar/public-events` (5-step wizard), `/public-profile`, `/offers`, WhatsApp links |
| 15  | [Reports](15-reports.md)                     | `/` Dashboard (role views, `Ask Score.fit AI`), `/reports` (`52` reports across `7` BigQuery-backed categories, CSV export per modeled report)          |
| 16  | [Settings](16-settings.md)                   | `/workspace-settings` hub (`11` live sub-pages across `BUSINESS & PLANS` and `PROFILES`), `/pricing`, `/terms`, `/privacy`, legacy `/settings/*` 404s   |
| 17  | [Notifications](17-notifications.md)         | Top-bar bell drawer (`Recent`, `Unread`, `This week`, `Last week`), `/notification-settings` (`7` categories, urgent pop-ups, quiet hours 10pm–7am)     |
| 18  | [Integrations](18-integrations.md)           | `/devices` (ZKTeco, eSSL, Hikvision + Coming soon), `/plugins` (5 `Coming soon` entries), `Bulk Messaging APIs (Coming Soon)`, `Score.fit AI` (`/ai-assistant`), QR share URL |
| 19  | [Facilities](19-facilities.md)               | `/facility-plans`, unlinked `/facilities` (194 units; identical create dialog), `/sales/facility-bookings` (`Availability`, `Extend via POS`, `End booking / settle deposit`) |
| 20  | [Training](20-training.md)                   | `/training` (4 structured tracks: `Workout`, `Yoga`, `Cardio`, `Diet` — `Plans` & `Assigned members`, templates), `/sales/services` (`Redeem Session`), `/calendar` |

## Conventions

- **Live UI vs legacy code:** UI-observable behavior was verified directly against `https://scorefit-dev.web.app/` on `2026-12-30`. Unobservable backend rules (Cloud Functions, Firestore rules, cron schedules, `pMask` claims) are carried over from the earlier `fitzocrm` code-derived specs and marked explicitly as legacy source-code references so nothing is assumed.
- **No fabricated claims:** Any feature marked `Coming soon`, `Not on your plan`, `404 Not Found`, or `This metric is not modeled in analytics yet` is documented exactly as observed.
- **Business calendar:** Date-only logic (subscriptions, sessions, expiry) uses `Asia/Kolkata` unless overridden (legacy code spec).
- **Server-owned financial state:** Orders, invoices, and payments remain server-owned (legacy code spec); clients edit order notes / use `Correct sale` workflows.

## Cross-cutting Concepts & Live Route Map

| Concept                                         | Primary Chapter         | Related                                         |
| ----------------------------------------------- | ----------------------- | ----------------------------------------------- |
| **Score.fit AI** (`/ai-assistant`, weekly quota) | 18 Integrations         | 03 Members (`Insights`), 15 Reports, 02 Billing |
| **Tier gating (`Basic` / `Growth` / `Max`)**     | 02 Tenant Management    | 16 Settings (`/billing-invoice`), 08 (`Coupons`), 13 (`maxStaff`) |
| **Sales & Access (`/sales-access`)**             | 16 Settings             | 03 Members, 05 Plans & Services, 10 Attendance, 19 Facilities |
| **Member Pause & Custom Fields (`/member-settings`)** | 16 Settings        | 03 Members, 04 Leads (`/lead-settings`), 06 Subscriptions, 19 Facilities |
| **BigQuery marts analytics (`52` reports)**      | 15 Reports              | 04 Leads, 10 Attendance, 12 Inventory, 13 Staff |
| **Public website (`scorefit-website-dev.web.app`)** | 14 Marketing         | 04 Leads (`/lead-settings`), 16 Settings (`/public-profile`, `/member-settings`) |
| **Unified Sales / Payments / Setup workspaces**  | 05, 06, 07, 08          | 09 Invoices, 19 Facilities, 20 Training         |
| **Staff self-service (`/me?view=...`)**          | 13 Staff & Roles        | 10 Attendance, 01 Authentication                |
| **Biometric devices & grace period (`/devices`)** | 18 Integrations        | 10 Attendance, 16 Settings (`/sales-access`)    |
| **Notifications & quiet hours**                  | 17 Notifications        | 03, 04, 06, 08, 15, 18                          |
